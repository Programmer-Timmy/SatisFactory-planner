<?php

namespace App\Models;

use App\Models\Concerns\HasRowUid;
use Illuminate\Database\Eloquent\Model;

class LineExtraPower extends Model
{
    use HasRowUid;

    protected $table = 'line_extra_power';

    public $timestamps = false;

    protected $guarded = [];
}
