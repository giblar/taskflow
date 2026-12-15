import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, Clock, AlertTriangle, Layers, ArrowRight, Activity } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import StatusPill from '../../Components/ui/StatusPill';
import PriorityStripe from '../../Components/ui/PriorityStripe';
import AvatarBadge from '../../Components/ui/AvatarBadge';
import PressableButton from '../../Components/ui/PressableButton';
import { formatRelativeTime, formatShortDate } from '../../Utils/formatters';

export default function Index({ workspace, boards = [], metrics }) {
    const { summary, upcoming_deadlines = [], member_workload = [], recent_activities = [] } = metrics;

    const statCards = [
        { label: 'Total Tasks', value: summary.total, bg: 'bg-white', Icon: Layers },
        { label: 'Completed', value: summary.completed, bg: 'bg-[#DCFCE7]', Icon: CheckCircle2 },
        { label: 'In Progress', value: summary.in_progress, bg: 'bg-[#DBEAFE]', Icon: Clock },
        { label: 'Overdue', value: summary.overdue, bg: 'bg-[#FEE2E2]', Icon: AlertTriangle },
    ];

    return (
        <AppLayout
            workspace={workspace}
            title={`${workspace.name} Dashboard`}
            headerActions={
                <Link href={`/workspaces/${workspace.id}/boards`}>
                    <PressableButton size="sm">Open Boards</PressableButton>
                </Link>
            }
        >
            <Head title={`${workspace.name} — Dashboard`} />

            <div className="space-y-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {statCards.map(({ label, value, bg, Icon }) => (
                        <BrutalCard key={label} className={`p-5 ${bg}`}>
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#5A5A5A]">
                                    {label}
                                </span>
                                <Icon className="w-5 h-5 text-[#111111]" />
                            </div>
                            <p className="font-display text-[34px] font-bold leading-none text-[#111111]">
                                {value}
                            </p>
                        </BrutalCard>
                    ))}
                </div>

                {/* Active Boards */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="font-display text-[20px] font-bold">Active Boards</h2>
                        <Link
                            href={`/workspaces/${workspace.id}/boards`}
                            className="text-[13px] font-bold text-[#FF5C00] hover:underline inline-flex items-center gap-1"
                        >
                            View all <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {boards.map((b) => (
                            <Link key={b.id} href={`/workspaces/${workspace.id}/boards/${b.id}`}>
                                <BrutalCard interactive className="p-4 flex items-center gap-3">
                                    <span
                                        className="w-4 h-12 rounded-[6px] border-2 border-[#111111] shrink-0"
                                        style={{ backgroundColor: b.color }}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-display font-bold text-[16px] truncate">{b.name}</p>
                                        <p className="text-[12px] text-[#5A5A5A]">{b.cards_count} active tasks</p>
                                    </div>
                                    <ArrowRight className="w-4 h-4 shrink-0" />
                                </BrutalCard>
                            </Link>
                        ))}
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Upcoming Deadlines */}
                    <BrutalCard className="p-5 lg:col-span-2">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-display text-[18px] font-bold">Upcoming Deadlines</h2>
                            <Link
                                href={`/workspaces/${workspace.id}/calendar`}
                                className="text-[12px] font-bold text-[#FF5C00] hover:underline"
                            >
                                Open Calendar
                            </Link>
                        </div>

                        {upcoming_deadlines.length === 0 ? (
                            <p className="text-[13px] text-[#5A5A5A] py-6 text-center">
                                No upcoming deadlines scheduled.
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {upcoming_deadlines.map((c) => (
                                    <Link
                                        key={c.id}
                                        href={`/workspaces/${workspace.id}/boards/${c.board_id}?card=${c.id}`}
                                        className="flex items-center justify-between gap-3 p-3 rounded-[10px] border-2 border-[#111111] bg-[#FEF9EF] hover:bg-[#FFE4D1] transition-colors duration-120"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <PriorityStripe priority={c.priority} showLabel />
                                            <div className="min-w-0">
                                                <p className="text-[14px] font-bold truncate">{c.title}</p>
                                                <p className="text-[12px] text-[#5A5A5A]">{c.board_name}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <StatusPill status={c.status} />
                                            <span
                                                className={`px-2 py-0.5 rounded-[6px] border-2 border-[#111111] text-[11px] font-mono font-bold ${
                                                    c.is_overdue ? 'bg-[#EF4444] text-white' : 'bg-white'
                                                }`}
                                            >
                                                {formatShortDate(c.due_date)}
                                            </span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </BrutalCard>

                    {/* Member Workload & Activity */}
                    <div className="space-y-6">
                        <BrutalCard className="p-5">
                            <h2 className="font-display text-[18px] font-bold mb-4">Team Workload</h2>
                            <div className="space-y-3">
                                {member_workload.map((m) => (
                                    <div key={m.id} className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <AvatarBadge name={m.name} color={m.avatar_color} size="sm" />
                                            <span className="text-[13px] font-bold truncate">{m.name}</span>
                                        </div>
                                        <span className="text-[12px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#F4EFE4] border border-[#111111] shrink-0">
                                            {m.active} open · {m.completed} done
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </BrutalCard>

                        <BrutalCard className="p-5">
                            <h2 className="font-display text-[18px] font-bold flex items-center gap-2 mb-4">
                                <Activity className="w-4 h-4 text-[#FF5C00]" />
                                Recent Activity
                            </h2>
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {recent_activities.length === 0 ? (
                                    <p className="text-[13px] text-[#5A5A5A]">No activity recorded yet.</p>
                                ) : (
                                    recent_activities.map((a) => (
                                        <div key={a.id} className="text-[12px] border-l-2 border-[#111111] pl-3">
                                            <p className="font-medium text-[#111111]">{a.description}</p>
                                            <span className="text-[10px] font-mono text-[#5A5A5A]">
                                                {formatRelativeTime(a.created_at)}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </BrutalCard>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
