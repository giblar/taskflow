<?php

namespace App\Policies;

use App\Models\BoardList;
use App\Models\User;

class BoardListPolicy
{
    public function update(User $user, BoardList $list): bool
    {
        return $list->board->workspace->userCanEdit($user);
    }

    public function delete(User $user, BoardList $list): bool
    {
        return $list->board->workspace->userCanEdit($user);
    }
}
