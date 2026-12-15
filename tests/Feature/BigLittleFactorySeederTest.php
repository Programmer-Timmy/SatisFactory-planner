<?php

namespace Tests\Feature;

use App\Models\Factory;
use App\Models\LineImport;
use App\Models\ProductionStep;
use App\Models\User;
use Database\Seeders\BigLittleFactorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BigLittleFactorySeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_seeds_the_factory_once_for_the_chosen_owner(): void
    {
        $this->artisan('game-data:import');
        User::factory()->create();
        $owner = User::factory()->create();
        $seed = fn () => $this->artisan('db:seed', ['--class' => BigLittleFactorySeeder::class])->expectsQuestion('Email of the owner', $owner->email)->run();

        $seed();
        $seed();

        $factory = $owner->factories()->sole();
        $this->assertSame('Big Little Factory', $factory->name);
        $this->assertSame(12, $factory->lines()->count());
        $this->assertSame(145, ProductionStep::count());
        $this->assertSame(12, LineImport::count());
        $this->assertSame(1, Factory::count());
    }
}
