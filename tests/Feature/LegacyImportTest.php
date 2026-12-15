<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Factory;
use App\Models\HelpfulLink;
use App\Models\ProductionStep;
use App\Models\User;
use App\Services\Legacy\DumpReader;
use App\Services\Legacy\LegacyImporter;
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
INSERT INTO `helpful_links` (`id`, `name`, `description`, `url`, `approved`) VALUES (1, 'Wiki', 'The wiki', 'https://wiki.example', 1);
INSERT INTO `output` (`id`, `ammount`, `production_lines_id`, `items_id`) VALUES (1, 25, 1, 1), (2, 15, 1, 1), (3, 5, 1, 2);
SQL);

        return $path;
    }

    public function test_it_reads_inserts_without_a_column_list(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'legacy');
        file_put_contents($path, <<<'SQL'
CREATE TABLE `roles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;
INSERT INTO `roles` VALUES (1,'Owner'),(2,'Factory Worker');
SQL);

        $this->assertSame([['id' => 1, 'name' => 'Owner'], ['id' => 2, 'name' => 'Factory Worker']], (new DumpReader)->read($path)['roles']);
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
        $this->assertSame("O'Neil (Bob)", $bob->username);
        $this->assertSame('$2y$10$vDgbPgbZ0EP7NK7ct6xteO5JUh5y7LZFKz9LP0GpYhcV79PwuwN22', $ada->password);
        $this->assertSame(Role::Owner, $factory->roleOf($ada));
        $this->assertSame(Role::FactoryWorker, $factory->roleOf($bob));
        $this->assertSame('2024-02-03 04:05:06', $line->updated_at->toDateTimeString());
        $this->assertEquals(40, $step->rate);
        $this->assertEquals(150, $step->clock_speed);
        $this->assertSame(4, $step->somersloops);
        $this->assertTrue($step->is_built);
        $this->assertFalse($step->is_tested);
        $this->assertEquals(40, $line->goals()->sole()->rate);
        $this->assertTrue(HelpfulLink::where('url', 'https://wiki.example')->sole()->approved);
    }

    public function test_it_reads_long_strings_escapes_and_hex_literals(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'legacy');
        $long = str_repeat('ab\\\'', 5000);
        file_put_contents($path, "INSERT INTO `t` (`id`, `v`) VALUES (1, '{$long}'), (2, 'a\\012\\Z'), (3, 0x0A1B);\n");

        $rows = (new DumpReader)->read($path)['t'];

        $this->assertSame(str_repeat("ab'", 5000), $rows[0]['v']);
        $this->assertSame("a\0".'12'."\x1a", $rows[1]['v']);
        $this->assertSame("\x0a\x1b", $rows[2]['v']);
    }

    public function test_a_factory_id_used_by_another_factory_stops_the_import(): void
    {
        $this->artisan('game-data:import');
        $other = User::factory()->create();
        Factory::create(['id' => 1, 'name' => 'Other'])->members()->attach($other, ['role' => Role::Owner->value, 'accepted_at' => now()]);

        $this->expectException(\RuntimeException::class);
        try {
            app(LegacyImporter::class)->import($this->dump());
        } finally {
            $this->assertSame(1, User::count());
        }
    }

    public function test_a_taken_username_gets_a_number_and_duplicate_emails_are_merged(): void
    {
        $this->artisan('game-data:import');
        User::factory()->create(['username' => 'Ada', 'email' => 'someone@example.test']);
        $path = $this->dump();
        file_put_contents($path, str_replace("'bob@example.test'", "'ADA@example.test'", file_get_contents($path)));

        $result = app(LegacyImporter::class)->import($path);

        $this->assertSame('Ada2', User::firstWhere('email', 'ada@example.test')->username);
        $this->assertSame(1, User::where('email', 'ada@example.test')->count());
        $this->assertContains('username Ada was taken and is now Ada2', $result['skipped']);
        $this->assertContains("user O'Neil (Bob) was merged into Ada, their emails only differ in case", $result['skipped']);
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
        $line = Factory::sole()->lines()->sole();

        $this->get('/game_saves')->assertRedirect('/factories')->assertStatus(301);
        $this->get('/game_save/1')->assertRedirect('/factories/1')->assertStatus(301);
        $this->get('/game_save/1/dedicated_server')->assertRedirect('/factories/1')->assertStatus(301);
        $this->get('/game_save/1/production_line/1')->assertRedirect("/factories/1/lines/{$line->id}")->assertStatus(301);
        $this->get('/game_save?id=1')->assertRedirect('/factories/1')->assertStatus(301);
        $this->get('/game_save')->assertRedirect('/factories');
        $this->get('/home')->assertRedirect('/')->assertStatus(301);
        $this->get('/account')->assertRedirect('/settings/profile')->assertStatus(301);
    }
}
