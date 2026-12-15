<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Board;
use App\Models\Card;
use App\Models\User;
use App\Models\Workspace;

class ActivityService
{
    public function log(
        Workspace|int $workspace,
        ?User $user,
        string $action,
        string $description,
        Board|int|null $board = null,
        Card|int|null $card = null,
        array $metadata = [],
    ): Activity {
        return Activity::create([
            'workspace_id' => $workspace instanceof Workspace ? $workspace->id : $workspace,
            'board_id' => $board instanceof Board ? $board->id : $board,
            'card_id' => $card instanceof Card ? $card->id : $card,
            'user_id' => $user?->id,
            'action' => $action,
            'description' => $description,
            'metadata' => $metadata,
        ]);
    }
}
