<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;

trait InLastDays
{
    public function scopeInLastDays(Builder $query, int $days): void
    {
        $query->where('created_at', '>=', now()->subDays($days - 1)->startOfDay());
    }
}
