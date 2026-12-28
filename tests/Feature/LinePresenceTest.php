<?php

namespace Tests\Feature;

use App\Actions\DeleteUser;
use App\Enums\Role;
use App\Models\Factory;
use App\Models\User;
use Illuminate\Broadcasting\AnonymousEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;
use Illuminate\Testing\TestResponse;
use Pusher\Pusher;
use RuntimeException;
use Tests\TestCase;

class LinePresenceTest extends TestCase
{
    use RefreshDatabase;

    private Factory $factory;

    private int $lineId;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'broadcasting.default' => 'reverb',
            'broadcasting.connections.reverb.key' => 'key',
            'broadcasting.connections.reverb.secret' => 'secret',
            'broadcasting.connections.reverb.app_id' => '1',
        ]);
        require base_path('routes/channels.php');

        $this->factory = Factory::create(['name' => 'Main']);
        $this->lineId = $this->factory->lines()->create(['name' => 'Line'])->id;
    }

    private function member(Role $role, bool $accepted = true): User
    {
        $user = User::factory()->create();
        $this->factory->members()->attach($user, ['role' => $role->value, 'accepted_at' => $accepted ? now() : null]);

        return $user;
    }

    private function join(int $factoryId): TestResponse
    {
        return $this->post('/broadcasting/auth', [
            'socket_id' => '1.1',
            'channel_name' => "presence-factories.{$factoryId}.lines.{$this->lineId}",
        ]);
    }

    public function test_every_accepted_member_may_join_with_their_name(): void
    {
        foreach (Role::cases() as $role) {
            $user = $this->member($role);

            $data = $this->actingAs($user)->join($this->factory->id)->assertOk()->json('channel_data');

            $this->assertSame(['id' => $user->id, 'name' => $user->username], json_decode($data, true)['user_info']);
        }
    }

    public function test_invited_and_other_users_may_not_join(): void
    {
        $this->actingAs($this->member(Role::Engineer, accepted: false))->join($this->factory->id)->assertForbidden();
        $this->actingAs(User::factory()->create())->join($this->factory->id)->assertForbidden();
    }

    public function test_the_line_must_belong_to_the_factory(): void
    {
        $user = $this->member(Role::Owner);
        $other = Factory::create(['name' => 'Other']);
        $other->members()->attach($user, ['role' => Role::Owner->value, 'accepted_at' => now()]);

        $this->actingAs($user)->join($other->id)->assertForbidden();
    }

    public function test_guests_may_not_join(): void
    {
        $this->join($this->factory->id)->assertRedirect('/login');
    }

    public function test_removed_leaving_and_deleted_users_are_disconnected(): void
    {
        [$owner, $removed, $leaver] = [$this->member(Role::Owner), $this->member(Role::Engineer), $this->member(Role::FactoryWorker)];
        $pusher = $this->mock(Pusher::class);
        foreach ([$removed, $leaver, $owner] as $user) {
            $pusher->shouldReceive('terminateUserConnections')->once()->with((string) $user->id);
        }
        Broadcast::driver()->setPusher($pusher);

        $this->actingAs($owner)->delete("/factories/{$this->factory->id}/members/{$removed->id}")->assertRedirect();
        $this->actingAs($leaver)->delete("/factories/{$this->factory->id}/members/{$leaver->id}")->assertRedirect();
        app(DeleteUser::class)->handle($owner);
    }

    public function test_removing_a_member_works_without_a_reachable_reverb(): void
    {
        $owner = $this->member(Role::Owner);
        $pusher = $this->mock(Pusher::class);
        $pusher->shouldReceive('terminateUserConnections')->once()->andThrow(new RuntimeException('down'));
        Broadcast::driver()->setPusher($pusher);
        $url = fn (User $user) => "/factories/{$this->factory->id}/members/{$user->id}";

        $this->actingAs($owner)->delete($url($this->member(Role::Engineer)))->assertRedirect();

        config(['broadcasting.default' => 'log']);
        $this->delete($url($this->member(Role::Engineer)))->assertRedirect();
        $this->assertSame(1, $this->factory->members()->count());
    }

    public function test_the_page_only_gets_the_key_when_reverb_is_on(): void
    {
        $this->get('/demo')->assertInertia(fn ($page) => $page->where('reverbKey', 'key'));

        config(['broadcasting.default' => 'log']);

        $this->get('/demo')->assertInertia(fn ($page) => $page->where('reverbKey', null));
    }

    public function test_saving_and_deleting_signal_the_others_on_the_line(): void
    {
        $this->actingAs($this->member(Role::Owner));
        $url = "/factories/{$this->factory->id}/lines/{$this->lineId}";
        $channel = "presence-factories.{$this->factory->id}.lines.{$this->lineId}";
        $pusher = $this->mock(Pusher::class);
        foreach (['LineSaved' => 2, 'LineDeleted' => 1] as $event => $times) {
            $pusher->shouldReceive('trigger')->times($times)
                ->withArgs(fn ($channels, $name, $data, $params) => (string) $channels[0] === $channel && $name === $event && $params === ['socket_id' => '1.2'])
                ->andReturn((object) []);
        }
        Broadcast::driver()->setPusher($pusher);

        $this->withHeader('X-Socket-ID', '1.2')->put($url, ['name' => 'New'])->assertSessionHasNoErrors();
        $this->withHeader('X-Socket-ID', '1.2')->patchJson("$url/changes", ['name' => ['old' => 'New', 'value' => 'Newer']])->assertOk();
        $this->withHeader('X-Socket-ID', '1.2')->delete($url)->assertRedirect();
    }

    public function test_no_signal_after_a_conflict_or_with_reverb_off(): void
    {
        $this->actingAs($this->member(Role::Owner));
        $url = "/factories/{$this->factory->id}/lines/{$this->lineId}";
        Event::fake([AnonymousEvent::class]);

        $this->put($url, ['name' => 'New', 'updated_at' => 'old'])->assertSessionHasErrors('updated_at');
        config(['broadcasting.default' => 'log']);
        $this->put($url, ['name' => 'New'])->assertSessionHasNoErrors();

        Event::assertNotDispatched(AnonymousEvent::class);
    }

    public function test_saving_works_without_a_reachable_reverb(): void
    {
        $this->actingAs($this->member(Role::Owner));
        $pusher = $this->mock(Pusher::class);
        $pusher->shouldReceive('trigger')->once()->andThrow(new RuntimeException('down'));
        Broadcast::driver()->setPusher($pusher);

        $this->put("/factories/{$this->factory->id}/lines/{$this->lineId}", ['name' => 'New'])->assertSessionHasNoErrors()->assertRedirect();

        $this->assertDatabaseHas('production_lines', ['id' => $this->lineId, 'name' => 'New']);
    }
}
