<?php

namespace App\Policies;

use App\Models\Automation;
use App\Models\User;

class AutomationPolicy
{
    public function update(User $user, Automation $automation): bool
    {
        return $automation->workspace->userIsAdmin($user);
    }

    public function delete(User $user, Automation $automation): bool
    {
        return $automation->workspace->userIsAdmin($user);
    }
}
