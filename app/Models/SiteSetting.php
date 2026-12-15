<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['maintenance' => 'boolean'];
    }

    public static function current(): self
    {
        return static::firstOrCreate([]);
    }

    public function allows(?string $ip): bool
    {
        return $ip !== null && in_array($ip, preg_split('/[\s,]+/', (string) $this->allowed_ips, -1, PREG_SPLIT_NO_EMPTY), true);
    }
}
