<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class ProductionLine extends Model
{
    protected $guarded = [];

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function nextVersion(): Carbon
    {
        return max(now(), $this->updated_at?->copy()->addMicrosecond());
    }

    public function scopeWithDetails(Builder $query): void
    {
        $query->with(['goals', 'steps', 'extraPower', 'extractors', 'imports']);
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
