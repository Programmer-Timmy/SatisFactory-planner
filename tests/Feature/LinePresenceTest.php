<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Factory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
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

    public function test_the_page_only_gets_the_key_when_reverb_is_on(): void
    {
        $this->get('/demo')->assertInertia(fn ($page) => $page->where('reverbKey', 'key'));

        config(['broadcasting.default' => 'log']);

        $this->get('/demo')->assertInertia(fn ($page) => $page->where('reverbKey', null));
    }
}
