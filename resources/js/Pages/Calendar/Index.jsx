import React, { useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import PressableButton from '../../Components/ui/PressableButton';
import { getPriorityColor } from '../../Components/ui/PriorityStripe';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Index({ workspace, view, anchorDate, rangeStart, rangeEnd, cards = [], overdueCount = 0 }) {
    const days = useMemo(() => {
        const list = [];
        const start = new Date(`${rangeStart}T00:00:00`);
        const end = new Date(`${rangeEnd}T00:00:00`);
        const cursor = new Date(start);
        while (cursor <= end) {
            const key = cursor.toISOString().slice(0, 10);
            list.push({
                key,
                dayNum: cursor.getDate(),
                month: cursor.getMonth(),
                isToday: key === new Date().toISOString().slice(0, 10),
            });
            cursor.setDate(cursor.getDate() + 1);
        }
        return list;
    }, [rangeStart, rangeEnd]);

    const cardsByDate = useMemo(() => {
        const map = {};
        for (const c of cards) {
            if (!map[c.date_key]) map[c.date_key] = [];
            map[c.date_key].push(c);
        }
        return map;
    }, [cards]);

    const anchorObj = new Date(`${anchorDate}T00:00:00`);
    const monthLabel = anchorObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const shiftDate = (direction) => {
        const next = new Date(`${anchorDate}T00:00:00`);
        if (view === 'week') {
            next.setDate(next.getDate() + direction * 7);
        } else {
            next.setMonth(next.getMonth() + direction);
        }
        router.visit(`/workspaces/${workspace.id}/calendar?view=${view}&date=${next.toISOString().slice(0, 10)}`);
    };

    const switchView = (nextView) => {
        router.visit(`/workspaces/${workspace.id}/calendar?view=${nextView}&date=${anchorDate}`);
    };

    return (
        <AppLayout
            workspace={workspace}
            title="Calendar"
            headerActions={
                <div className="flex items-center gap-2">
                    <PressableButton
                        size="sm"
                        variant={view === 'month' ? 'primary' : 'secondary'}
                        onClick={() => switchView('month')}
                    >
                        Month
                    </PressableButton>
                    <PressableButton
                        size="sm"
                        variant={view === 'week' ? 'primary' : 'secondary'}
                        onClick={() => switchView('week')}
                    >
                        Week
                    </PressableButton>
                </div>
            }
        >
            <Head title={`${workspace.name} — Calendar`} />

            <div className="space-y-4">
                {/* Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <PressableButton size="sm" variant="secondary" onClick={() => shiftDate(-1)}>
                            <ChevronLeft className="w-4 h-4" />
                        </PressableButton>
                        <h2 className="font-display text-[22px] font-bold px-2">{monthLabel}</h2>
                        <PressableButton size="sm" variant="secondary" onClick={() => shiftDate(1)}>
                            <ChevronRight className="w-4 h-4" />
                        </PressableButton>
                        <PressableButton
                            size="sm"
                            variant="muted"
                            onClick={() => router.visit(`/workspaces/${workspace.id}/calendar?view=${view}`)}
                        >
                            Today
                        </PressableButton>
                    </div>

                    {overdueCount > 0 && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FEE2E2] border-2 border-[#111111] text-[12px] font-bold text-[#EF4444]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {overdueCount} overdue task{overdueCount > 1 ? 's' : ''}
                        </span>
                    )}
                </div>

                {/* Calendar Grid */}
                <BrutalCard className="overflow-hidden">
                    <div className="grid grid-cols-7 bg-[#FEF9EF] border-b-2 border-[#111111]">
                        {WEEKDAYS.map((day) => (
                            <div
                                key={day}
                                className="px-3 py-2 text-[12px] font-bold uppercase tracking-[0.04em] text-[#5A5A5A] border-r border-[#111111]/15 last:border-r-0"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 divide-x divide-y divide-[#111111]/15">
                        {days.map((d) => {
                            const dayCards = cardsByDate[d.key] || [];
                            const isCurrentMonth = d.month === anchorObj.getMonth();
                            return (
                                <div
                                    key={d.key}
                                    className={`p-2 ${view === 'week' ? 'min-h-[260px]' : 'min-h-[120px]'} ${
                                        isCurrentMonth || view === 'week' ? 'bg-white' : 'bg-[#F4EFE4]/60'
                                    }`}
                                >
                                    <div className="flex justify-between items-center mb-1.5">
                                        <span
                                            className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[12px] font-mono font-bold ${
                                                d.isToday
                                                    ? 'bg-[#FF5C00] text-white border-2 border-[#111111]'
                                                    : 'text-[#111111]'
                                            }`}
                                        >
                                            {d.dayNum}
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        {dayCards.map((c) => (
                                            <Link
                                                key={c.id}
                                                href={`/workspaces/${workspace.id}/boards/${c.board_id}?card=${c.id}`}
                                                style={{ borderLeftColor: getPriorityColor(c.priority) }}
                                                className={`block px-2 py-1 rounded-[6px] border-2 border-[#111111] border-l-4 text-[11px] font-bold truncate hover:bg-[#FFE4D1] transition-colors duration-120 ${
                                                    c.is_overdue
                                                        ? 'bg-[#FEE2E2] text-[#111111]'
                                                        : c.status === 'done'
                                                        ? 'bg-[#DCFCE7] line-through text-[#5A5A5A]'
                                                        : 'bg-[#FEF9EF] text-[#111111]'
                                                }`}
                                                title={`${c.title} (${c.board_name})`}
                                            >
                                                {c.title}
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </BrutalCard>
            </div>
        </AppLayout>
    );
}
