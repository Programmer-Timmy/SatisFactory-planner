<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Concerns\HasUuids;

trait HasRowUid
{
    use HasUuids;

    public function uniqueIds(): array
    {
        return ['uid'];
    }
}
