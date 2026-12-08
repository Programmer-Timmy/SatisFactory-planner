<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProductionLine extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function factory(): BelongsTo
    {
        return $this->belongsTo(Factory::class);
    }

    public function goals(): HasMany
    {
        return $this->hasMany(LineGoal::class)->orderBy('position');
    }

    public function steps(): HasMany
    {
        return $this->hasMany(ProductionStep::class)->orderBy('position');
    }

    public function imports(): HasMany
    {
        return $this->hasMany(LineImport::class, 'importing_line_id');
    }

    public function extractors(): HasMany
    {
        return $this->hasMany(LineExtractor::class);
    }

    public function extraPower(): HasMany
    {
        return $this->hasMany(LineExtraPower::class);
    }
}
