<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;

class LoginAttempt extends Model
{
    use Prunable;

    public const UPDATED_AT = null;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['successful' => 'boolean'];
    }

    public function prunable()
    {
        return static::where('created_at', '<', now()->subDays(90));
    }
}
