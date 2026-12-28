<?php

namespace App\Models;

use App\Models\Concerns\HasRowUid;
use Illuminate\Database\Eloquent\Model;

class ProductionStep extends Model
{
    use HasRowUid;

    protected $table = 'production_steps';

    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['is_built' => 'boolean', 'is_tested' => 'boolean'];
    }
}
