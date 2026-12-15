<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Contracts\Factory;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class GoogleLoginTest extends TestCase
{
    use RefreshDatabase;

    private function fakeGoogle(string $email, bool $verified = true): void
    {
        $google = (new SocialiteUser)->map(['id' => 'g-1', 'name' => 'Pioneer', 'email' => $email])->setRaw(['email_verified' => $verified]);
        $driver = Mockery::mock();
        $driver->shouldReceive('user')->andReturn($google);
        $this->instance(Factory::class, Mockery::mock(Factory::class, fn ($mock) => $mock->shouldReceive('driver')->with('google')->andReturn($driver)));
    }

    public function test_a_failed_google_callback_returns_to_login(): void
    {
        $driver = Mockery::mock();
        $driver->shouldReceive('user')->andThrow(new InvalidStateException);
        $this->instance(Factory::class, Mockery::mock(Factory::class, fn ($mock) => $mock->shouldReceive('driver')->with('google')->andReturn($driver)));

        $this->get('/auth/google/callback')->assertRedirect(route('login'))->assertSessionHasErrors('google');
        $this->assertGuest();
    }

    public function test_an_email_address_google_has_not_verified_is_refused(): void
    {
        User::factory()->unverified()->create(['email' => 'victim@example.com']);
        $this->fakeGoogle('victim@example.com', verified: false);

        $this->get('/auth/google/callback')->assertRedirect(route('login'))->assertSessionHasErrors('google');

        $this->assertGuest();
        $this->assertNull(User::firstWhere('email', 'victim@example.com')->google_id);
    }

    public function test_a_new_google_user_is_created_verified_and_logged_in(): void
    {
        $this->fakeGoogle('new@example.com');

        $this->get('/auth/google/callback')->assertRedirect(route('factories.index', absolute: false));

        $user = User::firstWhere('email', 'new@example.com');
        $this->assertAuthenticatedAs($user);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_an_existing_account_is_linked_by_email(): void
    {
        $existing = User::factory()->create(['email' => 'old@example.com']);
        $this->fakeGoogle('old@example.com');

        $this->get('/auth/google/callback');

        $this->assertSame('g-1', $existing->fresh()->google_id);
        $this->assertSame(1, User::count());
    }

    public function test_linking_an_unverified_account_removes_its_password(): void
    {
        User::factory()->unverified()->create(['email' => 'victim@example.com']);
        $this->fakeGoogle('victim@example.com');

        $this->get('/auth/google/callback');

        $this->assertNull(User::firstWhere('email', 'victim@example.com')->password);
    }

    public function test_a_linked_account_with_a_changed_unverified_email_stays_unverified(): void
    {
        $user = User::factory()->unverified()->create(['email' => 'changed@example.com', 'google_id' => 'g-1']);
        $this->fakeGoogle('pioneer@gmail.com');

        $this->get('/auth/google/callback');

        $this->assertNull($user->fresh()->email_verified_at);
        $this->assertNotNull($user->fresh()->password);
    }
}
