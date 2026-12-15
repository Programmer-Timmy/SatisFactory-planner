<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class FactoryMember extends Pivot
{
    protected $table = 'factory_members';

    public $incrementing = false;

    protected function casts(): array
    {
        return ['accepted_at' => 'datetime', 'hidden_at' => 'datetime', 'last_visited_at' => 'datetime'];
    }
}
