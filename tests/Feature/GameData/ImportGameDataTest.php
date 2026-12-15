<?php

namespace Tests\Feature\GameData;

use App\Models\Building;
use App\Models\Factory;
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

    public function test_import_keeps_rates_that_do_not_divide_evenly(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $computer = Recipe::where('class_name', 'Recipe_Alternate_Computer_2_C')->with('products')->firstOrFail();

        $this->assertEqualsWithDelta(10 / 3, (float) $computer->products->first()->pivot->amount_per_min, 1e-9);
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
            ['Build_MinerMk1_C' => 60, 'Build_MinerMk2_C' => 120, 'Build_MinerMk3_C' => 240, 'Build_OilPump_C' => 120, 'Build_FrackingExtractor_C' => 60, 'Build_WaterPump_C' => 120],
            Building::where('extraction_rate', '>', 0)->pluck('extraction_rate', 'class_name')->all(),
        );
    }

    public function test_import_stores_which_items_each_building_can_extract(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $extracts = fn (string $class) => collect(Building::firstWhere('class_name', $class)->extracts)->sort()->values()->all();

        $this->assertSame(['Desc_Water_C'], $extracts('Build_WaterPump_C'));
        $this->assertSame(['Desc_LiquidOil_C'], $extracts('Build_OilPump_C'));
        $this->assertSame(['Desc_LiquidOil_C', 'Desc_NitrogenGas_C', 'Desc_Water_C'], $extracts('Build_FrackingSmasher_C'));
        $this->assertSame(['Desc_LiquidOil_C', 'Desc_NitrogenGas_C', 'Desc_Water_C'], $extracts('Build_FrackingExtractor_C'));
        $this->assertContains('Desc_OreIron_C', $extracts('Build_MinerMk1_C'));
        $this->assertNotContains('Desc_Water_C', $extracts('Build_MinerMk1_C'));
        $this->assertSame([], $extracts('Build_ConstructorMk1_C'));
    }

    public function test_import_stores_the_somersloop_slots_per_building(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->assertEquals(
            ['Build_ConstructorMk1_C' => 1, 'Build_AssemblerMk1_C' => 2, 'Build_ManufacturerMk1_C' => 4, 'Build_MinerMk1_C' => 0, 'Build_SmelterMk1_C' => 1],
            Building::whereIn('class_name', ['Build_ConstructorMk1_C', 'Build_AssemblerMk1_C', 'Build_ManufacturerMk1_C', 'Build_MinerMk1_C', 'Build_SmelterMk1_C'])->pluck('somersloop_slots', 'class_name')->all(),
        );
    }

    public function test_import_stores_which_buildings_can_be_overclocked(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->assertEquals(
            ['Build_ConstructorMk1_C' => true, 'Build_MinerMk1_C' => true, 'Build_GeneratorCoal_C' => true, 'Build_FrackingSmasher_C' => true, 'Build_DroneStation_C' => false, 'Build_TrainStation_C' => false, 'Build_TruckStation_C' => false],
            Building::whereIn('class_name', ['Build_ConstructorMk1_C', 'Build_MinerMk1_C', 'Build_GeneratorCoal_C', 'Build_FrackingSmasher_C', 'Build_DroneStation_C', 'Build_TrainStation_C', 'Build_TruckStation_C'])->pluck('can_overclock', 'class_name')->all(),
        );
    }

    public function test_import_stores_the_average_power_of_recipes_with_variable_power(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->assertNull(Recipe::firstWhere('class_name', 'Recipe_SpaceElevatorPart_10_C')->power_used);

        $this->assertEquals(500, Recipe::firstWhere('class_name', 'Recipe_Plutonium_C')->power_used);
        $this->assertNull(Recipe::firstWhere('class_name', 'Recipe_Plastic_C')->power_used);
    }

    public function test_import_can_run_twice_without_duplicates(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();
        $count = Recipe::count();
        $this->artisan('game-data:import')->assertSuccessful();

        $this->assertSame($count, Recipe::count());
    }

    public function test_import_removes_recipes_that_left_the_game(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();
        $old = Recipe::create(['class_name' => 'Recipe_Old_C', 'name' => 'Old', 'is_alternate' => false, 'building_id' => Building::value('id')]);

        $this->artisan('game-data:import')->assertSuccessful();

        $this->assertModelMissing($old);
    }

    public function test_import_fails_instead_of_deleting_steps_that_use_a_removed_recipe(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();
        $old = Recipe::create(['class_name' => 'Recipe_Old_C', 'name' => 'Old', 'is_alternate' => false, 'building_id' => Building::value('id')]);
        $step = Factory::create(['name' => 'Main'])->lines()->create(['name' => 'Line'])->steps()->create(['recipe_id' => $old->id, 'rate' => 10, 'clock_speed' => 100]);

        $this->artisan('game-data:import')->expectsOutputToContain('recipes: Recipe_Old_C')->assertFailed();

        $this->assertModelExists($step);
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
