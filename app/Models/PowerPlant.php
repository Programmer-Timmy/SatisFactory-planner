<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PowerPlant extends Model
{
    protected $table = 'power_plants';

    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['fueled' => 'boolean'];
    }
}
