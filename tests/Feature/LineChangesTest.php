<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Building;
use App\Models\Factory;
use App\Models\Item;
use App\Models\ProductionLine;
use App\Models\ProductionStep;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class LineChangesTest extends TestCase
{
    use RefreshDatabase;

    private ProductionLine $line;

    private ProductionStep $step;

    private string $url;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('game-data:import');

        $factory = Factory::create(['name' => 'Main']);
        $user = User::factory()->create();
        $factory->members()->attach($user, ['role' => Role::Supervisor->value, 'accepted_at' => now()]);
        $this->actingAs($user);

        $this->line = $factory->lines()->create(['name' => 'Plastic']);
        $this->step = $this->line->steps()->create(['uid' => 'first', 'recipe_id' => Recipe::value('id'), 'rate' => 33.3333, 'clock_speed' => 100]);
        $this->url = "/factories/{$factory->id}/lines/{$this->line->id}";
    }

    private function send(array $steps, bool $live = false): TestResponse
    {
        return $this->patchJson("{$this->url}/changes", ['steps' => $steps, 'live' => $live]);
    }

    private function change(array $changes): TestResponse
    {
        return $this->patchJson("{$this->url}/changes", $changes);
    }

    public function test_it_changes_the_name_and_active_state(): void
    {
        $this->change(['name' => ['old' => 'Plastic', 'value' => '1.0'], 'is_active' => ['old' => true, 'value' => false]])
            ->assertOk()
            ->assertJsonPath('skipped.line', []);

        $this->assertSame(['1.0', false], [$this->line->fresh()->name, $this->line->fresh()->is_active]);

        $this->change(['name' => ['old' => '1.00', 'value' => 'Rubber']])
            ->assertOk()
            ->assertJsonPath('skipped.line', [['field' => 'name', 'current' => '1.0']]);
        $this->change(['name' => ['old' => 'Old', 'value' => 'Rubber'], 'live' => true])->assertOk();

        $this->assertSame('Rubber', $this->line->fresh()->name);
    }

    public function test_it_adds_updates_and_deletes_the_other_rows(): void
    {
        $item = Item::value('id');
        $building = Building::value('id');
        $rows = [
            'goals' => ['item_id' => $item, 'rate' => 10],
            'extractors' => ['item_id' => $item, 'building_id' => $building, 'purity' => 'normal', 'count' => 1, 'clock_speed' => 100],
            'extra_power' => ['building_id' => $building, 'count' => 1, 'clock_speed' => 100],
        ];

        $this->change(array_map(fn ($row) => ['add' => [['uid' => 'first'] + $row]], $rows))->assertOk();
        $this->change([
            'goals' => ['update' => [['uid' => 'first', 'rate' => ['old' => 10, 'value' => 20]]]],
            'extractors' => ['update' => [['uid' => 'first', 'purity' => ['old' => 'normal', 'value' => 'pure'], 'count' => ['old' => 9, 'value' => 3]]]],
            'extra_power' => ['update' => [['uid' => 'first', 'count' => ['old' => 1, 'value' => 4]]]],
        ])->assertOk()
            ->assertJsonPath('skipped.goals', [])
            ->assertJsonPath('skipped.extractors', [['uid' => 'first', 'field' => 'count', 'current' => 1]])
            ->assertJsonPath('skipped.extra_power', []);

        $line = $this->line->fresh();
        $this->assertEquals(20, $line->goals->sole()->rate);
        $this->assertSame(['pure', 1], [$line->extractors->sole()->purity, (int) $line->extractors->sole()->count]);
        $this->assertEquals(4, $line->extraPower->sole()->count);

        $this->change(array_map(fn () => ['delete' => ['first']], $rows))->assertOk();
        $this->change(['goals' => ['update' => [['uid' => 'first', 'rate' => ['old' => 20, 'value' => 30]]]]])
            ->assertJsonPath('skipped.goals', [['uid' => 'first', 'deleted' => true]]);

        $line = $this->line->fresh();
        $this->assertSame([0, 0, 0, 1], [$line->goals->count(), $line->extractors->count(), $line->extraPower->count(), $line->steps->count()]);
    }

    public function test_it_adds_updates_and_deletes_imports(): void
    {
        $source = $this->line->factory->lines()->create(['name' => 'Oil']);
        [$item, $other] = Item::limit(2)->pluck('id')->all();
        $key = ['exporting_line_id' => $source->id, 'item_id' => $item];
        $rates = fn () => $this->line->imports()->orderBy('item_id')->pluck('rate')->map(fn ($rate) => (float) $rate)->all();

        $this->change(['imports' => ['add' => [$key + ['rate' => 5], ['item_id' => $other, 'rate' => 6] + $key]]])->assertOk();
        $this->change(['imports' => ['add' => [$key + ['rate' => 5]]]])->assertJsonPath('skipped.imports', []);
        $this->change(['imports' => ['add' => [$key + ['rate' => 8]]]])
            ->assertOk()
            ->assertJsonPath('skipped.imports.0.current', fn ($current) => (float) $current === 5.0);

        $this->assertSame([5.0, 6.0], $rates());

        $this->change(['imports' => ['add' => [$key + ['rate' => 8]]], 'live' => true])->assertOk();
        $this->change(['imports' => ['update' => [['item_id' => $other, 'rate' => ['old' => 6, 'value' => 7]] + $key]]])->assertOk();

        $this->assertSame([8.0, 7.0], $rates());

        $this->change(['imports' => ['delete' => [$key]]])->assertOk();
        $this->change(['imports' => ['update' => [$key + ['rate' => ['old' => 8, 'value' => 9]]]]])
            ->assertOk()
            ->assertJsonPath('skipped.imports', [$key + ['deleted' => true]]);

        $this->assertSame([7.0], $rates());
    }

    public function test_an_import_from_a_removed_line_is_skipped_and_the_rest_applies(): void
    {
        $source = $this->line->factory->lines()->create(['name' => 'Oil']);
        $key = ['exporting_line_id' => $source->id, 'item_id' => Item::value('id')];
        $source->delete();

        $this->change(['name' => ['old' => 'Plastic', 'value' => 'Rubber'], 'imports' => ['add' => [$key + ['rate' => 5]]]])
            ->assertOk()
            ->assertJsonPath('skipped.imports', [$key + ['deleted' => true]]);

        $this->assertSame('Rubber', $this->line->fresh()->name);
        $this->assertSame(0, $this->line->imports()->count());
    }

    public function test_adding_an_existing_import_with_rate_zero_does_not_change_it(): void
    {
        $source = $this->line->factory->lines()->create(['name' => 'Oil']);
        $import = $this->line->imports()->create(['exporting_line_id' => $source->id, 'item_id' => Item::value('id'), 'rate' => 0]);

        $this->change(['imports' => ['add' => [['exporting_line_id' => $source->id, 'item_id' => $import->item_id, 'rate' => 8]]]])
            ->assertOk()
            ->assertJsonPath('skipped.imports.0.field', 'rate');

        $this->assertEquals(0, $import->fresh()->rate);
    }

    public function test_the_rules_of_a_save_apply_to_single_changes(): void
    {
        $item = Item::value('id');
        $foreign = Factory::create(['name' => 'Other'])->lines()->create(['name' => 'Theirs']);

        foreach ([$foreign->id, $this->line->id] as $source) {
            $this->change(['imports' => ['add' => [['exporting_line_id' => $source, 'item_id' => $item, 'rate' => 1]]]])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('imports.add.0.exporting_line_id');
        }

        $this->change([
            'name' => ['old' => 'Plastic', 'value' => str_repeat('a', 101)],
            'is_active' => false,
            'goals' => ['add' => [['uid' => 'goal', 'item_id' => '1abc', 'rate' => -1]]],
            'extractors' => ['update' => [['uid' => 'x', 'purity' => ['old' => 'normal', 'value' => 'rich'], 'building_id' => ['old' => 1, 'value' => 0]]]],
            'extra_power' => ['add' => [['uid' => 'power', 'building_id' => 0, 'count' => 0, 'clock_speed' => 100]]],
            'imports' => ['delete' => [['item_id' => $item]], 'update' => [['item_id' => $item, 'rate' => 2]]],
        ])->assertUnprocessable()->assertJsonValidationErrors([
            'name.value',
            'is_active',
            'goals.add.0.item_id',
            'goals.add.0.rate',
            'extractors.update.0.purity.value',
            'extractors.update.0.building_id.value',
            'extra_power.add.0.building_id',
            'extra_power.add.0.count',
            'imports.delete.0.exporting_line_id',
            'imports.update.0.exporting_line_id',
            'imports.update.0.rate',
        ]);

        $this->assertSame(0, $this->line->imports()->count());
    }

    public function test_it_adds_updates_and_deletes_steps(): void
    {
        $new = ['uid' => 'second', 'recipe_id' => $this->step->recipe_id, 'rate' => 5, 'clock_speed' => 100];

        $this->send(['add' => [$new + ['position' => 99, 'production_line_id' => 0]]])->assertOk();
        $this->send(['add' => [$new]])->assertOk()->assertJsonPath('skipped.steps', []);
        $this->send(['add' => [['rate' => 7] + $new]])
            ->assertOk()
            ->assertJsonPath('skipped.steps.0.field', 'rate')
            ->assertJsonCount(1, 'skipped.steps');
        $this->send(['update' => [[
            'uid' => 'first',
            'rate' => ['old' => '33.33330000', 'value' => 60],
            'somersloops' => ['old' => 0, 'value' => 2],
            'is_built' => ['old' => false, 'value' => true],
        ]]])->assertOk()->assertJsonPath('skipped.steps', []);

        $this->assertSame(['first', 'second'], $this->line->steps()->pluck('uid')->all());
        $this->assertEquals([1, 0], [$this->line->steps()->max('is_built'), $this->line->steps()->where('uid', 'second')->value('is_built')]);
        $this->assertEquals([60, 2], [$this->step->fresh()->rate, $this->step->fresh()->somersloops]);
        $this->assertEquals(5, $this->line->steps()->firstWhere('uid', 'second')->rate);

        $this->send(['delete' => ['first', 'gone']])->assertOk();

        $this->assertSame(['second'], $this->line->steps()->pluck('uid')->all());
    }

    public function test_the_line_can_be_loaded_as_json(): void
    {
        $this->getJson($this->url)
            ->assertOk()
            ->assertJsonPath('line.updated_at', $this->line->fresh()->updated_at->toJSON())
            ->assertJsonPath('line.steps.0.uid', 'first')
            ->assertJsonPath('line.extra_power', [])
            ->assertJsonPath('otherLines', []);
    }

    public function test_changes_answer_with_the_line_as_it_is_now(): void
    {
        $this->send(['update' => [['uid' => 'first', 'rate' => ['old' => 33.3333, 'value' => 20]]]])
            ->assertJsonPath('line.steps.0.uid', 'first')
            ->assertJsonPath('line.steps.0.rate', fn ($rate) => (float) $rate === 20.0)
            ->assertJsonPath('otherLines', []);
    }

    public function test_a_row_added_at_a_position_moves_the_rest_down(): void
    {
        $add = fn (string $uid, int $position) => ['uid' => $uid, 'recipe_id' => $this->step->recipe_id, 'rate' => 1, 'clock_speed' => 100, 'position' => $position];

        $this->send(['add' => [$add('top', 0)]])->assertOk();
        $this->send(['add' => [$add('middle', 1), $add('end', 9)]])->assertOk();

        $this->assertSame(['top', 'middle', 'first', 'end'], $this->line->steps()->pluck('uid')->all());
    }

    public function test_an_empty_name_is_named_in_the_error(): void
    {
        $this->change(['name' => ['old' => $this->line->name, 'value' => '']])
            ->assertJsonPath('errors', ['name.value' => ['The name field is required.']]);
    }

    public function test_a_stale_old_value_is_skipped_and_the_rest_applies(): void
    {
        $change = ['uid' => 'first', 'rate' => ['old' => 10, 'value' => 20], 'clock_speed' => ['old' => 100, 'value' => 50]];

        $this->send(['update' => [$change]])->assertOk()
            ->assertJsonPath('skipped.steps.0.uid', 'first')
            ->assertJsonPath('skipped.steps.0.field', 'rate')
            ->assertJsonPath('skipped.steps.0.current', fn ($current) => (float) $current === 33.3333)
            ->assertJsonCount(1, 'skipped.steps');

        $this->assertEquals([33.3333, 50], [$this->step->fresh()->rate, $this->step->fresh()->clock_speed]);

        $this->send(['update' => [$change]])->assertOk()->assertJsonCount(1, 'skipped.steps');
    }

    public function test_a_live_change_wins_over_a_stale_old_value(): void
    {
        $this->send(['update' => [['uid' => 'first', 'rate' => ['old' => 10, 'value' => 20]]]], live: true)
            ->assertOk()
            ->assertJsonPath('skipped.steps', []);

        $this->assertEquals(20, $this->step->fresh()->rate);
    }

    public function test_a_deleted_step_stays_deleted(): void
    {
        $this->step->delete();

        foreach ([false, true] as $live) {
            $this->send(['update' => [['uid' => 'first', 'rate' => ['old' => 33.3333, 'value' => 20]]]], $live)
                ->assertOk()
                ->assertJsonPath('skipped.steps', [['uid' => 'first', 'deleted' => true]]);
        }

        $this->assertSame(0, $this->line->steps()->count());
    }

    public function test_only_an_applied_change_makes_an_older_save_conflict(): void
    {
        $this->freezeTime();
        $loaded = $this->line->updated_at->toJSON();

        $this->send(['update' => [['uid' => 'first', 'rate' => ['old' => 1, 'value' => 2]]]])->assertJsonPath('updated_at', $loaded);
        $version = $this->send(['update' => [['uid' => 'first', 'rate' => ['old' => 33.3333, 'value' => 2]]]])->json('updated_at');

        $this->assertNotSame($loaded, $version);
        $this->assertSame($version, $this->line->fresh()->updated_at->toJSON());
        $this->put($this->url, ['name' => 'Old', 'updated_at' => $loaded])->assertSessionHasErrors('updated_at');
        $this->put($this->url, ['name' => 'New', 'updated_at' => $version])->assertSessionHasNoErrors();
        $this->get($this->url)->assertInertia(fn ($page) => $page->where('line.updated_at', now()->addMicrosecond()->toJSON()));
    }

    public function test_a_recipe_id_that_is_no_number_is_rejected(): void
    {
        foreach ([[$this->step->recipe_id], '1abc'] as $recipe) {
            $this->send(['add' => [['uid' => 'second', 'recipe_id' => $recipe, 'rate' => 5, 'clock_speed' => 100]]])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('steps.add.0.recipe_id');
        }
    }

    public function test_invalid_changes_are_rejected_as_a_whole(): void
    {
        $this->send([
            'delete' => ['first'],
            'add' => [['rate' => 5]],
            'update' => [
                ['uid' => 'first', 'clock_speed' => ['old' => 100, 'value' => 300], 'rate' => ['value' => 2]],
                ['uid' => 'other', 'somersloops' => 2, 'is_built' => [], 'is_tested' => ['old' => null, 'value' => null]],
            ],
        ])->assertUnprocessable()->assertJsonValidationErrors([
            'steps.add.0.uid',
            'steps.add.0.recipe_id',
            'steps.update.0.clock_speed.value',
            'steps.update.0.rate',
            'steps.update.1.somersloops',
            'steps.update.1.is_built',
            'steps.update.1.is_tested.value',
        ]);

        $this->assertEquals(33.3333, $this->step->fresh()->rate);
    }
}
