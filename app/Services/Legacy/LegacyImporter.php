<?php

namespace App\Services\Legacy;

use App\Enums\Role;
use App\Models\Building;
use App\Models\Factory;
use App\Models\Item;
use App\Models\ProductionLine;
use App\Models\Recipe;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class LegacyImporter
{
    public function __construct(private DumpReader $reader) {}

    /** @return array<string, int|array> */
    public function import(string $path, bool $dryRun = false): array
    {
        $dump = $this->reader->read($path);
        if (empty($dump['users']) || empty($dump['game_saves'])) {
            throw new \RuntimeException('The dump has no users or game saves.');
        }
        $count = ['users' => 0, 'factories' => 0, 'lines' => 0, 'steps' => 0, 'imports' => 0, 'links' => 0, 'skipped' => []];

        DB::beginTransaction();
        try {
            $users = $this->users($dump['users'] ?? [], $count);
            $this->factories($dump, $users, $count);
            foreach ($dump['helpful_links'] ?? [] as $link) {
                $count['links'] += DB::table('helpful_links')->insertOrIgnore([
                    'name' => $link['name'],
                    'description' => trim($link['description']),
                    'url' => $link['url'],
                    'approved' => (bool) $link['approved'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
            $dryRun ? DB::rollBack() : DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        $count['skipped'] = array_values(array_unique($count['skipped']));

        return $count;
    }

    private function users(array $rows, array &$count): array
    {
        $ids = [];
        $seen = [];
        foreach ($rows as $row) {
            $row['email'] = Str::lower($row['email']);
            if (isset($seen[$row['email']])) {
                $count['skipped'][] = "user {$row['username']} was merged into {$seen[$row['email']]}, their emails only differ in case";
            }
            $seen[$row['email']] ??= $row['username'];
            $existing = DB::table('users')->where('email', $row['email'])->value('id');
            if (! $existing) {
                $username = $row['username'];
                for ($i = 2; DB::table('users')->where('username', $username)->exists(); $i++) {
                    $username = $row['username'].$i;
                }
                if ($username !== $row['username']) {
                    $count['skipped'][] = "username {$row['username']} was taken and is now {$username}";
                }
                $googleId = $row['google_id'] && ! DB::table('users')->where('google_id', $row['google_id'])->exists() ? $row['google_id'] : null;
                $existing = DB::table('users')->insertGetId([
                    'username' => $username,
                    'email' => $row['email'],
                    'password' => $row['password_hash'] ?: null,
                    'google_id' => $googleId,
                    'is_admin' => (bool) $row['admin'],
                    'wants_updates' => (bool) $row['updates'],
                    'email_verified_at' => $row['verified'] === '1' ? now() : null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $count['users']++;
            }
            $ids[$row['id']] = $existing;
        }

        return $ids;
    }

    private function factories(array $dump, array $users, array &$count): void
    {
        $by = fn (string $table) => collect($dump[$table] ?? []);
        $item = Item::pluck('id', 'class_name');
        $recipe = Recipe::pluck('id', 'class_name');
        $building = Building::pluck('id', 'class_name');
        $names = [
            'item' => $by('items')->pluck('class_name', 'id'),
            'recipe' => $by('recipes')->pluck('class_name', 'id'),
            'building' => $by('buildings')->pluck('class_name', 'id'),
        ];
        $find = function (string $kind, $oldId, $ids) use ($names, &$count) {
            $class = $names[$kind][$oldId] ?? null;
            if (! isset($ids[$class])) {
                $count['skipped'][] = $class ?? "{$kind} #{$oldId}";

                return null;
            }

            return $ids[$class];
        };
        $settings = $by('production_settings')->keyBy('id');
        $checklist = $by('checklist')->keyBy('production_id');
        $lineIds = [];
        $roles = $by('roles')->mapWithKeys(fn ($role) => [$role['id'] => Role::tryFrom(str_replace(' ', '_', strtolower($role['name'])))]);
        $roleOf = function ($id) use ($roles) {
            $role = $roles[$id] ?? [2 => Role::Engineer, 3 => Role::Supervisor][$id] ?? Role::FactoryWorker;

            return $role === Role::Owner ? Role::Engineer : $role;
        };
        $settingsOf = fn ($member) => [
            'hidden_at' => ($member['hidden'] ?? false) ? now() : null,
            'layout' => ($member['card_view'] ?? true) ? 'cards' : 'table',
        ];

        foreach ($by('game_saves') as $save) {
            $owner = $users[$save['owner_id']] ?? null;
            if (! $owner) {
                $count['skipped'][] = "factory {$save['title']}";

                continue;
            }
            if ($taken = Factory::find($save['id'])) {
                if ($taken->name !== $save['title'] || ! $taken->members()->wherePivot('role', Role::Owner->value)->whereKey($owner)->exists()) {
                    throw new \RuntimeException("Factory id {$save['id']} is already used by {$taken->name}. Import into a database without those ids.");
                }
                $count['skipped'][] = "factory {$save['title']}";

                continue;
            }

            $factory = Factory::create(['id' => $save['id'], 'name' => $save['title'], 'created_at' => $save['created_at'], 'updated_at' => $save['created_at']]);
            $count['factories']++;
            $members = $by('users_has_game_saves')->where('game_saves_id', $save['id']);
            $factory->members()->attach($owner, ['role' => Role::Owner->value, 'accepted_at' => $save['created_at']] + $settingsOf($members->firstWhere('users_id', $save['owner_id']) ?? []));
            $attached = [$owner => true];
            foreach ($members as $member) {
                $user = $users[$member['users_id']] ?? null;
                if (! $user || isset($attached[$user])) {
                    continue;
                }
                $attached[$user] = true;
                $factory->members()->attach($user, [
                    'role' => $roleOf($member['role_id'])->value,
                    'accepted_at' => $member['accepted'] ? $save['created_at'] : null,
                ] + $settingsOf($member));
            }
            foreach ($by('power_production')->where('game_saves_id', $save['id']) as $plant) {
                if ($id = $find('building', $plant['building_id'], $building)) {
                    $factory->powerPlants()->create(['building_id' => $id, 'count' => $plant['amount'], 'clock_speed' => $plant['clock_speed']]);
                }
            }

            foreach ($by('production_lines')->where('game_saves_id', $save['id'])->sortBy('id')->values() as $position => $old) {
                if (ProductionLine::whereKey($old['id'])->exists()) {
                    throw new \RuntimeException("Line id {$old['id']} is already used. Import into a database without those ids.");
                }
                $line = $factory->lines()->create([
                    'id' => $old['id'],
                    'name' => $old['title'],
                    'is_active' => (bool) $old['active'],
                    'position' => $position,
                    'created_at' => $old['created_at'],
                    'updated_at' => $old['updated_at'],
                ]);
                $lineIds[$old['id']] = $line->id;
                $count['lines']++;

                $goals = $by('output')->where('production_lines_id', $old['id'])->groupBy('items_id')->map(fn ($rows) => $rows->sum('ammount'))->filter(fn ($rate) => $rate > 0);
                foreach ($goals as $oldItem => $rate) {
                    if ($id = $find('item', $oldItem, $item)) {
                        $line->goals()->create(['item_id' => $id, 'rate' => $rate, 'position' => $line->goals()->count()]);
                    }
                }
                foreach ($by('production')->where('production_lines_id', $old['id'])->sortBy('id')->values() as $index => $step) {
                    $setting = $settings[$step['production_settings_id']] ?? null;
                    $done = $checklist[$step['id']] ?? null;
                    if ($id = $find('recipe', $step['recipe_id'], $recipe)) {
                        $line->steps()->create([
                            'recipe_id' => $id,
                            'rate' => $step['quantity'],
                            'clock_speed' => $setting['clock_speed'] ?? 100,
                            'use_somersloop' => (bool) ($setting['use_somersloop'] ?? false),
                            'is_built' => (bool) ($done['been_build'] ?? false),
                            'is_tested' => (bool) ($done['been_tested'] ?? false),
                            'position' => $index,
                        ]);
                        $count['steps']++;
                    }
                }
                foreach ($by('power')->where('production_lines_id', $old['id'])->where('user', 1) as $power) {
                    if ($id = $find('building', $power['buildings_id'], $building)) {
                        $line->extraPower()->create(['building_id' => $id, 'count' => $power['building_ammount'], 'clock_speed' => $power['clock_speed']]);
                    }
                }
            }
        }

        foreach ($by('production_line_import_sources') as $import) {
            $importing = $lineIds[$import['importing_production_lines_id']] ?? null;
            $exporting = $lineIds[$import['exporting_production_lines_id']] ?? null;
            $id = $find('item', $import['items_id'], $item);
            if ($importing && $exporting && $id && $import['assigned_amount'] > 0) {
                DB::table('line_imports')->insertOrIgnore(['importing_line_id' => $importing, 'exporting_line_id' => $exporting, 'item_id' => $id, 'rate' => $import['assigned_amount']]);
                $count['imports']++;
            }
        }
    }
}
