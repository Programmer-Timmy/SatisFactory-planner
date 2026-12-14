<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Factory;
use App\Models\ProductionStep;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LegacyImportTest extends TestCase
{
    use RefreshDatabase;

    private function dump(): string
    {
        $path = tempnam(sys_get_temp_dir(), 'legacy');
        file_put_contents($path, <<<'SQL'
INSERT INTO `users` (`id`, `google_id`, `username`, `email`, `google_email`, `updates`, `password_hash`, `admin`, `verified`, `first_production`, `first_save_game`) VALUES
(1, NULL, 'Ada', 'ada@example.test', NULL, 1, '$2y$10$vDgbPgbZ0EP7NK7ct6xteO5JUh5y7LZFKz9LP0GpYhcV79PwuwN22', 1, '1', 0, 0),
(2, NULL, 'O\'Neil (Bob)', 'bob@example.test', NULL, 0, 'x', 0, 'token', 0, 0);
INSERT INTO `items` (`id`, `name`, `class_name`, `form`) VALUES (1, 'Plastic', 'Desc_Plastic_C', 'RF_SOLID'), (2, 'Gone', 'Desc_Gone_C', 'RF_SOLID');
INSERT INTO `recipes` (`id`, `name`, `export_amount_per_min`, `export_amount_per_min2`, `class_name`, `buildings_id`, `item_id`, `item_id2`) VALUES (1, 'Plastic', 20, NULL, 'Recipe_Plastic_C', 1, 1, NULL);
INSERT INTO `buildings` (`id`, `name`, `class_name`, `power_used`, `power_generation`) VALUES (1, 'Refinery', 'Build_OilRefinery_C', 30, 0);
INSERT INTO `game_saves` (`id`, `title`, `image`, `created_at`, `owner_id`, `total_power_production`) VALUES (1, 'Main', NULL, '2024-01-02 03:04:05', 1, 0);
INSERT INTO `users_has_game_saves` (`id`, `users_id`, `game_saves_id`, `accepted`, `last_visited`, `card_view`, `hidden`, `role_id`) VALUES (1, 2, 1, 1, 0, 0, 0, 4);
INSERT INTO `production_lines` (`id`, `title`, `active`, `created_at`, `updated_at`, `power_consumbtion`, `game_saves_id`) VALUES (1, 'Plastic', 1, '2024-01-02 03:04:05', '2024-02-03 04:05:06', 0, 1);
INSERT INTO `production_settings` (`id`, `clock_speed`, `use_somersloop`) VALUES (7, 150.0, 1);
INSERT INTO `production` (`id`, `production_lines_id`, `recipe_id`, `export_ammount_per_min`, `quantity`, `local_usage`, `export_ammount_per_min2`, `local_usage2`, `recipe_id2`, `production_settings_id`) VALUES (1, 1, 1, 40, 40, 0, NULL, NULL, NULL, 7);
INSERT INTO `checklist` (`id`, `production_lines_id`, `production_id`, `been_build`, `been_tested`) VALUES (1, 1, 1, 1, 0);
INSERT INTO `output` (`id`, `ammount`, `production_lines_id`, `items_id`) VALUES (1, 25, 1, 1), (2, 15, 1, 1), (3, 5, 1, 2);
SQL);

        return $path;
    }

    public function test_it_imports_users_factories_and_lines_once(): void
    {
        $this->artisan('game-data:import');
        $path = $this->dump();

        $this->artisan('legacy:import', ['dump' => $path])->assertSuccessful();
        $this->artisan('legacy:import', ['dump' => $path])->assertSuccessful();

        $ada = User::where('email', 'ada@example.test')->sole();
        $bob = User::where('email', 'bob@example.test')->sole();
        $factory = Factory::sole();
        $line = $factory->lines()->sole();
        $step = ProductionStep::sole();

        $this->assertTrue($ada->is_admin);
        $this->assertNotNull($ada->email_verified_at);
        $this->assertNull($bob->email_verified_at);
        $this->assertSame("O'Neil (Bob)", $bob->name);
        $this->assertSame('$2y$10$vDgbPgbZ0EP7NK7ct6xteO5JUh5y7LZFKz9LP0GpYhcV79PwuwN22', $ada->password);
        $this->assertSame(Role::Owner, $factory->roleOf($ada));
        $this->assertSame(Role::FactoryWorker, $factory->roleOf($bob));
        $this->assertSame('2024-02-03 04:05:06', $line->updated_at->toDateTimeString());
        $this->assertEquals(40, $step->rate);
        $this->assertEquals(150, $step->clock_speed);
        $this->assertTrue($step->use_somersloop);
        $this->assertTrue($step->is_built);
        $this->assertFalse($step->is_tested);
        $this->assertEquals(40, $line->goals()->sole()->rate);
    }

    public function test_a_dry_run_changes_nothing(): void
    {
        $this->artisan('game-data:import');

        $this->artisan('legacy:import', ['dump' => $this->dump(), '--dry-run' => true])->assertSuccessful();

        $this->assertSame(0, User::count());
    }

    public function test_old_urls_redirect_to_the_imported_factory_and_line(): void
    {
        $this->artisan('game-data:import');
        $this->artisan('legacy:import', ['dump' => $this->dump()])->assertSuccessful();
        $factory = Factory::sole();
        $line = $factory->lines()->sole();

        $this->get('/game_saves')->assertRedirect('/factories')->assertStatus(301);
        $this->get('/game_save/1')->assertRedirect("/factories/{$factory->id}")->assertStatus(301);
        $this->get('/game_save/1/dedicated_server')->assertRedirect("/factories/{$factory->id}");
        $this->get('/game_save/1/production_line/1')->assertRedirect("/factories/{$factory->id}/lines/{$line->id}");
        $this->get('/game_save?id=1')->assertRedirect('/game_save/1')->assertStatus(301);
        $this->get('/game_save')->assertRedirect('/factories');
        $this->get('/game_save/2')->assertRedirect('/factories');

        $other = Factory::create(['legacy_id' => 9, 'name' => 'Other']);
        $other->lines()->create(['legacy_id' => 9, 'name' => 'Not in Main']);
        $this->get('/game_save/1/production_line/9')->assertRedirect('/factories');
    }

    public function test_a_renamed_factory_is_not_imported_again(): void
    {
        $this->artisan('game-data:import');
        $path = $this->dump();
        $this->artisan('legacy:import', ['dump' => $path])->assertSuccessful();
        Factory::sole()->update(['name' => 'Main base']);

        $this->artisan('legacy:import', ['dump' => $path])->assertSuccessful();

        $this->assertSame('Main base', Factory::sole()->name);
    }
}
