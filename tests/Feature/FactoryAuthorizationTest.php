<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Factory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class FactoryAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    private Factory $factory;

    private User $member;

    private int $lineId;

    protected function setUp(): void
    {
        parent::setUp();

        $this->factory = Factory::create(['name' => 'Main']);
        $this->member = User::factory()->create();
        $this->factory->members()->attach($this->member, ['role' => Role::Engineer->value, 'accepted_at' => now()]);
        $this->lineId = $this->factory->lines()->create(['name' => 'Line'])->id;
    }

    /** @return array<int, array{0: string, 1: string, 2: string}> method, uri, lowest role that may do it */
    private function endpoints(): array
    {
        $f = $this->factory->id;

        return [
            ['get', "/factories/{$f}", 'factory_worker'],
            ['patch', "/factories/{$f}/visibility", 'factory_worker'],
            ['get', "/factories/{$f}/lines/{$this->lineId}", 'factory_worker'],
            ['put', "/factories/{$f}", 'supervisor'],
            ['put', "/factories/{$f}/power-plants", 'supervisor'],
            ['post', "/factories/{$f}/lines", 'supervisor'],
            ['put', "/factories/{$f}/lines/{$this->lineId}", 'supervisor'],
            ['patch', "/factories/{$f}/lines/{$this->lineId}/changes", 'supervisor'],
            ['delete', "/factories/{$f}/lines/{$this->lineId}", 'supervisor'],
            ['post', "/factories/{$f}/members", 'engineer'],
            ['patch', "/factories/{$f}/members/{$this->member->id}", 'engineer'],
            ['delete', "/factories/{$f}/members/{$this->member->id}", 'engineer'],
            ['delete', "/factories/{$f}", 'owner'],
        ];
    }

    private function userWith(?Role $role, bool $accepted = true): User
    {
        $user = User::factory()->create();
        if ($role) {
            $this->factory->members()->attach($user, ['role' => $role->value, 'accepted_at' => $accepted ? now() : null]);
        }

        return $user;
    }

    public function test_every_factory_route_has_a_policy_middleware(): void
    {
        $unprotected = collect(Route::getRoutes()->getRoutes())
            ->filter(fn ($route) => str_starts_with($route->uri(), 'factories/') && in_array('factory', $route->parameterNames(), true))
            ->reject(fn ($route) => collect($route->gatherMiddleware())->contains(fn ($middleware) => is_string($middleware) && str_starts_with($middleware, 'can:')))
            ->map(fn ($route) => $route->methods()[0].' '.$route->uri())
            ->values()
            ->all();

        $this->assertSame([], $unprotected);
    }

    public function test_guests_are_sent_to_login(): void
    {
        foreach ($this->endpoints() as [$method, $uri]) {
            $this->{$method}($uri)->assertRedirect('/login');
        }
    }

    public function test_strangers_and_pending_invitees_are_forbidden_everywhere_even_with_an_invalid_body(): void
    {
        foreach ([$this->userWith(null), $this->userWith(Role::Engineer, accepted: false)] as $user) {
            foreach ($this->endpoints() as [$method, $uri]) {
                $this->actingAs($user)->{$method}($uri, [])->assertForbidden();
            }
        }
    }

    public function test_each_role_is_forbidden_below_the_role_an_endpoint_needs(): void
    {
        $order = ['factory_worker', 'supervisor', 'engineer', 'owner'];

        foreach (array_slice($order, 0, 3) as $index => $role) {
            $user = $this->userWith(Role::from($role));

            foreach ($this->endpoints() as [$method, $uri, $needed]) {
                if (array_search($needed, $order, true) > $index) {
                    $this->actingAs($user)->{$method}($uri, [])->assertForbidden();
                }
            }
        }
    }

    public function test_a_member_may_leave_but_not_remove_or_change_others_or_the_owner(): void
    {
        $worker = $this->userWith(Role::FactoryWorker);
        $owner = $this->userWith(Role::Owner);
        $base = "/factories/{$this->factory->id}/members";

        $this->actingAs($worker)->delete("{$base}/{$this->member->id}")->assertForbidden();
        $this->actingAs($worker)->delete("{$base}/{$owner->id}")->assertForbidden();
        $this->actingAs($this->member)->delete("{$base}/{$owner->id}")->assertForbidden();
        $this->actingAs($this->member)->patch("{$base}/{$owner->id}", ['role' => 'engineer'])->assertForbidden();
        $this->actingAs($this->member)->patch("{$base}/{$this->member->id}", ['role' => 'owner'])->assertForbidden();
        $this->actingAs($worker)->delete("{$base}/{$worker->id}")->assertRedirect('/factories');
    }
}
