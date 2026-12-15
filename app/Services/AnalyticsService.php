<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Card;
use App\Models\Workspace;
use Carbon\Carbon;

class AnalyticsService
{
    public function getWorkspaceMetrics(Workspace $workspace): array
    {
        $boardIds = $workspace->boards()->where('is_archived', false)->pluck('id');

        $cards = Card::query()
            ->whereIn('board_id', $boardIds)
            ->where('is_archived', false)
            ->with(['assignees:id,name,avatar_color', 'board:id,name,color'])
            ->get();

        $total = $cards->count();
        $completed = $cards->where('status', 'done')->count();
        $inProgress = $cards->whereIn('status', ['in_progress', 'in_review'])->count();
        $overdue = $cards->filter(fn ($c) => $c->status !== 'done' && (
            $c->is_overdue || ($c->due_date && $c->due_date->isPast())
        ))->count();

        $completionRate = $total > 0 ? round(($completed / $total) * 100, 1) : 0;
        $overduePercentage = $total > 0 ? round(($overdue / $total) * 100, 1) : 0;

        $completedWithDuration = $cards->filter(fn ($c) => $c->status === 'done' && $c->completed_at);
        $avgCompletionHours = $completedWithDuration->isNotEmpty()
            ? round($completedWithDuration->avg(fn ($c) => max(0.5, $c->created_at->diffInMinutes($c->completed_at) / 60)), 1)
            : 0;

        $statusDistribution = collect(Card::STATUSES)->map(fn ($status) => [
            'status' => $status,
            'count' => $cards->where('status', $status)->count(),
        ])->values()->all();

        $priorityDistribution = collect(Card::PRIORITIES)->map(fn ($priority) => [
            'priority' => $priority,
            'count' => $cards->where('priority', $priority)->count(),
        ])->values()->all();

        $members = $workspace->members()->get(['users.id', 'users.name', 'users.avatar_color']);
        $memberWorkload = $members->map(function ($member) use ($cards) {
            $memberCards = $cards->filter(fn ($c) => $c->assignees->contains('id', $member->id));
            $doneCount = $memberCards->where('status', 'done')->count();
            $activeCount = $memberCards->where('status', '!=', 'done')->count();

            return [
                'id' => $member->id,
                'name' => $member->name,
                'avatar_color' => $member->avatar_color,
                'total' => $memberCards->count(),
                'active' => $activeCount,
                'completed' => $doneCount,
            ];
        })->sortByDesc('total')->values()->all();

        $weeklyProductivity = collect(range(6, 0))->map(function ($daysAgo) use ($cards) {
            $day = Carbon::today()->subDays($daysAgo);
            $completedOnDay = $cards->filter(
                fn ($c) => $c->completed_at && $c->completed_at->isSameDay($day)
            )->count();
            $createdOnDay = $cards->filter(
                fn ($c) => $c->created_at && $c->created_at->isSameDay($day)
            )->count();

            return [
                'date' => $day->format('Y-m-d'),
                'label' => $day->format('D'),
                'completed' => $completedOnDay,
                'created' => $createdOnDay,
            ];
        })->values()->all();

        $upcomingDeadlines = $cards
            ->filter(fn ($c) => $c->status !== 'done' && $c->due_date !== null)
            ->sortBy('due_date')
            ->take(8)
            ->map(fn ($c) => [
                'id' => $c->id,
                'title' => $c->title,
                'priority' => $c->priority,
                'status' => $c->status,
                'due_date' => $c->due_date->toIso8601String(),
                'is_overdue' => $c->due_date->isPast(),
                'board_id' => $c->board_id,
                'board_name' => $c->board?->name,
                'assignees' => $c->assignees->map(fn ($u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'avatar_color' => $u->avatar_color,
                ])->values(),
            ])
            ->values()
            ->all();

        $recentActivities = Activity::query()
            ->where('workspace_id', $workspace->id)
            ->with(['user:id,name,avatar_color', 'board:id,name'])
            ->latest()
            ->limit(15)
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'action' => $a->action,
                'description' => $a->description,
                'created_at' => $a->created_at->toIso8601String(),
                'user' => $a->user ? [
                    'id' => $a->user->id,
                    'name' => $a->user->name,
                    'avatar_color' => $a->user->avatar_color,
                ] : null,
                'board_name' => $a->board?->name,
            ])
            ->all();

        return [
            'summary' => [
                'total' => $total,
                'completed' => $completed,
                'in_progress' => $inProgress,
                'overdue' => $overdue,
                'completion_rate' => $completionRate,
                'overdue_percentage' => $overduePercentage,
                'avg_completion_hours' => $avgCompletionHours,
            ],
            'status_distribution' => $statusDistribution,
            'priority_distribution' => $priorityDistribution,
            'member_workload' => $memberWorkload,
            'weekly_productivity' => $weeklyProductivity,
            'upcoming_deadlines' => $upcomingDeadlines,
            'recent_activities' => $recentActivities,
        ];
    }
}
