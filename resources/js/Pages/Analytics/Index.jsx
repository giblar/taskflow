import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import StatusPill from '../../Components/ui/StatusPill';
import AvatarBadge from '../../Components/ui/AvatarBadge';
import { getPriorityColor } from '../../Components/ui/PriorityStripe';

export default function Index({ workspace, metrics }) {
    const {
        summary,
        status_distribution = [],
        priority_distribution = [],
        member_workload = [],
        weekly_productivity = [],
    } = metrics;

    const maxWeekly = Math.max(1, ...weekly_productivity.map((d) => Math.max(d.completed, d.created)));

    return (
        <AppLayout workspace={workspace} title="Analytics">
            <Head title={`${workspace.name} — Analytics`} />

            <div className="space-y-6">
                {/* Headline Metrics */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <BrutalCard className="p-5 bg-[#DCFCE7]">
                        <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#5A5A5A]">
                            Completion Rate
                        </p>
                        <p className="font-display text-[36px] font-bold mt-2">{summary.completion_rate}%</p>
                        <p className="text-[12px] font-medium text-[#5A5A5A] mt-1">
                            {summary.completed} of {summary.total} tasks
                        </p>
                    </BrutalCard>

                    <BrutalCard className="p-5 bg-white">
                        <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#5A5A5A]">
                            Avg Completion Time
                        </p>
                        <p className="font-display text-[36px] font-bold mt-2">{summary.avg_completion_hours}h</p>
                        <p className="text-[12px] font-medium text-[#5A5A5A] mt-1">From creation to Done</p>
                    </BrutalCard>

                    <BrutalCard className="p-5 bg-[#FEE2E2]">
                        <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#5A5A5A]">
                            Overdue Rate
                        </p>
                        <p className="font-display text-[36px] font-bold mt-2">{summary.overdue_percentage}%</p>
                        <p className="text-[12px] font-medium text-[#5A5A5A] mt-1">
                            {summary.overdue} overdue tasks
                        </p>
                    </BrutalCard>

                    <BrutalCard className="p-5 bg-[#FFE4D1]">
                        <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#5A5A5A]">
                            Active Pipeline
                        </p>
                        <p className="font-display text-[36px] font-bold mt-2">{summary.in_progress}</p>
                        <p className="text-[12px] font-medium text-[#5A5A5A] mt-1">In Progress & Review</p>
                    </BrutalCard>
                </div>

                {/* Weekly Productivity Chart */}
                <BrutalCard className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="font-display text-[20px] font-bold">Weekly Productivity</h2>
                            <p className="text-[13px] text-[#5A5A5A]">Tasks created vs completed over the past 7 days.</p>
                        </div>
                        <div className="flex items-center gap-4 text-[12px] font-bold">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-3 h-3 bg-[#FF5C00] border border-[#111111]" /> Created
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-3 h-3 bg-[#22C55E] border border-[#111111]" /> Completed
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
                        {weekly_productivity.map((day) => (
                            <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                                <div className="flex items-end gap-1.5 h-32 w-full justify-center">
                                    <div
                                        title={`Created: ${day.created}`}
                                        style={{ height: `${Math.max(8, (day.created / maxWeekly) * 100)}%` }}
                                        className="w-5 bg-[#FF5C00] border-2 border-[#111111] rounded-t-[4px]"
                                    />
                                    <div
                                        title={`Completed: ${day.completed}`}
                                        style={{ height: `${Math.max(8, (day.completed / maxWeekly) * 100)}%` }}
                                        className="w-5 bg-[#22C55E] border-2 border-[#111111] rounded-t-[4px]"
                                    />
                                </div>
                                <span className="text-[12px] font-mono font-bold">{day.label}</span>
                            </div>
                        ))}
                    </div>
                </BrutalCard>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Status Distribution */}
                    <BrutalCard className="p-6">
                        <h2 className="font-display text-[18px] font-bold mb-4">By Status</h2>
                        <div className="space-y-3">
                            {status_distribution.map((s) => {
                                const pct = summary.total ? Math.round((s.count / summary.total) * 100) : 0;
                                return (
                                    <div key={s.status} className="space-y-1">
                                        <div className="flex items-center justify-between">
                                            <StatusPill status={s.status} />
                                            <span className="text-[12px] font-mono font-bold">
                                                {s.count} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="h-2.5 bg-[#F4EFE4] border border-[#111111] rounded-full overflow-hidden">
                                            <div className="h-full bg-[#111111]" style={{ width: `${pct}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </BrutalCard>

                    {/* Priority Distribution */}
                    <BrutalCard className="p-6">
                        <h2 className="font-display text-[18px] font-bold mb-4">By Priority</h2>
                        <div className="space-y-3">
                            {priority_distribution.map((p) => {
                                const pct = summary.total ? Math.round((p.count / summary.total) * 100) : 0;
                                return (
                                    <div key={p.priority} className="space-y-1">
                                        <div className="flex items-center justify-between text-[13px] font-bold uppercase">
                                            <span>{p.priority}</span>
                                            <span className="font-mono">{p.count}</span>
                                        </div>
                                        <div className="h-3 bg-[#F4EFE4] border border-[#111111] rounded-full overflow-hidden">
                                            <div
                                                className="h-full"
                                                style={{
                                                    width: `${pct}%`,
                                                    backgroundColor: getPriorityColor(p.priority),
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </BrutalCard>

                    {/* Member Workload */}
                    <BrutalCard className="p-6">
                        <h2 className="font-display text-[18px] font-bold mb-4">Member Workload</h2>
                        <div className="space-y-3">
                            {member_workload.map((m) => (
                                <div
                                    key={m.id}
                                    className="flex items-center justify-between gap-2 p-2.5 rounded-[8px] bg-[#FEF9EF] border-2 border-[#111111]"
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <AvatarBadge name={m.name} color={m.avatar_color} size="sm" />
                                        <span className="text-[13px] font-bold truncate">{m.name}</span>
                                    </div>
                                    <span className="text-[12px] font-mono font-bold shrink-0">
                                        {m.completed}/{m.total}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </BrutalCard>
                </div>
            </div>
        </AppLayout>
    );
}
