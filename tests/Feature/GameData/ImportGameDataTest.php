<?php

namespace Tests\Feature\GameData;

use App\Models\Building;
use App\Models\Recipe;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ImportGameDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_import_stores_recipes_with_per_minute_rates(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $plastic = Recipe::where('class_name', 'Recipe_Plastic_C')->with(['ingredients', 'products'])->firstOrFail();

        $this->assertEquals(30, $plastic->ingredients->first()->pivot->amount_per_min);
        $this->assertEquals([20, 10], $plastic->products->map(fn ($item) => (float) $item->pivot->amount_per_min)->all());
    }

    public function test_import_stores_power_consumers_that_have_their_own_native_class(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $classes = ['Build_CeilingLight_C', 'Build_Elevator_C', 'Build_PipeHyperStart_C', 'Build_ResourceSink_C', 'Build_TrainStation_C'];

        $this->assertSame($classes, Building::whereIn('class_name', $classes)->orderBy('class_name')->pluck('class_name')->all());
    }

    public function test_import_stores_extraction_rate_per_minute_at_a_normal_node(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->assertEquals(
            ['Build_MinerMk1_C' => 60, 'Build_MinerMk2_C' => 120, 'Build_MinerMk3_C' => 240, 'Build_OilPump_C' => 120, 'Build_WaterPump_C' => 120],
            Building::where('extraction_rate', '>', 0)->pluck('extraction_rate', 'class_name')->all(),
        );
    }

    public function test_import_can_run_twice_without_duplicates(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();
        $count = Recipe::count();
        $this->artisan('game-data:import')->assertSuccessful();

        $this->assertSame($count, Recipe::count());
    }

    public function test_endpoint_returns_cached_game_data_with_etag(): void
    {
        $this->artisan('game-data:import');

        $response = $this->getJson('/game-data')->assertOk()->assertJsonStructure(['version', 'items', 'buildings', 'recipes']);

        $this->assertIsBool($response->json('recipes.0.is_alternate'));
        $this->assertStringStartsWith('Recipe_', $response->json('recipes.0.class_name'));
        $this->assertNotNull($response->headers->get('ETag'));
        $this->assertStringContainsString('max-age=3600', $response->headers->get('Cache-Control'));
    }
}
