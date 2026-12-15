<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Models\Factory;
use App\Models\User;

class FactoryPolicy
{
    public function view(User $user, Factory $factory): bool
    {
        return $factory->allows($user, Permission::Read);
    }

    public function update(User $user, Factory $factory): bool
    {
        return $factory->allows($user, Permission::Edit);
    }

    public function invite(User $user, Factory $factory): bool
    {
        return $factory->allows($user, Permission::Invite);
    }

    public function delete(User $user, Factory $factory): bool
    {
        return $factory->allows($user, Permission::Delete);
    }
}
