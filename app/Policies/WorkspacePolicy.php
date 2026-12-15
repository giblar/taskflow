<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Workspace;

class WorkspacePolicy
{
    public function view(User $user, Workspace $workspace): bool
    {
        return $workspace->hasMember($user);
    }

    public function update(User $user, Workspace $workspace): bool
    {
        return $workspace->userIsAdmin($user);
    }

    public function delete(User $user, Workspace $workspace): bool
    {
        return $workspace->getUserRole($user) === Workspace::ROLE_OWNER;
    }

    public function manageMembers(User $user, Workspace $workspace): bool
    {
        return $workspace->userIsAdmin($user);
    }

    public function createBoard(User $user, Workspace $workspace): bool
    {
        return $workspace->userCanEdit($user);
    }

    public function manageAutomations(User $user, Workspace $workspace): bool
    {
        return $workspace->userIsAdmin($user);
    }
}
