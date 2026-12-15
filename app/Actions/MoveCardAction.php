<?php

namespace App\Actions;

use App\Events\BoardUpdated;
use App\Models\Automation;
use App\Models\BoardList;
use App\Models\Card;
use App\Models\User;
use App\Services\ActivityService;
use App\Services\AutomationService;
use App\Services\DependencyService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MoveCardAction
{
    public function __construct(
        protected DependencyService $dependencyService,
        protected ActivityService $activityService,
        protected AutomationService $automationService,
    ) {}

    public function execute(Card $card, BoardList $targetList, int $targetPosition, User $actor): Card
    {
        if ((int) $card->board_id !== (int) $targetList->board_id) {
            throw ValidationException::withMessages([
                'list_id' => 'Target list must belong to the same board.',
            ]);
        }

        $newStatus = $this->inferStatusFromList($targetList);
        if ($newStatus === 'done' || $targetList->is_done_list) {
            $this->dependencyService->ensureCanComplete($card);
        }

        $sourceListId = (int) $card->list_id;
        $targetListId = (int) $targetList->id;
        $movedAcrossLists = $sourceListId !== $targetListId;

        DB::transaction(function () use ($card, $targetList, $targetPosition, $sourceListId, $targetListId, $movedAcrossLists, $newStatus) {
            // Re-index target list cards excluding the moving card
            $targetCards = Card::query()
                ->where('list_id', $targetListId)
                ->where('id', '!=', $card->id)
                ->where('is_archived', false)
                ->orderBy('position')
                ->get()
                ->values();

            $clampedPosition = max(0, min($targetPosition, $targetCards->count()));

            $card->list_id = $targetListId;
            $card->status = $newStatus;
            $card->position = $clampedPosition;

            if ($newStatus === 'done' || $targetList->is_done_list) {
                $card->status = 'done';
                $card->completed_at = $card->completed_at ?? now();
                $card->is_overdue = false;
            } elseif ($card->status !== 'done') {
                $card->completed_at = null;
            }

            $card->save();

            // Splice moved card into ordered target list and persist consecutive positions
            $targetCards->splice($clampedPosition, 0, [$card]);
            foreach ($targetCards as $index => $item) {
                if ((int) $item->position !== $index) {
                    $item->forceFill(['position' => $index])->save();
                }
            }

            // Re-index source list if moved across lists
            if ($movedAcrossLists) {
                $sourceCards = Card::query()
                    ->where('list_id', $sourceListId)
                    ->where('is_archived', false)
                    ->orderBy('position')
                    ->get()
                    ->values();

                foreach ($sourceCards as $index => $item) {
                    if ((int) $item->position !== $index) {
                        $item->forceFill(['position' => $index])->save();
                    }
                }
            }
        });

        $card->refresh();

        if ($movedAcrossLists) {
            $this->activityService->log(
                $card->board->workspace_id,
                $actor,
                'card.moved',
                "{$actor->name} moved \"{$card->title}\" to {$targetList->name}",
                $card->board_id,
                $card->id,
                ['from_list_id' => $sourceListId, 'to_list_id' => $targetListId, 'to_list_name' => $targetList->name],
            );

            $this->automationService->handleTrigger(
                Automation::TRIGGER_CARD_MOVED_TO_LIST,
                $card,
                ['list_name' => $targetList->name, 'actor' => $actor],
            );
        }

        broadcast(new BoardUpdated($card->board_id, 'card.moved', [
            'card_id' => $card->id,
            'list_id' => $card->list_id,
            'position' => $card->position,
        ]))->toOthers();

        return $card;
    }

    protected function inferStatusFromList(BoardList $list): string
    {
        if ($list->is_done_list) {
            return 'done';
        }

        $slug = strtolower(trim($list->slug ?: $list->name));

        return match (true) {
            str_contains($slug, 'backlog') => 'backlog',
            str_contains($slug, 'progress') || str_contains($slug, 'doing') => 'in_progress',
            str_contains($slug, 'review') => 'in_review',
            str_contains($slug, 'done') || str_contains($slug, 'complete') => 'done',
            default => 'todo',
        };
    }
}
