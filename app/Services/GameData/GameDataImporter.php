<?php

namespace App\Services\GameData;

use App\Models\Building;
use App\Models\Item;
use App\Models\Recipe;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class GameDataImporter
{
    public function import(array $data): void
    {
        DB::transaction(function () use ($data) {
            Item::upsert($data['items'], ['class_name'], ['name', 'form', 'description', 'stack_size', 'sink_points', 'energy']);
            $buildings = array_map(fn (array $building) => [...$building, 'extracts' => json_encode($building['extracts'])], $data['buildings']);
            Building::upsert($buildings, ['class_name'], ['name', 'power_used', 'power_generation', 'extraction_rate', 'extracts', 'somersloop_slots', 'can_overclock']);

            $itemIds = Item::pluck('id', 'class_name');
            $buildingIds = Building::pluck('id', 'class_name');

            $recipeRows = collect($data['recipes'])->map(fn ($recipe) => [
                'class_name' => $recipe['class_name'],
                'name' => $recipe['name'],
                'is_alternate' => $recipe['is_alternate'],
                'building_id' => $buildingIds[$recipe['building']],
                'power_used' => $recipe['power_used'],
            ])->unique(fn ($row) => $row['class_name'].'|'.$row['building_id'])->values();

            Recipe::upsert($recipeRows->all(), ['class_name', 'building_id'], ['name', 'is_alternate', 'power_used']);

            $recipeIds = Recipe::get(['id', 'class_name', 'building_id'])
                ->mapWithKeys(fn ($recipe) => [$recipe->class_name.'|'.$recipe->building_id => $recipe->id]);

            $keepRecipes = $recipeRows->map(fn ($row) => $recipeIds[$row['class_name'].'|'.$row['building_id']]);
            $this->refuseWhenInUse($data, $keepRecipes->all());

            Recipe::whereNotIn('id', $keepRecipes)->delete();
            DB::table('recipe_ingredients')->delete();
            DB::table('recipe_products')->delete();

            foreach ($data['recipes'] as $recipe) {
                $id = $recipeIds[$recipe['class_name'].'|'.$buildingIds[$recipe['building']]];

                foreach ($recipe['ingredients'] as $row) {
                    DB::table('recipe_ingredients')->updateOrInsert(
                        ['recipe_id' => $id, 'item_id' => $itemIds[$row['item']]],
                        ['amount_per_min' => $row['amount_per_min']],
                    );
                }
                foreach ($recipe['products'] as $position => $row) {
                    DB::table('recipe_products')->updateOrInsert(
                        ['recipe_id' => $id, 'item_id' => $itemIds[$row['item']]],
                        ['amount_per_min' => $row['amount_per_min'], 'position' => $position],
                    );
                }
            }

            Item::whereNotIn('class_name', array_column($data['items'], 'class_name'))->delete();
            Building::whereNotIn('class_name', array_column($data['buildings'], 'class_name'))->delete();
        });

        Cache::forever(GameData::VERSION_KEY, (string) microtime(true));
    }

    private function refuseWhenInUse(array $data, array $keepRecipes): void
    {
        $column = fn (string $table, string $name) => DB::table($table)->select($name);
        $inUse = [
            'recipes' => Recipe::whereNotIn('id', $keepRecipes)->whereIn('id', $column('production_steps', 'recipe_id'))->pluck('class_name'),
            'items' => Item::whereNotIn('class_name', array_column($data['items'], 'class_name'))
                ->where(fn ($query) => $query->whereIn('id', $column('line_goals', 'item_id'))
                    ->orWhereIn('id', $column('line_imports', 'item_id'))
                    ->orWhereIn('id', $column('line_extractors', 'item_id')))
                ->pluck('class_name'),
            'buildings' => Building::whereNotIn('class_name', array_column($data['buildings'], 'class_name'))
                ->where(fn ($query) => $query->whereIn('id', $column('power_plants', 'building_id'))
                    ->orWhereIn('id', $column('line_extra_power', 'building_id'))
                    ->orWhereIn('id', $column('line_extractors', 'building_id')))
                ->pluck('class_name'),
        ];

        $lines = collect($inUse)->filter->isNotEmpty()->map(fn ($names, $kind) => "{$kind}: ".$names->implode(', '));
        if ($lines->isNotEmpty()) {
            throw new RuntimeException("The new game data no longer has these, but production lines still use them. Nothing was imported.\n".$lines->implode("\n"));
        }
    }
}
