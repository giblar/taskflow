<?php

namespace App\Services;

use App\Models\Card;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DependencyService
{
    /**
     * Add a dependency: $card depends on $prerequisite ($prerequisite must finish before $card).
     * Prevents self-dependency, cross-board dependency, and circular dependency chains.
     */
    public function addDependency(Card $card, Card $prerequisite): void
    {
        if ((int) $card->id === (int) $prerequisite->id) {
            throw ValidationException::withMessages([
                'depends_on_card_id' => 'A task cannot depend on itself.',
            ]);
        }

        if ((int) $card->board_id !== (int) $prerequisite->board_id) {
            throw ValidationException::withMessages([
                'depends_on_card_id' => 'Dependencies must belong to the same board.',
            ]);
        }

        if ($this->wouldCreateCycle($card->id, $prerequisite->id)) {
            throw ValidationException::withMessages([
                'depends_on_card_id' => 'Circular dependency detected. This link would create a cycle.',
            ]);
        }

        $card->dependencies()->syncWithoutDetaching([$prerequisite->id]);
    }

    public function removeDependency(Card $card, Card $prerequisite): void
    {
        $card->dependencies()->detach($prerequisite->id);
    }

    /**
     * Checks if adding edge ($cardId -> $prerequisiteId) creates a cycle.
     * A cycle exists if $cardId is reachable from $prerequisiteId via existing dependencies.
     */
    public function wouldCreateCycle(int $cardId, int $prerequisiteId): bool
    {
        $edges = DB::table('card_dependencies')
            ->select('card_id', 'depends_on_card_id')
            ->get()
            ->groupBy('card_id');

        $visited = [];
        $queue = [$prerequisiteId];

        while (! empty($queue)) {
            $current = array_shift($queue);

            if ((int) $current === (int) $cardId) {
                return true;
            }

            if (isset($visited[$current])) {
                continue;
            }

            $visited[$current] = true;

            foreach ($edges->get($current, collect()) as $edge) {
                if (! isset($visited[$edge->depends_on_card_id])) {
                    $queue[] = (int) $edge->depends_on_card_id;
                }
            }
        }

        return false;
    }

    /**
     * Guard before marking a card as done.
     */
    public function ensureCanComplete(Card $card): void
    {
        $blocking = $card->dependencies()
            ->where('status', '!=', 'done')
            ->pluck('title');

        if ($blocking->isNotEmpty()) {
            throw ValidationException::withMessages([
                'status' => 'Cannot mark complete while blocking tasks are unfinished: '.$blocking->implode(', '),
            ]);
        }
    }
}
