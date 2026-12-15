<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register()
    {
        $response = $this->post('/register', [
            'username' => 'testuser',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('factories.index', absolute: false));
    }

    public function test_an_email_with_capitals_is_stored_in_lowercase_and_can_log_in()
    {
        $this->post('/register', [
            'username' => 'testuser',
            'email' => 'Test@Example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertSessionHasNoErrors();
        $this->post('/logout');

        $this->post('/login', ['email' => 'TEST@example.com', 'password' => 'password']);

        $this->assertAuthenticatedAs(User::firstWhere('email', 'test@example.com'));
    }

    public function test_registration_is_rate_limited()
    {
        foreach (range(1, 6) as $attempt) {
            $this->post('/register', ['username' => 'Bot', 'email' => 'not-an-email'])->assertSessionHasErrors('email');
        }

        $this->post('/register', ['username' => 'Bot', 'email' => 'not-an-email'])->assertTooManyRequests();
    }
}
