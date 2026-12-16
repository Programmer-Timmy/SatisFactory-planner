<?php

namespace App\Models;

use App\Models\Concerns\InLastDays;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;

class LoginAttempt extends Model
{
    use InLastDays;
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
