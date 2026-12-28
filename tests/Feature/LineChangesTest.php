<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Factory;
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

    public function test_it_adds_updates_and_deletes_steps(): void
    {
        $new = ['uid' => 'second', 'recipe_id' => $this->step->recipe_id, 'rate' => 5, 'clock_speed' => 100];

        $this->send(['add' => [$new + ['position' => 99, 'production_line_id' => 0]]])->assertOk();
        $this->send(['add' => [['rate' => 7] + $new]])->assertOk();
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
