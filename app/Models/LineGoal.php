<?php

namespace App\Models;

use App\Models\Concerns\HasRowUid;
use Illuminate\Database\Eloquent\Model;

class LineGoal extends Model
{
    use HasRowUid;

    protected $table = 'line_goals';

    public $timestamps = false;

    protected $guarded = [];
}
