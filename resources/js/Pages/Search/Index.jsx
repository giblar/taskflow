import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Search as SearchIcon } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import PressableButton from '../../Components/ui/PressableButton';
import StatusPill from '../../Components/ui/StatusPill';
import PriorityStripe from '../../Components/ui/PriorityStripe';
import AvatarBadge from '../../Components/ui/AvatarBadge';
import { formatShortDate } from '../../Utils/formatters';

export default function Index({ workspace, filters, cards = [], boards = [], members = [] }) {
    const [q, setQ] = useState(filters.q || '');
    const [status, setStatus] = useState(filters.status || '');
    const [priority, setPriority] = useState(filters.priority || '');
    const [assignee, setAssignee] = useState(filters.assignee || '');
    const [overdue, setOverdue] = useState(Boolean(filters.overdue));

    const applySearch = (e) => {
        e.preventDefault();
        router.get(
            `/workspaces/${workspace.id}/search`,
            {
                q: q || undefined,
                status: status || undefined,
                priority: priority || undefined,
                assignee: assignee || undefined,
                overdue: overdue ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    return (
        <AppLayout workspace={workspace} title="Global Search">
            <Head title={`${workspace.name} — Search`} />

            <div className="space-y-6">
                <BrutalCard className="p-5">
                    <form onSubmit={applySearch} className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                        <div className="lg:col-span-2">
                            <label className="block text-[12px] font-bold uppercase tracking-[0.04em] mb-1">
                                Keyword
                            </label>
                            <input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Search tasks or boards..."
                                className="brutal-input w-full px-3 py-2 text-[14px]"
                            />
                        </div>

                        <div>
                            <label className="block text-[12px] font-bold uppercase tracking-[0.04em] mb-1">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                            >
                                <option value="">Any</option>
                                <option value="backlog">Backlog</option>
                                <option value="todo">To Do</option>
                                <option value="in_progress">In Progress</option>
                                <option value="in_review">In Review</option>
                                <option value="done">Done</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[12px] font-bold uppercase tracking-[0.04em] mb-1">
                                Priority
                            </label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                            >
                                <option value="">Any</option>
                                <option value="urgent">Urgent</option>
                                <option value="high">High</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[12px] font-bold uppercase tracking-[0.04em] mb-1">
                                Assignee
                            </label>
                            <select
                                value={assignee}
                                onChange={(e) => setAssignee(e.target.value)}
                                className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                            >
                                <option value="">Anyone</option>
                                {members.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 text-[12px] font-bold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={overdue}
                                    onChange={(e) => setOverdue(e.target.checked)}
                                    className="w-4 h-4 accent-[#EF4444]"
                                />
                                Overdue
                            </label>
                            <PressableButton type="submit" size="sm" className="ml-auto">
                                <SearchIcon className="w-3.5 h-3.5" />
                                Go
                            </PressableButton>
                        </div>
                    </form>
                </BrutalCard>

                {/* Matching Tasks */}
                <div className="space-y-3">
                    <h2 className="font-display text-[18px] font-bold">Tasks ({cards.length})</h2>
                    {cards.length === 0 ? (
                        <BrutalCard className="p-8 text-center text-[14px] text-[#5A5A5A]">
                            No tasks matched your filters.
                        </BrutalCard>
                    ) : (
                        <div className="space-y-2.5">
                            {cards.map((c) => (
                                <Link
                                    key={c.id}
                                    href={`/workspaces/${workspace.id}/boards/${c.board_id}?card=${c.id}`}
                                >
                                    <BrutalCard interactive className="p-4 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <PriorityStripe priority={c.priority} showLabel />
                                            <div className="min-w-0">
                                                <p className="font-bold text-[15px] truncate">{c.title}</p>
                                                <p className="text-[12px] text-[#5A5A5A]">
                                                    {c.board_name} · {c.list_name}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2.5 shrink-0">
                                            <StatusPill status={c.status} />
                                            {c.due_date && (
                                                <span
                                                    className={`px-2 py-0.5 rounded-[6px] border-2 border-[#111111] text-[11px] font-mono font-bold ${
                                                        c.is_overdue ? 'bg-[#EF4444] text-white' : 'bg-[#F4EFE4]'
                                                    }`}
                                                >
                                                    {formatShortDate(c.due_date)}
                                                </span>
                                            )}
                                            <div className="flex -space-x-1">
                                                {(c.assignees || []).slice(0, 3).map((u) => (
                                                    <AvatarBadge key={u.id} name={u.name} color={u.avatar_color} size="xs" />
                                                ))}
                                            </div>
                                        </div>
                                    </BrutalCard>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                {/* Matching Boards */}
                {boards.length > 0 && (
                    <div className="space-y-3">
                        <h2 className="font-display text-[18px] font-bold">Boards ({boards.length})</h2>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {boards.map((b) => (
                                <Link key={b.id} href={`/workspaces/${workspace.id}/boards/${b.id}`}>
                                    <BrutalCard interactive className="p-4 flex items-center gap-3">
                                        <span
                                            className="w-4 h-10 rounded-[6px] border-2 border-[#111111]"
                                            style={{ backgroundColor: b.color }}
                                        />
                                        <div className="min-w-0">
                                            <p className="font-display font-bold truncate">{b.name}</p>
                                            <p className="text-[12px] text-[#5A5A5A] truncate">
                                                {b.description || 'Kanban board'}
                                            </p>
                                        </div>
                                    </BrutalCard>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
