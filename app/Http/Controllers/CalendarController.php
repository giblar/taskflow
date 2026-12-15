<?php

namespace App\Http\Controllers;

use App\Models\Card;
use App\Models\Workspace;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CalendarController extends Controller
{
    public function index(Request $request, Workspace $workspace): Response
    {
        $this->authorize('view', $workspace);

        $view = in_array($request->query('view'), ['month', 'week'], true)
            ? $request->query('view')
            : 'month';

        $anchor = $request->query('date')
            ? Carbon::parse($request->query('date'))
            : Carbon::today();

        $rangeStart = $view === 'week'
            ? $anchor->copy()->startOfWeek()
            : $anchor->copy()->startOfMonth()->startOfWeek();

        $rangeEnd = $view === 'week'
            ? $anchor->copy()->endOfWeek()
            : $anchor->copy()->endOfMonth()->endOfWeek();

        $boardIds = $workspace->boards()->where('is_archived', false)->pluck('id');

        $cards = Card::query()
            ->whereIn('board_id', $boardIds)
            ->where('is_archived', false)
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [$rangeStart->copy()->startOfDay(), $rangeEnd->copy()->endOfDay()])
            ->with(['board:id,name,color', 'assignees:id,name,avatar_color'])
            ->orderBy('due_date')
            ->get()
            ->map(fn ($c) => [
                'id' => $c->id,
                'title' => $c->title,
                'priority' => $c->priority,
                'status' => $c->status,
                'due_date' => $c->due_date->toIso8601String(),
                'date_key' => $c->due_date->format('Y-m-d'),
                'is_overdue' => $c->status !== 'done' && $c->due_date->isPast(),
                'board_id' => $c->board_id,
                'board_name' => $c->board?->name,
                'board_color' => $c->board?->color,
                'assignees' => $c->assignees,
            ]);

        $overdueCount = Card::query()
            ->whereIn('board_id', $boardIds)
            ->where('is_archived', false)
            ->where('status', '!=', 'done')
            ->whereNotNull('due_date')
            ->where('due_date', '<', now())
            ->count();

        return Inertia::render('Calendar/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
            ],
            'view' => $view,
            'anchorDate' => $anchor->format('Y-m-d'),
            'rangeStart' => $rangeStart->format('Y-m-d'),
            'rangeEnd' => $rangeEnd->format('Y-m-d'),
            'cards' => $cards,
            'overdueCount' => $overdueCount,
        ]);
    }
}
