<?php

namespace App\Models;

use App\Models\Concerns\HasRowUid;
use Illuminate\Database\Eloquent\Model;

class LineExtractor extends Model
{
    use HasRowUid;

    public $timestamps = false;

    protected $guarded = [];
}
