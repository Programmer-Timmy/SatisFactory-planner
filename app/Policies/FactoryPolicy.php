<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\Role;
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

    public function changeRole(User $user, Factory $factory, User $member): bool
    {
        return $this->invite($user, $factory) && ! $member->is($user) && $factory->roleOf($member) !== Role::Owner;
    }

    public function removeMember(User $user, Factory $factory, User $member): bool
    {
        return ($member->is($user) || $this->invite($user, $factory)) && $factory->roleOf($member) !== Role::Owner;
    }
}
