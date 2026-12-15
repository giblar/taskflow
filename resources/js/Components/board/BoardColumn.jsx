import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, GripVertical, Trash2, Check, X } from 'lucide-react';
import TaskCard from './TaskCard';

export default function BoardColumn({
    list,
    cards,
    canEdit,
    focusedCardId,
    onOpenCard,
    onAddCard,
    onRenameList,
    onDeleteList,
}) {
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(list.name);

    const {
        attributes,
        listeners,
        setNodeRef: setSortableRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: `list-${list.id}`,
        data: { type: 'list', list },
        disabled: !canEdit,
    });

    const { setNodeRef: setDroppableRef, isOver } = useDroppable({
        id: `drop-list-${list.id}`,
        data: { type: 'list', listId: list.id },
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition: transition || 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
    };

    const submitRename = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onRenameList?.(list.id, name.trim());
        setEditing(false);
    };

    return (
        <div
            ref={setSortableRef}
            style={style}
            className={`w-[300px] shrink-0 flex flex-col max-h-[calc(100vh-195px)] rounded-[14px] border-2 border-[#111111] bg-[#F4EFE4] ${
                isDragging ? 'shadow-[10px_10px_0_#111111] rotate-[0.5deg] opacity-90 z-30' : 'shadow-[4px_4px_0_#111111]'
            } ${isOver ? 'brutal-drop-target' : ''}`}
        >
            {/* Column Header */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-3 border-b-2 border-[#111111] bg-[#FEF9EF] rounded-t-[12px]">
                {editing ? (
                    <form onSubmit={submitRename} className="flex items-center gap-1.5 flex-1">
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="brutal-input px-2 py-1 text-[13px] font-bold flex-1"
                            autoFocus
                        />
                        <button type="submit" className="p-1 text-[#22C55E]" aria-label="Save list name">
                            <Check className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setEditing(false)} className="p-1 text-[#5A5A5A]">
                            <X className="w-4 h-4" />
                        </button>
                    </form>
                ) : (
                    <>
                        <div className="flex items-center gap-2 min-w-0">
                            {canEdit && (
                                <button
                                    type="button"
                                    {...attributes}
                                    {...listeners}
                                    className="cursor-grab active:cursor-grabbing text-[#5A5A5A] hover:text-[#111111]"
                                    aria-label="Drag to reorder list"
                                >
                                    <GripVertical className="w-4 h-4" />
                                </button>
                            )}
                            <span
                                className="w-3 h-3 rounded-full border-2 border-[#111111] shrink-0"
                                style={{ backgroundColor: list.color || '#111111' }}
                            />
                            <h3
                                onDoubleClick={() => canEdit && setEditing(true)}
                                className="font-display text-[15px] font-bold text-[#111111] truncate"
                                title={canEdit ? 'Double-click to rename' : list.name}
                            >
                                {list.name}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-white border-2 border-[#111111] text-[11px] font-mono font-bold">
                                {cards.length}
                            </span>
                        </div>

                        {canEdit && (
                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => onAddCard?.(list.id)}
                                    title="Add task"
                                    aria-label={`Add task to ${list.name}`}
                                    className="p-1 rounded-[6px] hover:bg-[#FFE4D1] text-[#111111]"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onDeleteList?.(list)}
                                    title="Archive list"
                                    aria-label={`Archive ${list.name}`}
                                    className="p-1 rounded-[6px] hover:bg-[#FEE2E2] text-[#5A5A5A] hover:text-[#EF4444]"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Cards Container */}
            <div ref={setDroppableRef} className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[80px]">
                <SortableContext items={cards.map((c) => `card-${c.id}`)} strategy={verticalListSortingStrategy}>
                    {cards.map((card) => (
                        <TaskCard
                            key={card.id}
                            card={card}
                            onOpen={onOpenCard}
                            isFocused={focusedCardId === card.id}
                            disabled={!canEdit}
                        />
                    ))}
                </SortableContext>
            </div>

            {/* Add Task Footer */}
            {canEdit && (
                <div className="p-2.5 border-t-2 border-[#111111]/15">
                    <button
                        type="button"
                        onClick={() => onAddCard?.(list.id)}
                        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-[8px] border-2 border-dashed border-[#111111]/40 text-[12px] font-bold text-[#5A5A5A] hover:border-[#111111] hover:bg-white hover:text-[#111111] transition-colors duration-120"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        Add Task
                    </button>
                </div>
            )}
        </div>
    );
}
