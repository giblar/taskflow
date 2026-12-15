<?php

namespace App\Http\Controllers;

use App\Actions\MoveCardAction;
use App\Events\BoardUpdated;
use App\Models\Automation;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\Label;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\TaskflowNotification;
use App\Services\ActivityService;
use App\Services\AutomationService;
use App\Services\DependencyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CardController extends Controller
{
    public function __construct(
        protected MoveCardAction $moveCardAction,
        protected DependencyService $dependencyService,
        protected ActivityService $activityService,
        protected AutomationService $automationService,
    ) {}

    public function store(Request $request, Workspace $workspace, Board $board): RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('createCard', $board);

        $validated = $request->validate([
            'list_id' => ['required', 'integer', Rule::exists('lists', 'id')->where('board_id', $board->id)],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:10000'],
            'priority' => ['nullable', Rule::in(Card::PRIORITIES)],
            'start_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'assignee_ids' => ['nullable', 'array'],
            'assignee_ids.*' => ['integer', 'exists:users,id'],
            'label_ids' => ['nullable', 'array'],
            'label_ids.*' => ['integer', 'exists:labels,id'],
        ]);

        $list = BoardList::findOrFail($validated['list_id']);
        $maxPosition = $list->cards()->where('is_archived', false)->max('position');
        $status = $list->is_done_list ? 'done' : match (true) {
            str_contains(strtolower($list->slug ?: $list->name), 'backlog') => 'backlog',
            str_contains(strtolower($list->slug ?: $list->name), 'progress') => 'in_progress',
            str_contains(strtolower($list->slug ?: $list->name), 'review') => 'in_review',
            str_contains(strtolower($list->slug ?: $list->name), 'done') => 'done',
            default => 'todo',
        };

        $card = Card::create([
            'board_id' => $board->id,
            'list_id' => $list->id,
            'created_by' => $request->user()->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'priority' => $validated['priority'] ?? 'medium',
            'status' => $status,
            'position' => is_null($maxPosition) ? 0 : $maxPosition + 1,
            'start_date' => $validated['start_date'] ?? null,
            'due_date' => $validated['due_date'] ?? null,
            'completed_at' => $status === 'done' ? now() : null,
        ]);

        if (! empty($validated['assignee_ids'])) {
            $validMemberIds = $workspace->members()->whereIn('users.id', $validated['assignee_ids'])->pluck('users.id')->all();
            $card->assignees()->sync($validMemberIds);
            $this->notifyNewAssignees($card, $validMemberIds, $request->user());
        }

        if (! empty($validated['label_ids'])) {
            $card->labels()->sync($validated['label_ids']);
        }

        $this->activityService->log(
            $workspace,
            $request->user(),
            'card.created',
            "{$request->user()->name} created \"{$card->title}\" in {$list->name}",
            $board,
            $card,
        );

        $this->automationService->handleTrigger(Automation::TRIGGER_CARD_CREATED, $card, ['actor' => $request->user()]);
        broadcast(new BoardUpdated($board->id, 'card.created', ['card_id' => $card->id]))->toOthers();

        return back()->with('success', "Task \"{$card->title}\" created.");
    }

    public function show(Request $request, Workspace $workspace, Board $board, Card $card): JsonResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('view', $card);

        $card->load([
            'list:id,name,color',
            'creator:id,name,avatar_color',
            'assignees:id,name,email,avatar_color',
            'labels:id,name,color',
            'checklists.items',
            'comments.user:id,name,avatar_color',
            'attachments.user:id,name',
            'dependencies:id,title,status,priority',
            'dependents:id,title,status,priority',
            'activities' => fn ($q) => $q->with('user:id,name,avatar_color')->limit(20),
        ]);

        $availablePrerequisites = $board->cards()
            ->where('id', '!=', $card->id)
            ->where('is_archived', false)
            ->orderBy('title')
            ->get(['id', 'title', 'status', 'priority']);

        return response()->json([
            'card' => [
                'id' => $card->id,
                'board_id' => $card->board_id,
                'list_id' => $card->list_id,
                'list_name' => $card->list?->name,
                'title' => $card->title,
                'description' => $card->description,
                'priority' => $card->priority,
                'status' => $card->status,
                'start_date' => $card->start_date?->format('Y-m-d'),
                'due_date' => $card->due_date?->format('Y-m-d\TH:i'),
                'due_date_iso' => $card->due_date?->toIso8601String(),
                'completed_at' => $card->completed_at?->toIso8601String(),
                'is_overdue' => $card->status !== 'done' && ($card->is_overdue || ($card->due_date && $card->due_date->isPast())),
                'creator' => $card->creator,
                'assignees' => $card->assignees,
                'labels' => $card->labels,
                'checklists' => $card->checklists,
                'comments' => $card->comments->map(fn ($c) => [
                    'id' => $c->id,
                    'body' => $c->body,
                    'edited_at' => $c->edited_at?->toIso8601String(),
                    'created_at' => $c->created_at->toIso8601String(),
                    'user' => $c->user,
                    'can_edit' => (int) $c->user_id === (int) $request->user()->id,
                    'can_delete' => (int) $c->user_id === (int) $request->user()->id || $workspace->userIsAdmin($request->user()),
                ]),
                'attachments' => $card->attachments->map(fn ($a) => [
                    'id' => $a->id,
                    'original_name' => $a->original_name,
                    'mime_type' => $a->mime_type,
                    'file_size' => $a->file_size,
                    'created_at' => $a->created_at->toIso8601String(),
                    'user' => $a->user,
                    'download_url' => route('attachments.download', [$workspace->id, $board->id, $card->id, $a->id]),
                ]),
                'dependencies' => $card->dependencies,
                'dependents' => $card->dependents,
                'activities' => $card->activities->map(fn ($act) => [
                    'id' => $act->id,
                    'action' => $act->action,
                    'description' => $act->description,
                    'created_at' => $act->created_at->toIso8601String(),
                    'user' => $act->user,
                ]),
            ],
            'available_prerequisites' => $availablePrerequisites,
        ]);
    }

    public function update(Request $request, Workspace $workspace, Board $board, Card $card): RedirectResponse|JsonResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:10000'],
            'priority' => ['sometimes', Rule::in(Card::PRIORITIES)],
            'status' => ['sometimes', Rule::in(Card::STATUSES)],
            'start_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'assignee_ids' => ['sometimes', 'array'],
            'assignee_ids.*' => ['integer', 'exists:users,id'],
            'label_ids' => ['sometimes', 'array'],
            'label_ids.*' => ['integer', 'exists:labels,id'],
        ]);

        if (isset($validated['status']) && $validated['status'] === 'done' && $card->status !== 'done') {
            $this->dependencyService->ensureCanComplete($card);
            $validated['completed_at'] = now();
            $validated['is_overdue'] = false;
        } elseif (isset($validated['status']) && $validated['status'] !== 'done') {
            $validated['completed_at'] = null;
        }

        $assigneeIds = $validated['assignee_ids'] ?? null;
        $labelIds = $validated['label_ids'] ?? null;
        unset($validated['assignee_ids'], $validated['label_ids']);

        $card->update($validated);

        if (is_array($assigneeIds)) {
            $previousIds = $card->assignees()->pluck('users.id')->all();
            $validMemberIds = $workspace->members()->whereIn('users.id', $assigneeIds)->pluck('users.id')->all();
            $card->assignees()->sync($validMemberIds);

            $addedIds = array_diff($validMemberIds, $previousIds);
            if (! empty($addedIds)) {
                $this->notifyNewAssignees($card, $addedIds, $request->user());
                $this->automationService->handleTrigger(Automation::TRIGGER_CARD_ASSIGNED, $card, ['actor' => $request->user()]);
            }
        }

        if (is_array($labelIds)) {
            $card->labels()->sync($labelIds);
        }

        $this->activityService->log(
            $workspace,
            $request->user(),
            'card.updated',
            "{$request->user()->name} updated \"{$card->title}\"",
            $board,
            $card,
        );

        broadcast(new BoardUpdated($board->id, 'card.updated', ['card_id' => $card->id]))->toOthers();

        if ($request->expectsJson()) {
            return response()->json(['status' => 'ok', 'card' => $card->fresh()]);
        }

        return back()->with('success', 'Task updated.');
    }

    public function move(Request $request, Workspace $workspace, Board $board, Card $card): JsonResponse|RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $validated = $request->validate([
            'list_id' => ['required', 'integer', Rule::exists('lists', 'id')->where('board_id', $board->id)],
            'position' => ['required', 'integer', 'min:0'],
        ]);

        $targetList = BoardList::findOrFail($validated['list_id']);
        $movedCard = $this->moveCardAction->execute($card, $targetList, (int) $validated['position'], $request->user());

        if ($request->expectsJson()) {
            return response()->json([
                'status' => 'ok',
                'card' => $movedCard,
            ]);
        }

        return back();
    }

    public function destroy(Request $request, Workspace $workspace, Board $board, Card $card): RedirectResponse|JsonResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('delete', $card);

        $title = $card->title;
        $card->update(['is_archived' => true]);
        $card->delete();

        $this->activityService->log(
            $workspace,
            $request->user(),
            'card.deleted',
            "{$request->user()->name} deleted \"{$title}\"",
            $board,
        );

        broadcast(new BoardUpdated($board->id, 'card.deleted', ['card_id' => $card->id]))->toOthers();

        if ($request->expectsJson()) {
            return response()->json(['status' => 'ok']);
        }

        return back()->with('success', "Task \"{$title}\" deleted.");
    }

    public function addDependency(Request $request, Workspace $workspace, Board $board, Card $card): JsonResponse|RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $validated = $request->validate([
            'depends_on_card_id' => ['required', 'integer', 'exists:cards,id'],
        ]);

        $prerequisite = Card::findOrFail($validated['depends_on_card_id']);
        $this->dependencyService->addDependency($card, $prerequisite);

        $this->activityService->log(
            $workspace,
            $request->user(),
            'card.dependency_added',
            "{$request->user()->name} linked \"{$card->title}\" as blocked by \"{$prerequisite->title}\"",
            $board,
            $card,
        );

        if ($request->expectsJson()) {
            return response()->json(['status' => 'ok']);
        }

        return back()->with('success', 'Dependency added.');
    }

    public function removeDependency(Request $request, Workspace $workspace, Board $board, Card $card, Card $prerequisite): JsonResponse|RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $card);

        $this->dependencyService->removeDependency($card, $prerequisite);

        if ($request->expectsJson()) {
            return response()->json(['status' => 'ok']);
        }

        return back()->with('success', 'Dependency removed.');
    }

    public function createLabel(Request $request, Workspace $workspace, Board $board): JsonResponse|RedirectResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id, 404);
        $this->authorize('update', $board);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50'],
            'color' => ['required', 'string', 'max:20'],
        ]);

        $label = Label::firstOrCreate(
            ['workspace_id' => $workspace->id, 'board_id' => $board->id, 'name' => $validated['name']],
            ['color' => $validated['color']]
        );

        if ($request->expectsJson()) {
            return response()->json(['label' => $label], 201);
        }

        return back()->with('success', "Label \"{$label->name}\" created.");
    }

    protected function notifyNewAssignees(Card $card, array $userIds, User $actor): void
    {
        $actionUrl = route('boards.show', [$card->board->workspace_id, $card->board_id]).'?card='.$card->id;
        $users = User::whereIn('id', $userIds)->where('id', '!=', $actor->id)->get();

        foreach ($users as $user) {
            $user->notify(new TaskflowNotification(
                title: 'Assigned to Task',
                message: "{$actor->name} assigned you to \"{$card->title}\".",
                category: 'assignment',
                actionUrl: $actionUrl,
                meta: ['card_id' => $card->id, 'board_id' => $card->board_id],
            ));
        }
    }
}
