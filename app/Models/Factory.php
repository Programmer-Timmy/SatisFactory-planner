<?php

namespace App\Models;

use App\Enums\Permission;
use App\Enums\Role;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Factory extends Model
{
    protected $guarded = [];

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'factory_members')
            ->using(FactoryMember::class)
            ->withPivot('role', 'invited_by', 'accepted_at', 'hidden_at', 'last_visited_at', 'layout');
    }

    public function lines(): HasMany
    {
        return $this->hasMany(ProductionLine::class)->orderByDesc('updated_at')->orderBy('position');
    }

    public function powerPlants(): HasMany
    {
        return $this->hasMany(PowerPlant::class);
    }

    public function roleOf(User $user): ?Role
    {
        $member = $this->members()->where('users.id', $user->id)->whereNotNull('accepted_at')->first();

        return $member ? Role::from($member->pivot->role) : null;
    }

    public function allows(User $user, Permission $permission): bool
    {
        return $this->roleOf($user)?->can($permission) ?? false;
    }
}
