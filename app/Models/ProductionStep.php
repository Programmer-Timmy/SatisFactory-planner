<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductionStep extends Model
{
    protected $table = 'production_steps';

    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['use_somersloop' => 'boolean', 'is_built' => 'boolean', 'is_tested' => 'boolean'];
    }
}
