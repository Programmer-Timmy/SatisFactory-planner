<?php

namespace Tests\Feature;

use App\Models\Factory;
use App\Models\Recipe;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RowKeyMigrationTest extends TestCase
{
    use DatabaseMigrations;

    public function test_existing_rows_get_a_key(): void
    {
        $this->artisan('game-data:import');
        $line = Factory::create(['name' => 'Factory'])->lines()->create(['name' => 'Line']);
        $migration = require database_path('migrations/2026_12_28_000001_add_uid_to_line_rows.php');
        $migration->down();
        $row = ['production_line_id' => $line->id, 'recipe_id' => Recipe::firstOrFail()->id, 'rate' => 1];
        DB::table('production_steps')->insert([$row, $row]);

        $migration->up();

        $this->assertCount(2, DB::table('production_steps')->pluck('uid')->filter()->unique());
    }
}
