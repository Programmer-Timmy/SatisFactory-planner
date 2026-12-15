<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_page_is_displayed()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->get('/settings/profile');

        $response->assertOk();
    }

    public function test_profile_information_can_be_updated()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->patch('/settings/profile', [
                'username' => 'testuser',
                'email' => 'test@example.com',
                'wants_updates' => true,
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/settings/profile');

        $user->refresh();

        $this->assertSame('testuser', $user->username);
        $this->assertSame('test@example.com', $user->email);
        $this->assertNull($user->email_verified_at);
    }

    public function test_email_verification_status_is_unchanged_when_the_email_address_is_unchanged()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->patch('/settings/profile', [
                'username' => 'testuser',
                'email' => $user->email,
                'wants_updates' => false,
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/settings/profile');

        $this->assertNotNull($user->refresh()->email_verified_at);
    }

    public function test_user_can_delete_their_account()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->delete('/settings/profile', [
                'password' => 'password',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/');

        $this->assertGuest();
        $this->assertNull($user->fresh());
    }

    public function test_correct_password_must_be_provided_to_delete_account()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->from('/settings/profile')
            ->delete('/settings/profile', [
                'password' => 'wrong-password',
            ]);

        $response
            ->assertSessionHasErrors('password')
            ->assertRedirect('/settings/profile');

        $this->assertNotNull($user->fresh());
    }

    public function test_updates_by_mail_can_be_switched_on(): void
    {
        $user = User::factory()->create(['wants_updates' => false]);

        $this->actingAs($user)->patch('/settings/profile', ['username' => $user->username, 'email' => $user->email, 'wants_updates' => true])->assertSessionHasNoErrors();

        $this->assertTrue($user->fresh()->wants_updates);
    }

    public function test_an_account_without_a_password_deletes_with_its_email_address(): void
    {
        $user = User::factory()->create(['password' => null]);

        $this->actingAs($user)->delete('/settings/profile', ['email' => 'wrong@example.com'])->assertSessionHasErrors('email');
        $this->assertNotNull($user->fresh());

        $this->actingAs($user)->delete('/settings/profile', ['email' => $user->email])->assertRedirect('/');
        $this->assertNull($user->fresh());
    }

    public function test_an_account_without_a_password_can_set_one(): void
    {
        $user = User::factory()->create(['password' => null]);

        $this->actingAs($user)->put('/settings/password', ['password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])->assertSessionHasNoErrors();

        $this->assertTrue(Hash::check('new-password-1', $user->fresh()->password));
    }
}
