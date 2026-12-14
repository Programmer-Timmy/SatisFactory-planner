<?php

namespace App\Services\GameData;

use App\Models\Building;
use App\Models\Item;
use App\Models\Recipe;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class GameDataImporter
{
    public function import(array $data): void
    {
        DB::transaction(function () use ($data) {
            Item::upsert($data['items'], ['class_name'], ['name', 'form']);
            Building::upsert($data['buildings'], ['class_name'], ['name', 'power_used', 'power_generation', 'extraction_rate']);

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

            Recipe::whereNotIn('id', $recipeRows->map(fn ($row) => $recipeIds[$row['class_name'].'|'.$row['building_id']]))->delete();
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
}
