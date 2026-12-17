<?php

namespace App\Services\GameData;

use App\Models\Building;
use App\Models\Item;
use App\Models\Recipe;
use Illuminate\Support\Facades\Cache;

class GameData
{
    public const VERSION_KEY = 'game-data:version';

    public function version(): string
    {
        return Cache::get(self::VERSION_KEY, '0');
    }

    public function all(): array
    {
        return Cache::rememberForever('game-data:recipes-with-class:v'.$this->version(), fn () => [
            'version' => $this->version(),
            'items' => Item::orderBy('name')->get(['id', 'class_name', 'name', 'form', 'description', 'stack_size', 'sink_points', 'energy'])->toArray(),
            'buildings' => Building::orderBy('name')->get(['id', 'class_name', 'name', 'power_used', 'power_generation', 'extraction_rate', 'extracts', 'somersloop_slots', 'can_overclock'])->toArray(),
            'recipes' => Recipe::with(['ingredients', 'products'])->orderBy('name')->get()->map(fn (Recipe $recipe) => [
                'id' => $recipe->id,
                'class_name' => $recipe->class_name,
                'name' => $recipe->name,
                'is_alternate' => $recipe->is_alternate,
                'building_id' => $recipe->building_id,
                'power_used' => $recipe->power_used === null ? null : (float) $recipe->power_used,
                'ingredients' => $recipe->ingredients->map(fn ($item) => ['item_id' => $item->id, 'rate' => (float) $item->pivot->amount_per_min])->all(),
                'products' => $recipe->products->map(fn ($item) => ['item_id' => $item->id, 'rate' => (float) $item->pivot->amount_per_min])->all(),
            ])->all(),
        ]);
    }
}
