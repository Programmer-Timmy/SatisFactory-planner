<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Building;
use App\Models\Factory;
use App\Models\Item;
use App\Models\ProductionLine;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FactoryTest extends TestCase
{
    use RefreshDatabase;

    private function factoryFor(User $user, Role $role = Role::Owner, bool $accepted = true): Factory
    {
        $factory = Factory::create(['name' => 'Main']);
        $factory->members()->attach($user, ['role' => $role->value, 'accepted_at' => $accepted ? now() : null]);

        return $factory;
    }

    public function test_creating_a_factory_makes_the_creator_owner(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post('/factories', ['name' => 'Base'])->assertRedirect();

        $this->assertSame(Role::Owner, Factory::firstOrFail()->roleOf($user));
    }

    public function test_non_members_cannot_see_a_factory(): void
    {
        $factory = $this->factoryFor(User::factory()->create());

        $this->actingAs(User::factory()->create())->get("/factories/{$factory->id}")->assertForbidden();
    }

    public function test_only_the_invited_user_can_accept_or_decline_an_invite(): void
    {
        $invitee = User::factory()->create();
        $stranger = User::factory()->create();
        $factory = $this->factoryFor($invitee, Role::Engineer, accepted: false);

        $this->actingAs($stranger)->post("/invites/{$factory->id}")->assertNotFound();
        $this->actingAs($stranger)->delete("/invites/{$factory->id}")->assertNotFound();
        $this->assertNull($factory->members()->first()->pivot->accepted_at);

        $this->actingAs($invitee)->post("/invites/{$factory->id}")->assertRedirect();
        $this->assertNotNull($factory->members()->first()->pivot->accepted_at);
    }

    public function test_declining_cannot_remove_an_accepted_membership(): void
    {
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);

        $this->actingAs($user)->delete("/invites/{$factory->id}")->assertNotFound();

        $this->assertSame(1, $factory->members()->count());
    }

    public function test_roles_decide_who_can_invite(): void
    {
        $owner = User::factory()->create();
        $worker = User::factory()->create();
        $target = User::factory()->create();
        $factory = $this->factoryFor($owner);
        $factory->members()->attach($worker, ['role' => Role::FactoryWorker->value, 'accepted_at' => now()]);

        $this->actingAs($worker)->post("/factories/{$factory->id}/members", ['email' => $target->email, 'role' => 'engineer'])->assertForbidden();
        $this->actingAs($owner)->post("/factories/{$factory->id}/members", ['email' => $target->email, 'role' => 'engineer'])->assertRedirect();

        $this->assertNull($factory->members()->find($target->id)->pivot->accepted_at);
    }

    public function test_deleting_an_account_hands_its_factories_over_or_removes_them(): void
    {
        $owner = User::factory()->create();
        $worker = User::factory()->create();
        $supervisor = User::factory()->create();
        $shared = $this->factoryFor($owner);
        $shared->members()->attach($worker, ['role' => Role::FactoryWorker->value, 'accepted_at' => now()]);
        $shared->members()->attach($supervisor, ['role' => Role::Supervisor->value, 'accepted_at' => now()]);
        $alone = $this->factoryFor($owner);

        $this->actingAs($owner)->delete('/settings/profile', ['password' => 'password'])->assertRedirect('/');

        $this->assertSame(Role::Owner, $shared->roleOf($supervisor));
        $this->assertModelMissing($alone);
        $this->assertModelMissing($owner);
    }

    public function test_an_engineer_can_change_a_role_but_a_worker_cannot(): void
    {
        $engineer = User::factory()->create();
        $worker = User::factory()->create();
        $factory = $this->factoryFor($engineer, Role::Engineer);
        $factory->members()->attach($worker, ['role' => Role::FactoryWorker->value, 'accepted_at' => now()]);
        $url = "/factories/{$factory->id}/members/{$engineer->id}";

        $this->actingAs($worker)->patch($url, ['role' => 'supervisor'])->assertForbidden();
        $this->actingAs($engineer)->patch($url, ['role' => 'supervisor'])->assertForbidden();
        $this->actingAs($engineer)->patch("/factories/{$factory->id}/members/{$worker->id}", ['role' => 'supervisor'])->assertRedirect();

        $this->assertSame(Role::Supervisor, $factory->roleOf($worker));
    }

    public function test_a_member_can_hide_and_show_a_factory_for_themselves_only(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $factory = $this->factoryFor($owner);
        $factory->members()->attach($other, ['role' => Role::Engineer->value, 'accepted_at' => now()]);

        $this->actingAs($owner)->patch("/factories/{$factory->id}/visibility", ['hidden' => true])->assertRedirect('/factories');
        $this->actingAs($owner)->get('/factories')->assertInertia(fn ($page) => $page->has('factories', 0)->has('hidden', 1));
        $this->actingAs($other)->get('/factories')->assertInertia(fn ($page) => $page->has('factories', 1)->has('hidden', 0));
        $this->actingAs($owner)->get("/factories/{$factory->id}")->assertInertia(fn ($page) => $page->where('factory.hidden', true));

        $this->actingAs($owner)->patch("/factories/{$factory->id}/visibility", ['hidden' => false]);
        $this->actingAs($owner)->get('/factories')->assertInertia(fn ($page) => $page->has('factories', 1));
        $this->actingAs(User::factory()->create())->patch("/factories/{$factory->id}/visibility", ['hidden' => true])->assertForbidden();
        $this->actingAs(User::factory()->create())->patch("/factories/{$factory->id}/visibility", [])->assertForbidden();
        $this->actingAs($owner)->patch("/factories/{$factory->id}/visibility", [])->assertSessionHasErrors('hidden');
    }

    public function test_an_owner_cannot_be_invited_as_owner_or_removed(): void
    {
        $owner = User::factory()->create();
        $factory = $this->factoryFor($owner);

        $this->actingAs($owner)->post("/factories/{$factory->id}/members", ['email' => $owner->email, 'role' => 'owner'])->assertSessionHasErrors('role');
        $this->actingAs($owner)->delete("/factories/{$factory->id}/members/{$owner->id}")->assertForbidden();
    }

    public function test_an_invite_cannot_change_the_role_of_an_existing_member(): void
    {
        $owner = User::factory()->create();
        $engineer = User::factory()->create();
        $factory = $this->factoryFor($owner);
        $factory->members()->attach($engineer, ['role' => Role::Engineer->value, 'accepted_at' => now()]);

        $this->actingAs($engineer)->post("/factories/{$factory->id}/members", ['email' => $owner->email, 'role' => 'factory_worker'])->assertSessionHasErrors('email');

        $this->assertSame(Role::Owner, $factory->roleOf($owner));
    }

    public function test_a_line_of_another_factory_cannot_be_deleted_through_my_factory(): void
    {
        $user = User::factory()->create();
        $mine = $this->factoryFor($user);
        $theirs = $this->factoryFor(User::factory()->create());
        $line = $theirs->lines()->create(['name' => 'Theirs']);

        $this->actingAs($user)->delete("/factories/{$mine->id}/lines/{$line->id}")->assertNotFound();

        $this->assertModelExists($line);
    }

    public function test_deleting_a_factory_removes_everything_below_it(): void
    {
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $factory->lines()->create(['name' => 'Line']);

        $this->actingAs($user)->delete("/factories/{$factory->id}")->assertRedirect();

        $this->assertSame(0, ProductionLine::count());
    }

    public function test_saving_a_line_keeps_step_keys_and_removes_missing_steps(): void
    {
        $this->artisan('game-data:import');
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $line = $factory->lines()->create(['name' => 'Plastic']);
        $recipe = Recipe::where('class_name', 'Recipe_Plastic_C')->firstOrFail();
        $payload = fn (array $steps) => ['name' => 'Plastic', 'steps' => $steps];
        $step = ['recipe_id' => $recipe->id, 'rate' => 40, 'clock_speed' => 100];

        $this->actingAs($user)->put("/factories/{$factory->id}/lines/{$line->id}", $payload([$step, $step]))->assertRedirect();
        $first = $line->steps()->first();

        $this->actingAs($user)->put("/factories/{$factory->id}/lines/{$line->id}", $payload([['uid' => $first->uid, 'rate' => 60] + $step]))->assertRedirect();

        $this->assertSame([$first->id], $line->steps()->pluck('id')->all());
        $this->assertEquals(60, $first->fresh()->rate);
        $this->assertFalse($first->fresh()->is_built);
    }

    public function test_a_factory_worker_gets_a_read_only_line(): void
    {
        $worker = User::factory()->create();
        $factory = $this->factoryFor($worker, Role::FactoryWorker);
        $line = $factory->lines()->create(['name' => 'Line']);
        $url = "/factories/{$factory->id}/lines/{$line->id}";

        $this->actingAs($worker)->get($url)->assertInertia(fn ($page) => $page->where('role', 'factory_worker'));
        $this->actingAs($worker)->put($url, ['name' => 'Changed'])->assertForbidden();
    }

    public function test_lines_are_ordered_by_last_update(): void
    {
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $first = $factory->lines()->create(['name' => 'First']);
        $second = $factory->lines()->create(['name' => 'Second', 'position' => 1]);

        $this->travel(1)->minutes();
        $this->actingAs($user)->put("/factories/{$factory->id}/lines/{$second->id}", ['name' => 'Second'])->assertSessionHasNoErrors();

        $this->assertSame([$second->id, $first->id], $factory->lines()->pluck('id')->all());
    }

    public function test_a_line_is_not_saved_over_a_newer_save(): void
    {
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $line = $factory->lines()->create(['name' => 'Line']);
        $loaded = $line->updated_at->toJSON();
        $url = "/factories/{$factory->id}/lines/{$line->id}";

        $this->travel(1)->minutes();
        $this->actingAs($user)->put($url, ['name' => 'Mine', 'updated_at' => $loaded])->assertSessionHasNoErrors();
        $this->actingAs($user)->put($url, ['name' => 'Theirs', 'updated_at' => $loaded])->assertSessionHasErrors('updated_at');

        $this->assertSame('Mine', $line->fresh()->name);

        $this->actingAs($user)->put($url, ['name' => 'Blank', 'updated_at' => null])->assertSessionHasErrors('updated_at');
    }

    public function test_power_plants_remember_a_fueled_augmenter(): void
    {
        $this->artisan('game-data:import');
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $augmenter = Building::where('class_name', 'Build_AlienPowerBuilding_C')->firstOrFail();

        $this->actingAs($user)->put("/factories/{$factory->id}/power-plants", [
            'plants' => [['building_id' => $augmenter->id, 'count' => 2, 'clock_speed' => 100, 'fueled' => true]],
        ])->assertSessionHasNoErrors();

        $this->assertTrue($factory->powerPlants()->sole()->fueled);
    }

    public function test_saving_a_removed_step_again_after_undo_creates_it_anew(): void
    {
        $this->artisan('game-data:import');
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $line = $factory->lines()->create(['name' => 'Plastic']);
        $step = ['recipe_id' => Recipe::where('class_name', 'Recipe_Plastic_C')->firstOrFail()->id, 'rate' => 40, 'clock_speed' => 100];
        $url = "/factories/{$factory->id}/lines/{$line->id}";

        $this->actingAs($user)->put($url, ['name' => 'Plastic', 'steps' => [$step]]);
        $removed = $line->steps()->first()->uid;
        $this->actingAs($user)->put($url, ['name' => 'Plastic', 'steps' => []]);

        $this->actingAs($user)->put($url, ['name' => 'Plastic', 'steps' => [['uid' => $removed] + $step]])->assertSessionHasNoErrors();

        $this->assertSame($removed, $line->steps()->sole()->uid);
    }

    public function test_new_rows_keep_the_key_of_the_browser_and_get_one_without(): void
    {
        $this->artisan('game-data:import');
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $line = $factory->lines()->create(['name' => 'Plastic']);
        $item = Item::firstOrFail()->id;
        $building = Building::firstOrFail()->id;
        $rows = [
            'goals' => ['item_id' => $item, 'rate' => 1],
            'steps' => ['recipe_id' => Recipe::firstOrFail()->id, 'rate' => 1, 'clock_speed' => 100],
            'extractors' => ['item_id' => $item, 'building_id' => $building, 'purity' => 'pure', 'count' => 1, 'clock_speed' => 100],
            'extra_power' => ['building_id' => $building, 'count' => 1, 'clock_speed' => 100],
        ];
        $url = "/factories/{$factory->id}/lines/{$line->id}";
        $payload = ['name' => 'Plastic'] + array_map(fn ($row) => [['uid' => 'mine'] + $row, $row], $rows);

        $this->actingAs($user)->put($url, $payload)->assertSessionHasNoErrors();

        foreach ([$line->goals(), $line->steps(), $line->extractors(), $line->extraPower()] as $relation) {
            $keys = $relation->pluck('uid');
            $this->assertContains('mine', $keys);
            $this->assertCount(2, $keys->filter()->unique());
        }
    }

    public function test_a_line_rejects_a_double_row_key_and_cannot_touch_rows_of_another_line(): void
    {
        $this->artisan('game-data:import');
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $line = $factory->lines()->create(['name' => 'Mine']);
        $other = $factory->lines()->create(['name' => 'Other']);
        $recipe = Recipe::firstOrFail()->id;
        $theirs = $other->steps()->create(['recipe_id' => $recipe, 'rate' => 5]);
        $step = ['uid' => $theirs->uid, 'recipe_id' => $recipe, 'rate' => 9, 'clock_speed' => 100];
        $url = "/factories/{$factory->id}/lines/{$line->id}";

        $this->actingAs($user)->put($url, ['name' => 'Mine', 'steps' => [$step, ['uid' => strtoupper($theirs->uid)] + $step]])
            ->assertSessionHasErrors('steps.0.uid');
        $this->actingAs($user)->put($url, ['name' => 'Mine', 'steps' => [$step]])->assertSessionHasNoErrors();

        $this->assertEquals(5, $theirs->fresh()->rate);
        $this->assertSame($theirs->uid, $line->steps()->sole()->uid);
    }

    public function test_saving_rejects_invalid_clock_speed_and_imports_from_another_factory(): void
    {
        $this->artisan('game-data:import');
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $line = $factory->lines()->create(['name' => 'Plastic']);
        $foreign = $this->factoryFor(User::factory()->create())->lines()->create(['name' => 'Foreign']);
        $recipe = Recipe::firstOrFail();

        $this->actingAs($user)->put("/factories/{$factory->id}/lines/{$line->id}", [
            'name' => 'Plastic',
            'steps' => [['recipe_id' => $recipe->id, 'rate' => 1, 'clock_speed' => 0]],
            'imports' => [['exporting_line_id' => $foreign->id, 'item_id' => 1, 'rate' => 5]],
        ])->assertSessionHasErrors(['steps.0.clock_speed', 'imports.0.exporting_line_id']);
    }

    public function test_a_line_saves_its_extractors_and_rejects_an_unknown_purity(): void
    {
        $this->artisan('game-data:import');
        $user = User::factory()->create();
        $factory = $this->factoryFor($user);
        $line = $factory->lines()->create(['name' => 'Iron']);
        $url = "/factories/{$factory->id}/lines/{$line->id}";
        $extractor = [
            'item_id' => Item::where('class_name', 'Desc_OreIron_C')->firstOrFail()->id,
            'building_id' => Building::where('class_name', 'Build_MinerMk3_C')->firstOrFail()->id,
            'purity' => 'pure',
            'count' => 2,
            'clock_speed' => 250,
        ];

        $this->actingAs($user)->put($url, ['name' => 'Iron', 'extractors' => [$extractor]])->assertSessionHasNoErrors();
        $this->assertSame(['pure', 2], [$line->extractors()->sole()->purity, $line->extractors()->sole()->count]);

        $this->actingAs($user)->put($url, ['name' => 'Iron', 'extractors' => [['purity' => 'great'] + $extractor]])->assertSessionHasErrors('extractors.0.purity');
        $this->actingAs($user)->put($url, ['name' => 'Iron', 'extractors' => []])->assertSessionHasNoErrors();
        $this->assertSame(0, $line->extractors()->count());
    }

    public function test_guests_can_open_the_demo_line(): void
    {
        $this->get('/demo')->assertOk()->assertInertia(fn ($page) => $page->component('lines/show', false)->where('demo', true)->where('line.id', 0));
    }

    public function test_the_privacy_statement_shows_the_contact_address(): void
    {
        config(['app.privacy_email' => 'privacy@example.test']);

        $this->get('/privacy')->assertOk()->assertInertia(fn ($page) => $page->component('privacy', false)->where('contact', 'privacy@example.test'));
    }

    public function test_only_members_who_can_invite_see_pending_invites(): void
    {
        $owner = User::factory()->create();
        $worker = User::factory()->create();
        $factory = $this->factoryFor($owner);
        $factory->members()->attach($worker, ['role' => Role::FactoryWorker->value, 'accepted_at' => now()]);
        $factory->members()->attach(User::factory()->create(), ['role' => Role::Supervisor->value]);

        $this->actingAs($owner)->get("/factories/{$factory->id}")->assertInertia(fn ($page) => $page->component('factories/show', false)->has('members', 3));
        $this->actingAs($worker)->get("/factories/{$factory->id}")->assertInertia(fn ($page) => $page->component('factories/show', false)->has('members', 2));
    }
}
