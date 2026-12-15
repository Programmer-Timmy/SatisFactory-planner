<?php

namespace Database\Seeders;

use App\Actions\SaveProductionLine;
use App\Enums\Role;
use App\Models\Building;
use App\Models\Factory;
use App\Models\Item;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use RuntimeException;

class BigLittleFactorySeeder extends Seeder
{
    public function run(SaveProductionLine $save): void
    {
        $data = json_decode(file_get_contents(__DIR__.'/data/big-little-factory.json'), true);
        $email = $this->command?->ask('Email of the owner', User::query()->oldest('id')->value('email'));
        $owner = User::where('email', $email)->firstOrFail();

        if (Recipe::doesntExist()) {
            throw new RuntimeException('Run php artisan game-data:import first.');
        }
        if ($owner->factories()->where('name', $data['name'])->exists()) {
            $this->command?->warn("{$data['name']} already exists for {$owner->email}, skipped.");

            return;
        }

        $recipe = Recipe::pluck('id', 'class_name');
        $item = Item::pluck('id', 'class_name');
        $building = Building::pluck('id', 'class_name');
        $skipped = [];
        $known = function (array $rows, string $key, Collection $ids) use (&$skipped) {
            foreach ($rows as $row) {
                if (! isset($ids[$row[$key]])) {
                    $skipped[] = $row[$key];
                }
            }

            return array_values(array_filter($rows, fn ($row) => isset($ids[$row[$key]])));
        };

        $factory = Factory::create(['name' => $data['name']]);
        $factory->members()->attach($owner, ['role' => Role::Owner->value, 'accepted_at' => now()]);
        foreach ($known($data['power_plants'], 'building', $building) as $plant) {
            $factory->powerPlants()->create(['building_id' => $building[$plant['building']], 'count' => $plant['count'], 'clock_speed' => $plant['clock_speed']]);
        }

        $lines = collect($data['lines'])->mapWithKeys(fn ($line, $position) => [
            $line['old_id'] => $factory->lines()->create(['name' => $line['name'], 'is_active' => $line['is_active'], 'position' => $position]),
        ]);

        foreach ($data['lines'] as $line) {
            $save->handle($lines[$line['old_id']], [
                'name' => $line['name'],
                'is_active' => $line['is_active'],
                'goals' => array_map(fn ($goal) => ['item_id' => $item[$goal['item']], 'rate' => $goal['rate']], $known($line['goals'], 'item', $item)),
                'steps' => array_map(fn ($step) => ['recipe_id' => $recipe[$step['recipe']]] + $step, $known($line['steps'], 'recipe', $recipe)),
                'extra_power' => array_map(fn ($row) => ['building_id' => $building[$row['building']]] + $row, $known($line['extra_power'], 'building', $building)),
                'imports' => array_map(fn ($row) => [
                    'exporting_line_id' => $lines[$row['from']]->id,
                    'item_id' => $item[$row['item']],
                    'rate' => $row['rate'],
                ], $known($line['imports'], 'item', $item)),
            ]);
        }

        if ($skipped) {
            $this->command?->warn('Not in the game data, skipped: '.implode(', ', array_unique($skipped)));
        }
    }
}
