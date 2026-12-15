<?php

namespace App\Http\Controllers;

use App\Models\Board;
use App\Models\Card;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    public function index(Request $request, Workspace $workspace): Response
    {
        $this->authorize('view', $workspace);

        $q = trim((string) $request->query('q', ''));
        $status = $request->query('status', '');
        $priority = $request->query('priority', '');
        $assigneeId = $request->query('assignee', '');
        $overdueOnly = $request->boolean('overdue');

        $boardIds = $workspace->boards()->where('is_archived', false)->pluck('id');

        $cardsQuery = Card::query()
            ->whereIn('board_id', $boardIds)
            ->where('is_archived', false)
            ->with(['board:id,name,color', 'list:id,name', 'assignees:id,name,avatar_color', 'labels:id,name,color']);

        if ($q !== '') {
            $cardsQuery->where(function ($sub) use ($q) {
                $sub->where('title', 'like', "%{$q}%")
                    ->orWhere('description', 'like', "%{$q}%");
            });
        }

        if ($status !== '') {
            $cardsQuery->where('status', $status);
        }

        if ($priority !== '') {
            $cardsQuery->where('priority', $priority);
        }

        if ($assigneeId !== '') {
            $cardsQuery->whereHas('assignees', fn ($sub) => $sub->where('users.id', $assigneeId));
        }

        if ($overdueOnly) {
            $cardsQuery->where('status', '!=', 'done')
                ->where(fn ($sub) => $sub->where('is_overdue', true)->orWhere('due_date', '<', now()));
        }

        $cards = $cardsQuery->latest('updated_at')->limit(50)->get()->map(fn ($c) => [
            'id' => $c->id,
            'title' => $c->title,
            'description' => $c->description,
            'priority' => $c->priority,
            'status' => $c->status,
            'due_date' => $c->due_date?->toIso8601String(),
            'is_overdue' => $c->status !== 'done' && ($c->is_overdue || ($c->due_date && $c->due_date->isPast())),
            'board_id' => $c->board_id,
            'board_name' => $c->board?->name,
            'list_name' => $c->list?->name,
            'assignees' => $c->assignees,
            'labels' => $c->labels,
        ]);

        $boards = $workspace->boards()
            ->where('is_archived', false)
            ->when($q !== '', fn ($query) => $query->where('name', 'like', "%{$q}%"))
            ->get(['id', 'name', 'color', 'description']);

        $members = $workspace->members()
            ->get(['users.id', 'users.name', 'users.email', 'users.avatar_color']);

        return Inertia::render('Search/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
            ],
            'filters' => [
                'q' => $q,
                'status' => $status,
                'priority' => $priority,
                'assignee' => $assigneeId,
                'overdue' => $overdueOnly,
            ],
            'cards' => $cards,
            'boards' => $boards,
            'members' => $members,
        ]);
    }

    public function quick(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $workspaceIds = $request->user()->workspaces()->pluck('workspaces.id');

        $boards = Board::query()
            ->whereIn('workspace_id', $workspaceIds)
            ->where('is_archived', false)
            ->when($q !== '', fn ($query) => $query->where('name', 'like', "%{$q}%"))
            ->with('workspace:id,name')
            ->limit(5)
            ->get()
            ->map(fn ($b) => [
                'type' => 'board',
                'id' => $b->id,
                'title' => $b->name,
                'subtitle' => $b->workspace?->name,
                'url' => route('boards.show', [$b->workspace_id, $b->id]),
            ]);

        $boardIds = Board::whereIn('workspace_id', $workspaceIds)->where('is_archived', false)->pluck('id');

        $cards = Card::query()
            ->whereIn('board_id', $boardIds)
            ->where('is_archived', false)
            ->when($q !== '', fn ($query) => $query->where('title', 'like', "%{$q}%"))
            ->with('board:id,workspace_id,name')
            ->latest('updated_at')
            ->limit(5)
            ->get()
            ->map(fn ($c) => [
                'type' => 'card',
                'id' => $c->id,
                'title' => $c->title,
                'subtitle' => "{$c->board?->name} · {$c->status}",
                'priority' => $c->priority,
                'url' => route('boards.show', [$c->board->workspace_id, $c->board_id]).'?card='.$c->id,
            ]);

        return response()->json([
            'boards' => $boards,
            'cards' => $cards,
        ]);
    }
}
