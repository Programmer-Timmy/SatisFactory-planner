<?php

namespace App\Actions;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class DeleteUser
{
    public function handle(User $user): void
    {
        DB::transaction(function () use ($user) {
            foreach ($user->factories()->wherePivot('role', Role::Owner->value)->get() as $factory) {
                $successor = $factory->members()
                    ->whereNotNull('accepted_at')
                    ->where('users.id', '!=', $user->id)
                    ->get()
                    ->sortBy(fn ($member) => array_search($member->pivot->role, [Role::Supervisor->value, Role::Engineer->value, Role::FactoryWorker->value]))
                    ->first();

                $successor ? $factory->members()->updateExistingPivot($successor, ['role' => Role::Owner->value]) : $factory->delete();
            }

            $user->delete();
        });
        $user->disconnectSockets();
    }
}
