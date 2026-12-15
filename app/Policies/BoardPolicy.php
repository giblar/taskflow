<?php

namespace App\Policies;

use App\Models\Board;
use App\Models\User;

class BoardPolicy
{
    public function view(User $user, Board $board): bool
    {
        return $board->workspace->hasMember($user);
    }

    public function update(User $user, Board $board): bool
    {
        return $board->workspace->userCanEdit($user);
    }

    public function delete(User $user, Board $board): bool
    {
        return $board->workspace->userIsAdmin($user)
            || (int) $board->created_by === (int) $user->id;
    }

    public function manageLists(User $user, Board $board): bool
    {
        return $board->workspace->userCanEdit($user);
    }

    public function createCard(User $user, Board $board): bool
    {
        return $board->workspace->userCanEdit($user);
    }
}
