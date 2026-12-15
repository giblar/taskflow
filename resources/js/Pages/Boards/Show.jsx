import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm } from '@inertiajs/react';
import {
    DndContext,
    DragOverlay,
    PointerSensor,
    KeyboardSensor,
    closestCorners,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    horizontalListSortingStrategy,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { Plus, Filter, X } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BoardColumn from '../../Components/board/BoardColumn';
import TaskCard from '../../Components/board/TaskCard';
import CardDetailModal from '../../Components/board/CardDetailModal';
import BrutalModal from '../../Components/ui/BrutalModal';
import BrutalInput from '../../Components/ui/BrutalInput';
import PressableButton from '../../Components/ui/PressableButton';
import { findListByCardId, moveCardInLists, reorderLists } from '../../Utils/kanban';
import { getCsrfToken } from '../../Utils/formatters';

export default function Show({
    workspace,
    board,
    lists: initialLists = [],
    members = [],
    labels = [],
    initialCardId = null,
}) {
    const [lists, setLists] = useState(initialLists);
    const [activeDrag, setActiveDrag] = useState(null);
    const [selectedCardId, setSelectedCardId] = useState(initialCardId);
    const [focusedCardId, setFocusedCardId] = useState(null);

    // Modals
    const [createCardOpen, setCreateCardOpen] = useState(false);
    const [createListOpen, setCreateListOpen] = useState(false);

    // Filters
    const [searchFilter, setSearchFilter] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [assigneeFilter, setAssigneeFilter] = useState('');
    const [dragError, setDragError] = useState('');

    useEffect(() => {
        setLists(initialLists);
    }, [initialLists]);

    // Real-time board sync via Reverb/Echo when configured
    useEffect(() => {
        if (!window.Echo || !board?.id) return;
        const channel = window.Echo.private(`board.${board.id}`);
        channel.listen('.board.updated', () => {
            router.reload({ only: ['lists'] });
        });
        return () => {
            window.Echo.leave(`board.${board.id}`);
        };
    }, [board?.id]);

    const cardForm = useForm({
        list_id: initialLists[0]?.id || '',
        title: '',
        description: '',
        priority: 'medium',
        due_date: '',
    });

    const listForm = useForm({
        name: '',
        color: '#111111',
        is_done_list: false,
    });

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const filteredLists = useMemo(() => {
        const q = searchFilter.trim().toLowerCase();
        return lists.map((list) => ({
            ...list,
            cards: list.cards.filter((card) => {
                if (q && !card.title.toLowerCase().includes(q)) return false;
                if (priorityFilter && card.priority !== priorityFilter) return false;
                if (assigneeFilter && !card.assignees?.some((a) => String(a.id) === String(assigneeFilter))) {
                    return false;
                }
                return true;
            }),
        }));
    }, [lists, searchFilter, priorityFilter, assigneeFilter]);

    // Keyboard-first shortcuts: C (create task), E (edit focused card), Arrows (navigate cards)
    useEffect(() => {
        const onKeyDown = (e) => {
            const tag = document.activeElement?.tagName?.toLowerCase();
            const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable;
            if (isTyping || selectedCardId || createCardOpen || createListOpen) return;

            if (e.key.toLowerCase() === 'c' && workspace.can_edit) {
                e.preventDefault();
                if (lists[0]) cardForm.setData('list_id', lists[0].id);
                setCreateCardOpen(true);
                return;
            }

            if (e.key.toLowerCase() === 'e' && focusedCardId) {
                e.preventDefault();
                setSelectedCardId(focusedCardId);
                return;
            }

            if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                const nonEmpty = filteredLists.filter((l) => l.cards.length > 0);
                if (!nonEmpty.length) return;

                let colIdx = nonEmpty.findIndex((l) => l.cards.some((c) => c.id === focusedCardId));
                let cardIdx = colIdx >= 0 ? nonEmpty[colIdx].cards.findIndex((c) => c.id === focusedCardId) : -1;

                if (colIdx === -1) {
                    setFocusedCardId(nonEmpty[0].cards[0].id);
                    return;
                }

                if (e.key === 'ArrowDown') {
                    cardIdx = (cardIdx + 1) % nonEmpty[colIdx].cards.length;
                } else if (e.key === 'ArrowUp') {
                    cardIdx = (cardIdx - 1 + nonEmpty[colIdx].cards.length) % nonEmpty[colIdx].cards.length;
                } else if (e.key === 'ArrowRight') {
                    colIdx = (colIdx + 1) % nonEmpty.length;
                    cardIdx = Math.min(cardIdx, nonEmpty[colIdx].cards.length - 1);
                } else if (e.key === 'ArrowLeft') {
                    colIdx = (colIdx - 1 + nonEmpty.length) % nonEmpty.length;
                    cardIdx = Math.min(cardIdx, nonEmpty[colIdx].cards.length - 1);
                }

                setFocusedCardId(nonEmpty[colIdx].cards[cardIdx].id);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [filteredLists, focusedCardId, selectedCardId, createCardOpen, createListOpen, workspace.can_edit, lists]);

    const openCreateCard = (listId) => {
        cardForm.setData('list_id', listId || lists[0]?.id || '');
        setCreateCardOpen(true);
    };

    const submitCreateCard = (e) => {
        e.preventDefault();
        cardForm.post(`/workspaces/${workspace.id}/boards/${board.id}/cards`, {
            preserveScroll: true,
            onSuccess: () => {
                cardForm.reset('title', 'description', 'due_date');
                setCreateCardOpen(false);
            },
        });
    };

    const submitCreateList = (e) => {
        e.preventDefault();
        listForm.post(`/workspaces/${workspace.id}/boards/${board.id}/lists`, {
            preserveScroll: true,
            onSuccess: () => {
                listForm.reset();
                setCreateListOpen(false);
            },
        });
    };

    const handleRenameList = (listId, newName) => {
        router.put(
            `/workspaces/${workspace.id}/boards/${board.id}/lists/${listId}`,
            { name: newName },
            { preserveScroll: true }
        );
    };

    const handleDeleteList = (list) => {
        if (!window.confirm(`Archive list "${list.name}"?`)) return;
        router.delete(`/workspaces/${workspace.id}/boards/${board.id}/lists/${list.id}`, {
            preserveScroll: true,
        });
    };

    // Drag and Drop handlers
    const handleDragStart = (event) => {
        setDragError('');
        const data = event.active.data.current;
        setActiveDrag(data || null);
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;
        setActiveDrag(null);
        if (!over || !workspace.can_edit) return;

        const activeData = active.data.current;
        const overData = over.data.current;

        // List reorder
        if (activeData?.type === 'list' && overData?.type === 'list') {
            const activeListId = activeData.list.id;
            const overListId = overData.list?.id || overData.listId;
            if (!overListId || activeListId === overListId) return;

            const nextLists = reorderLists(lists, activeListId, overListId);
            setLists(nextLists);

            await fetch(`/workspaces/${workspace.id}/boards/${board.id}/lists/reorder`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({ list_ids: nextLists.map((l) => l.id) }),
            });
            return;
        }

        // Card move
        if (activeData?.type === 'card') {
            const cardId = activeData.card.id;
            let targetListId = null;
            let targetIndex = 0;

            if (overData?.type === 'card') {
                const targetList = findListByCardId(lists, overData.card.id);
                if (!targetList) return;
                targetListId = targetList.id;
                targetIndex = targetList.cards.findIndex((c) => c.id === overData.card.id);
            } else if (overData?.type === 'list') {
                targetListId = overData.listId || overData.list?.id;
                const targetList = lists.find((l) => l.id === targetListId);
                targetIndex = targetList ? targetList.cards.length : 0;
            }

            if (!targetListId) return;

            const previousLists = lists;
            const nextLists = moveCardInLists(lists, cardId, targetListId, targetIndex);
            setLists(nextLists);

            const res = await fetch(
                `/workspaces/${workspace.id}/boards/${board.id}/cards/${cardId}/move`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({ list_id: targetListId, position: targetIndex }),
                }
            );

            if (!res.ok) {
                setLists(previousLists);
                const err = await res.json().catch(() => ({}));
                setDragError(Object.values(err.errors || {})[0]?.[0] || 'Could not move task.');
            } else {
                router.reload({ only: ['lists'] });
            }
        }
    };

    const hasFilters = Boolean(searchFilter || priorityFilter || assigneeFilter);

    return (
        <AppLayout
            workspace={workspace}
            title={board.name}
            headerActions={
                workspace.can_edit && (
                    <div className="flex items-center gap-2">
                        <PressableButton size="sm" variant="secondary" onClick={() => setCreateListOpen(true)}>
                            <Plus className="w-3.5 h-3.5" />
                            Add List
                        </PressableButton>
                        <PressableButton size="sm" onClick={() => openCreateCard(lists[0]?.id)}>
                            <Plus className="w-3.5 h-3.5" />
                            New Task
                        </PressableButton>
                    </div>
                )
            }
        >
            <Head title={`${board.name} — ${workspace.name}`} />

            {/* Filter Bar */}
            <div className="mb-4 flex flex-wrap items-center gap-2.5 p-3 bg-white border-2 border-[#111111] rounded-[12px] shadow-[3px_3px_0_#111111]">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.04em] text-[#5A5A5A] mr-1">
                    <Filter className="w-3.5 h-3.5 text-[#111111]" />
                    Filter
                </span>
                <input
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Filter cards..."
                    className="brutal-input px-2.5 py-1 text-[13px] w-44"
                />
                <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="brutal-input px-2.5 py-1 text-[12px] font-bold bg-white"
                >
                    <option value="">All Priorities</option>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>
                <select
                    value={assigneeFilter}
                    onChange={(e) => setAssigneeFilter(e.target.value)}
                    className="brutal-input px-2.5 py-1 text-[12px] font-bold bg-white"
                >
                    <option value="">All Assignees</option>
                    {members.map((m) => (
                        <option key={m.id} value={m.id}>
                            {m.name}
                        </option>
                    ))}
                </select>
                {hasFilters && (
                    <button
                        type="button"
                        onClick={() => {
                            setSearchFilter('');
                            setPriorityFilter('');
                            setAssigneeFilter('');
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-bold text-[#FF5C00] hover:underline"
                    >
                        <X className="w-3.5 h-3.5" />
                        Clear
                    </button>
                )}
                <span className="ml-auto hidden md:inline text-[11px] font-mono text-[#5A5A5A]">
                    C new · E edit · ↑↓←→ navigate
                </span>
            </div>

            {dragError && (
                <div className="brutal-error-text mb-4 p-3 rounded-[10px] bg-[#FEE2E2] border-2 border-[#111111] text-[13px] font-bold text-[#EF4444]">
                    {dragError}
                </div>
            )}

            {/* Kanban Columns */}
            <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
            >
                <div className="flex items-start gap-4 overflow-x-auto pb-4">
                    <SortableContext
                        items={filteredLists.map((l) => `list-${l.id}`)}
                        strategy={horizontalListSortingStrategy}
                    >
                        {filteredLists.map((list) => (
                            <BoardColumn
                                key={list.id}
                                list={list}
                                cards={list.cards}
                                canEdit={workspace.can_edit}
                                focusedCardId={focusedCardId}
                                onOpenCard={(c) => {
                                    setFocusedCardId(c.id);
                                    setSelectedCardId(c.id);
                                }}
                                onAddCard={openCreateCard}
                                onRenameList={handleRenameList}
                                onDeleteList={handleDeleteList}
                            />
                        ))}
                    </SortableContext>
                </div>

                {typeof document !== 'undefined' &&
                    createPortal(
                        <DragOverlay
                            dropAnimation={{
                                duration: 320,
                                easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                            }}
                        >
                            {activeDrag?.type === 'card' ? (
                                <div className="w-[276px]">
                                    <TaskCard card={activeDrag.card} isOverlay />
                                </div>
                            ) : null}
                        </DragOverlay>,
                        document.body
                    )}
            </DndContext>

            {/* Card Detail Modal */}
            <CardDetailModal
                open={Boolean(selectedCardId)}
                onClose={() => setSelectedCardId(null)}
                workspaceId={workspace.id}
                boardId={board.id}
                cardId={selectedCardId}
                members={members}
                labels={labels}
                canEdit={workspace.can_edit}
                onMutated={() => router.reload({ only: ['lists'] })}
            />

            {/* Create Task Modal */}
            <BrutalModal
                open={createCardOpen}
                onClose={() => setCreateCardOpen(false)}
                title="Create Task"
                maxWidth="max-w-lg"
            >
                <form onSubmit={submitCreateCard} className="space-y-4">
                    <div>
                        <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                            List
                        </label>
                        <select
                            value={cardForm.data.list_id}
                            onChange={(e) => cardForm.setData('list_id', e.target.value)}
                            className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                            required
                        >
                            {lists.map((l) => (
                                <option key={l.id} value={l.id}>
                                    {l.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <BrutalInput
                        label="Task Title"
                        value={cardForm.data.title}
                        onChange={(e) => cardForm.setData('title', e.target.value)}
                        error={cardForm.errors.title}
                        placeholder="Ship keyboard shortcuts modal"
                        required
                        autoFocus
                    />
                    <BrutalInput
                        as="textarea"
                        rows={3}
                        label="Description"
                        value={cardForm.data.description}
                        onChange={(e) => cardForm.setData('description', e.target.value)}
                        error={cardForm.errors.description}
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                                Priority
                            </label>
                            <select
                                value={cardForm.data.priority}
                                onChange={(e) => cardForm.setData('priority', e.target.value)}
                                className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>
                        <BrutalInput
                            label="Due Date"
                            type="datetime-local"
                            value={cardForm.data.due_date}
                            onChange={(e) => cardForm.setData('due_date', e.target.value)}
                            error={cardForm.errors.due_date}
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <PressableButton variant="secondary" onClick={() => setCreateCardOpen(false)}>
                            Cancel
                        </PressableButton>
                        <PressableButton type="submit" loading={cardForm.processing}>
                            Create Task
                        </PressableButton>
                    </div>
                </form>
            </BrutalModal>

            {/* Create List Modal */}
            <BrutalModal
                open={createListOpen}
                onClose={() => setCreateListOpen(false)}
                title="Add List Column"
                maxWidth="max-w-md"
            >
                <form onSubmit={submitCreateList} className="space-y-4">
                    <BrutalInput
                        label="List Name"
                        value={listForm.data.name}
                        onChange={(e) => listForm.setData('name', e.target.value)}
                        error={listForm.errors.name}
                        placeholder="QA Testing"
                        required
                        autoFocus
                    />
                    <label className="inline-flex items-center gap-2 text-[13px] font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={listForm.data.is_done_list}
                            onChange={(e) => listForm.setData('is_done_list', e.target.checked)}
                            className="w-4 h-4 accent-[#22C55E]"
                        />
                        Mark cards moved here as Done
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <PressableButton variant="secondary" onClick={() => setCreateListOpen(false)}>
                            Cancel
                        </PressableButton>
                        <PressableButton type="submit" loading={listForm.processing}>
                            Add List
                        </PressableButton>
                    </div>
                </form>
            </BrutalModal>
        </AppLayout>
    );
}
