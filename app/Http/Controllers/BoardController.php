<?php

namespace App\Http\Controllers;

use App\Events\BoardUpdated;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Label;
use App\Models\Workspace;
use App\Services\ActivityService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BoardController extends Controller
{
    public function __construct(
        protected ActivityService $activityService,
    ) {}

    public function index(Request $request, Workspace $workspace): Response
    {
        $this->authorize('view', $workspace);

        $showArchived = $request->boolean('archived');

        $boards = $workspace->boards()
            ->where('is_archived', $showArchived)
            ->withCount([
                'cards' => fn ($q) => $q->where('is_archived', false),
                'lists' => fn ($q) => $q->where('is_archived', false),
            ])
            ->latest('updated_at')
            ->get()
            ->map(fn ($b) => [
                'id' => $b->id,
                'name' => $b->name,
                'description' => $b->description,
                'color' => $b->color,
                'is_archived' => $b->is_archived,
                'cards_count' => $b->cards_count,
                'lists_count' => $b->lists_count,
                'updated_at' => $b->updated_at->toIso8601String(),
            ]);

        return Inertia::render('Boards/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
                'can_edit' => $workspace->userCanEdit($request->user()),
            ],
            'boards' => $boards,
            'showArchived' => $showArchived,
        ]);
    }

    public function store(Request $request, Workspace $workspace): RedirectResponse
    {
        $this->authorize('createBoard', $workspace);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'color' => ['nullable', 'string', 'max:20'],
        ]);

        $board = Board::create([
            'workspace_id' => $workspace->id,
            'created_by' => $request->user()->id,
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'color' => $validated['color'] ?? '#FF5C00',
        ]);

        // Create default 5-column workflow
        $defaultLists = [
            ['name' => 'Backlog', 'slug' => 'backlog', 'color' => '#5A5A5A', 'position' => 0, 'is_done_list' => false],
            ['name' => 'To Do', 'slug' => 'todo', 'color' => '#111111', 'position' => 1, 'is_done_list' => false],
            ['name' => 'In Progress', 'slug' => 'in_progress', 'color' => '#3B82F6', 'position' => 2, 'is_done_list' => false],
            ['name' => 'In Review', 'slug' => 'in_review', 'color' => '#FACC15', 'position' => 3, 'is_done_list' => false],
            ['name' => 'Done', 'slug' => 'done', 'color' => '#22C55E', 'position' => 4, 'is_done_list' => true],
        ];

        foreach ($defaultLists as $listData) {
            BoardList::create(['board_id' => $board->id, ...$listData]);
        }

        // Seed default board labels
        foreach ([
            ['name' => 'Feature', 'color' => '#3B82F6'],
            ['name' => 'Bug', 'color' => '#EF4444'],
            ['name' => 'Design', 'color' => '#A855F7'],
            ['name' => 'Ops', 'color' => '#FF5C00'],
        ] as $labelData) {
            Label::create([
                'workspace_id' => $workspace->id,
                'board_id' => $board->id,
                ...$labelData,
            ]);
        }

        $this->activityService->log(
            $workspace,
            $request->user(),
            'board.created',
            "{$request->user()->name} created board \"{$board->name}\"",
            $board,
        );

        return redirect()->route('boards.show', [$workspace->id, $board->id])
            ->with('success', "Board \"{$board->name}\" created.");
    }

    public function show(Request $request, Workspace $workspace, Board $board): Response
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('view', $board);

        $lists = $board->lists()
            ->where('is_archived', false)
            ->with([
                'cards' => fn ($q) => $q->where('is_archived', false)
                    ->orderBy('position')
                    ->with([
                        'assignees:id,name,email,avatar_color',
                        'labels:id,name,color',
                        'checklists.items',
                        'dependencies:id,title,status',
                        'dependents:id,title,status',
                    ])
                    ->withCount(['comments', 'attachments']),
            ])
            ->get()
            ->map(fn ($list) => [
                'id' => $list->id,
                'name' => $list->name,
                'slug' => $list->slug,
                'color' => $list->color,
                'position' => $list->position,
                'is_done_list' => $list->is_done_list,
                'cards' => $list->cards->map(function ($card) {
                    $totalItems = $card->checklists->sum(fn ($cl) => $cl->items->count());
                    $doneItems = $card->checklists->sum(fn ($cl) => $cl->items->where('is_completed', true)->count());

                    return [
                        'id' => $card->id,
                        'list_id' => $card->list_id,
                        'title' => $card->title,
                        'description' => $card->description,
                        'priority' => $card->priority,
                        'status' => $card->status,
                        'position' => $card->position,
                        'start_date' => $card->start_date?->format('Y-m-d'),
                        'due_date' => $card->due_date?->toIso8601String(),
                        'completed_at' => $card->completed_at?->toIso8601String(),
                        'is_overdue' => $card->status !== 'done' && ($card->is_overdue || ($card->due_date && $card->due_date->isPast())),
                        'assignees' => $card->assignees->map(fn ($u) => [
                            'id' => $u->id,
                            'name' => $u->name,
                            'email' => $u->email,
                            'avatar_color' => $u->avatar_color,
                        ])->values(),
                        'labels' => $card->labels->map(fn ($l) => [
                            'id' => $l->id,
                            'name' => $l->name,
                            'color' => $l->color,
                        ])->values(),
                        'checklist_total' => $totalItems,
                        'checklist_done' => $doneItems,
                        'comments_count' => $card->comments_count,
                        'attachments_count' => $card->attachments_count,
                        'blocked_by_count' => $card->dependencies->where('status', '!=', 'done')->count(),
                        'dependencies' => $card->dependencies->map(fn ($d) => [
                            'id' => $d->id,
                            'title' => $d->title,
                            'status' => $d->status,
                        ])->values(),
                    ];
                })->values(),
            ]);

        $workspaceMembers = $workspace->members()
            ->get(['users.id', 'users.name', 'users.email', 'users.avatar_color'])
            ->map(fn ($u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'avatar_color' => $u->avatar_color,
                'role' => $u->pivot->role,
            ]);

        $labels = Label::query()
            ->where('workspace_id', $workspace->id)
            ->where(fn ($q) => $q->whereNull('board_id')->orWhere('board_id', $board->id))
            ->orderBy('name')
            ->get(['id', 'name', 'color']);

        return Inertia::render('Boards/Show', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'color' => $workspace->color,
                'role' => $workspace->getUserRole($request->user()),
                'can_edit' => $workspace->userCanEdit($request->user()),
            ],
            'board' => [
                'id' => $board->id,
                'name' => $board->name,
                'description' => $board->description,
                'color' => $board->color,
                'is_archived' => $board->is_archived,
            ],
            'lists' => $lists,
            'members' => $workspaceMembers,
            'labels' => $labels,
            'initialCardId' => $request->query('card') ? (int) $request->query('card') : null,
        ]);
    }

    public function update(Request $request, Workspace $workspace, Board $board): RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('update', $board);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'color' => ['required', 'string', 'max:20'],
        ]);

        $board->update($validated);

        broadcast(new BoardUpdated($board->id, 'board.updated'))->toOthers();

        return back()->with('success', 'Board updated.');
    }

    public function toggleArchive(Request $request, Workspace $workspace, Board $board): RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('delete', $board);

        $archived = ! $board->is_archived;
        $board->update([
            'is_archived' => $archived,
            'archived_at' => $archived ? now() : null,
        ]);

        return back()->with('success', $archived ? 'Board archived.' : 'Board restored.');
    }

    public function destroy(Request $request, Workspace $workspace, Board $board): RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('delete', $board);

        $name = $board->name;
        $board->delete();

        return redirect()->route('boards.index', $workspace->id)
            ->with('success', "Board \"{$name}\" deleted.");
    }
}
