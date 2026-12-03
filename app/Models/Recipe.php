<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Recipe extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['is_alternate' => 'boolean'];
    }

    public function ingredients(): BelongsToMany
    {
        return $this->belongsToMany(Item::class, 'recipe_ingredients')->withPivot('amount_per_min');
    }

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Item::class, 'recipe_products')->withPivot('amount_per_min', 'position')->orderByPivot('position');
    }
}
