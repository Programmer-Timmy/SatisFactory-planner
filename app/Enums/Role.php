<?php

namespace App\Enums;

enum Role: string
{
    case Owner = 'owner';
    case Engineer = 'engineer';
    case Supervisor = 'supervisor';
    case FactoryWorker = 'factory_worker';

    public function can(Permission $permission): bool
    {
        return match ($this) {
            self::Owner => true,
            self::Engineer => $permission !== Permission::Delete,
            self::Supervisor => in_array($permission, [Permission::Read, Permission::Edit], true),
            self::FactoryWorker => $permission === Permission::Read,
        };
    }
}
