<?php

namespace App\Http\Controllers;

use App\Events\BoardUpdated;
use App\Models\Board;
use App\Models\Card;
use App\Models\Comment;
use App\Models\Workspace;
use App\Notifications\TaskflowNotification;
use App\Services\ActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    public function __construct(
        protected ActivityService $activityService,
    ) {}

    public function store(Request $request, Workspace $workspace, Board $board, Card $card): JsonResponse
    {
        abort_unless((int) $board->workspace_id === (int) $workspace->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('comment', $card);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $comment = Comment::create([
            'card_id' => $card->id,
            'user_id' => $request->user()->id,
            'body' => trim($validated['body']),
        ]);

        $comment->load('user:id,name,avatar_color');

        $this->notifyMentionsAndAssignees($workspace, $board, $card, $comment, $request->user());

        $this->activityService->log(
            $workspace,
            $request->user(),
            'comment.created',
            "{$request->user()->name} commented on \"{$card->title}\"",
            $board,
            $card,
        );

        broadcast(new BoardUpdated($board->id, 'comment.created', [
            'card_id' => $card->id,
            'comment_id' => $comment->id,
        ]))->toOthers();

        return response()->json([
            'comment' => [
                'id' => $comment->id,
                'body' => $comment->body,
                'edited_at' => null,
                'created_at' => $comment->created_at->toIso8601String(),
                'user' => $comment->user,
                'can_edit' => true,
                'can_delete' => true,
            ],
        ], 201);
    }

    public function update(Request $request, Workspace $workspace, Board $board, Card $card, Comment $comment): JsonResponse
    {
        abort_unless((int) $comment->card_id === (int) $card->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('update', $comment);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $comment->update([
            'body' => trim($validated['body']),
            'edited_at' => now(),
        ]);

        return response()->json(['comment' => $comment->fresh('user:id,name,avatar_color')]);
    }

    public function destroy(Workspace $workspace, Board $board, Card $card, Comment $comment): JsonResponse
    {
        abort_unless((int) $comment->card_id === (int) $card->id && (int) $card->board_id === (int) $board->id, 404);
        $this->authorize('delete', $comment);

        $comment->delete();

        return response()->json(['status' => 'ok']);
    }

    protected function notifyMentionsAndAssignees(Workspace $workspace, Board $board, Card $card, Comment $comment, $actor): void
    {
        $actionUrl = route('boards.show', [$workspace->id, $board->id]).'?card='.$card->id;
        $notifiedIds = [(int) $actor->id];

        // Parse @mentions matching first name or full name (no spaces) or email prefix
        preg_match_all('/@([A-Za-z0-9._-]+)/', $comment->body, $matches);
        $mentionTokens = collect($matches[1] ?? [])->map(fn ($m) => strtolower($m))->unique();

        if ($mentionTokens->isNotEmpty()) {
            $members = $workspace->members()->get();
            foreach ($members as $member) {
                if (in_array((int) $member->id, $notifiedIds, true)) {
                    continue;
                }

                $firstName = strtolower(explode(' ', trim($member->name))[0] ?? '');
                $emailPrefix = strtolower(explode('@', $member->email)[0] ?? '');

                if ($mentionTokens->contains($firstName) || $mentionTokens->contains($emailPrefix)) {
                    $member->notify(new TaskflowNotification(
                        title: 'You were mentioned',
                        message: "{$actor->name} mentioned you on \"{$card->title}\".",
                        category: 'mention',
                        actionUrl: $actionUrl,
                        meta: ['card_id' => $card->id, 'comment_id' => $comment->id],
                    ));
                    $notifiedIds[] = (int) $member->id;
                }
            }
        }

        // Notify other card assignees about the comment
        foreach ($card->assignees()->get() as $assignee) {
            if (in_array((int) $assignee->id, $notifiedIds, true)) {
                continue;
            }

            $assignee->notify(new TaskflowNotification(
                title: 'New Comment',
                message: "{$actor->name} commented on \"{$card->title}\".",
                category: 'comment',
                actionUrl: $actionUrl,
                meta: ['card_id' => $card->id, 'comment_id' => $comment->id],
            ));
            $notifiedIds[] = (int) $assignee->id;
        }
    }
}
