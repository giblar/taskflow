import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Plus, Archive, RotateCcw, Columns3, CheckSquare } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import PressableButton from '../../Components/ui/PressableButton';
import BrutalModal from '../../Components/ui/BrutalModal';
import BrutalInput from '../../Components/ui/BrutalInput';
import EmptyState from '../../Components/ui/EmptyState';

const BOARD_COLORS = ['#FF5C00', '#3B82F6', '#A855F7', '#22C55E', '#FACC15', '#EF4444'];

export default function Index({ workspace, boards = [], showArchived = false }) {
    const [createOpen, setCreateOpen] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        description: '',
        color: '#FF5C00',
    });

    const submit = (e) => {
        e.preventDefault();
        post(`/workspaces/${workspace.id}/boards`, {
            onSuccess: () => {
                reset();
                setCreateOpen(false);
            },
        });
    };

    const toggleArchive = (e, board) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(`/workspaces/${workspace.id}/boards/${board.id}/archive`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout
            workspace={workspace}
            title={showArchived ? 'Archived Boards' : 'Boards'}
            headerActions={
                <div className="flex items-center gap-2">
                    <PressableButton
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                            router.visit(`/workspaces/${workspace.id}/boards${showArchived ? '' : '?archived=1'}`)
                        }
                    >
                        <Archive className="w-3.5 h-3.5" />
                        {showArchived ? 'Active Boards' : 'Archived'}
                    </PressableButton>
                    {workspace.can_edit && !showArchived && (
                        <PressableButton size="sm" onClick={() => setCreateOpen(true)}>
                            <Plus className="w-4 h-4" />
                            New Board
                        </PressableButton>
                    )}
                </div>
            }
        >
            <Head title={`${workspace.name} — Boards`} />

            {boards.length === 0 ? (
                <EmptyState
                    title={showArchived ? 'No archived boards' : 'Create your first board'}
                    description={
                        showArchived
                            ? 'Boards you archive will appear here for safekeeping.'
                            : 'Boards come preloaded with Backlog, To Do, In Progress, In Review, and Done.'
                    }
                    actionLabel={!showArchived && workspace.can_edit ? 'New Board' : null}
                    onAction={() => setCreateOpen(true)}
                />
            ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {boards.map((board) => (
                        <Link
                            key={board.id}
                            href={`/workspaces/${workspace.id}/boards/${board.id}`}
                        >
                            <BrutalCard interactive className="overflow-hidden h-full flex flex-col">
                                <div
                                    className="h-3 border-b-2 border-[#111111]"
                                    style={{ backgroundColor: board.color }}
                                />
                                <div className="p-5 flex-1 flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <h2 className="font-display text-[19px] font-bold text-[#111111]">
                                                {board.name}
                                            </h2>
                                            {workspace.can_edit && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => toggleArchive(e, board)}
                                                    title={board.is_archived ? 'Restore board' : 'Archive board'}
                                                    className="p-1.5 rounded-[6px] border-2 border-transparent hover:border-[#111111] hover:bg-[#F4EFE4]"
                                                >
                                                    {board.is_archived ? (
                                                        <RotateCcw className="w-3.5 h-3.5" />
                                                    ) : (
                                                        <Archive className="w-3.5 h-3.5" />
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                        <p className="text-[13px] text-[#5A5A5A] mt-1 line-clamp-2">
                                            {board.description || 'Customizable Kanban workflow.'}
                                        </p>
                                    </div>

                                    <div className="mt-5 pt-3 border-t-2 border-[#F4EFE4] flex items-center gap-4 text-[12px] font-semibold text-[#5A5A5A]">
                                        <span className="inline-flex items-center gap-1">
                                            <Columns3 className="w-3.5 h-3.5 text-[#111111]" />
                                            {board.lists_count} lists
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <CheckSquare className="w-3.5 h-3.5 text-[#111111]" />
                                            {board.cards_count} tasks
                                        </span>
                                    </div>
                                </div>
                            </BrutalCard>
                        </Link>
                    ))}
                </div>
            )}

            <BrutalModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                title="Create Board"
                subtitle="Starts with a ready-to-use 5-column workflow."
                maxWidth="max-w-lg"
            >
                <form onSubmit={submit} className="space-y-4">
                    <BrutalInput
                        label="Board Name"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        error={errors.name}
                        placeholder="Q4 Product Roadmap"
                        required
                        autoFocus
                    />
                    <BrutalInput
                        as="textarea"
                        rows={3}
                        label="Description"
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                        error={errors.description}
                        placeholder="Goals, sprint scope, or team notes..."
                    />
                    <div>
                        <span className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-2">
                            Board Accent
                        </span>
                        <div className="flex gap-2">
                            {BOARD_COLORS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    onClick={() => setData('color', color)}
                                    style={{ backgroundColor: color }}
                                    className={`w-8 h-8 rounded-[6px] border-2 border-[#111111] ${
                                        data.color === color ? 'shadow-[2px_2px_0_#111111] scale-110' : 'opacity-70'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <PressableButton variant="secondary" onClick={() => setCreateOpen(false)}>
                            Cancel
                        </PressableButton>
                        <PressableButton type="submit" loading={processing}>
                            Create Board
                        </PressableButton>
                    </div>
                </form>
            </BrutalModal>
        </AppLayout>
    );
}
