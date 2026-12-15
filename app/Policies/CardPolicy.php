<?php

namespace App\Policies;

use App\Models\Card;
use App\Models\User;

class CardPolicy
{
    public function view(User $user, Card $card): bool
    {
        return $card->board->workspace->hasMember($user);
    }

    public function update(User $user, Card $card): bool
    {
        return $card->board->workspace->userCanEdit($user);
    }

    public function delete(User $user, Card $card): bool
    {
        return $card->board->workspace->userCanEdit($user);
    }

    public function comment(User $user, Card $card): bool
    {
        return $card->board->workspace->userCanEdit($user);
    }
}
