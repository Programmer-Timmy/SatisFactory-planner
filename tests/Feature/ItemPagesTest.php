<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ItemPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_item_page_lists_recipes_that_make_and_use_the_item(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->get('/items/iron-plate')
            ->assertOk()
            ->assertSee('<title inertia>Iron Plate: recipes and rates - '.config('app.name').'</title>', false)
            ->assertSee('Iron Plate in Satisfactory. Standard recipe: 30 Iron Ingot per minute in a Constructor makes 20 Iron Plate per minute. Used for crafting. One of the most basic parts.', false)
            ->assertInertia(fn ($page) => $page
                ->component('items/show')
                ->where('item.name', 'Iron Plate')
                ->has('madeBy', fn ($recipes) => $recipes->where('0.name', 'Iron Plate')->where('0.building', 'Constructor')->etc())
                ->where('usedIn.0.is_alternate', false));
    }

    public function test_item_page_uses_the_item_icon_as_preview_image(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->get('/items/iron-plate')
            ->assertSee('<meta property="og:image" content="'.asset('images/items/desc-ironplate-c_64.png').'">', false)
            ->assertSee('<meta name="twitter:card" content="summary">', false);
    }

    public function test_item_page_has_the_item_details(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->get('/items/coal')->assertInertia(fn ($page) => $page
            ->where('item.form', 'RF_SOLID')
            ->where('item.stack_size', 100)
            ->where('item.sink_points', 3)
            ->where('item.energy', fn ($energy) => (float) $energy === 300.0)
            ->where('item.description', fn ($text) => str_contains($text, 'Coal-Powered Generators') && ! str_contains($text, "\n")));
        $this->get('/items/coal')->assertInertia(fn ($page) => $page
            ->where('mined.0.building', 'Miner Mk.1')
            ->where('mined.0.rate', 60)
            ->where('mined.0.building_class', 'Build_MinerMk1_C')
            ->where('madeBy.0.building_class', fn ($class) => str_starts_with($class, 'Build_')));
        $this->get('/items/iron-plate')->assertInertia(fn ($page) => $page->where('mined', []));
        $this->get('/items/water')->assertSee('Water in Satisfactory. Extracted by the Water Extractor. It&#039;s water.', false)->assertInertia(fn ($page) => $page->where('item.form', 'RF_LIQUID')->where('item.stack_size', 50000));
    }

    public function test_item_page_has_breadcrumb_structured_data(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->get('/items/iron-plate')
            ->assertSee('"@type":"BreadcrumbList"', false)
            ->assertSee('"position":3,"name":"Iron Plate","item":"'.route('items.show', 'iron-plate').'"', false);
        $this->get('/items')->assertDontSee('BreadcrumbList', false);
    }

    public function test_unknown_item_is_not_found(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->get('/items/not-an-item')->assertNotFound();
    }

    public function test_sitemap_lists_every_item_page(): void
    {
        $this->artisan('game-data:import')->assertSuccessful();

        $this->get('/items')->assertOk()->assertInertia(fn ($page) => $page->component('items/index')->has('items'));
        $this->get('/sitemap.xml')->assertSee(route('items.show', 'iron-plate'), false)->assertSee(route('items.index'), false);
    }
}
