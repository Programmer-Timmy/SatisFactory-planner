<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductionStep extends Model
{
    protected $table = 'production_steps';

    public $timestamps = false;

    protected $guarded = [];
}
