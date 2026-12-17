<?php

namespace Tests\Feature;

use App\Http\Controllers\ChangelogController;
use App\Mail\SiteUpdate;
use App\Models\ErrorLog;
use App\Models\Factory;
use App\Models\HelpfulLink;
use App\Models\LoginAttempt;
use App\Models\SiteSetting;
use App\Models\User;
use App\Notifications\QueuedResetPassword;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['is_admin' => true]);
    }

    public function test_only_admins_can_open_the_admin_pages(): void
    {
        foreach (['/admin', '/admin/users', '/admin/logins', '/admin/errors', '/admin/settings'] as $url) {
            $this->get($url)->assertRedirect('/login');
        }
        foreach (['/admin', '/admin/users', '/admin/logins', '/admin/errors', '/admin/settings'] as $url) {
            $this->actingAs(User::factory()->create())->get($url)->assertForbidden();
            $this->actingAs($this->admin())->get($url)->assertOk();
        }
    }

    public function test_an_admin_can_make_admins_and_delete_users_but_not_themselves(): void
    {
        $admin = $this->admin();
        $user = User::factory()->create();

        $this->actingAs($admin)->patch("/admin/users/{$user->id}", ['is_admin' => true])->assertRedirect();
        $this->assertTrue($user->fresh()->is_admin);

        $this->actingAs($admin)->patch("/admin/users/{$admin->id}", ['is_admin' => false])->assertForbidden();
        $this->actingAs($admin)->delete("/admin/users/{$admin->id}")->assertForbidden();
        $this->actingAs($admin)->delete("/admin/users/{$user->id}")->assertRedirect();
        $this->assertModelMissing($user);
    }

    public function test_the_admin_charts_count_per_day(): void
    {
        $admin = $this->admin();
        LoginAttempt::create(['email' => 'a', 'successful' => true]);
        LoginAttempt::create(['email' => 'a', 'successful' => false]);
        LoginAttempt::create(['email' => 'a', 'successful' => false, 'created_at' => now()->subDays(2)]);
        ErrorLog::create(['status' => 404, 'url' => '/x']);

        $this->actingAs($admin)->get('/admin?days=7')->assertInertia(fn ($page) => $page
            ->where('days', 7)
            ->has('charts.logins', 7)
            ->where('charts.logins.6.values', [1, 1])
            ->where('charts.logins.4.values', [0, 1])
            ->where('charts.errors.6.values', [1, 0])
            ->where('charts.users.6.values', [1]));
        $this->actingAs($admin)->get('/admin?days=5')->assertInertia(fn ($page) => $page->where('days', 30)->has('charts.users', 30));
    }

    public function test_the_log_pages_summarise_and_filter(): void
    {
        $admin = $this->admin();
        LoginAttempt::create(['email' => 'a@x.test', 'successful' => true, 'user_id' => $admin->id, 'ip_address' => '1.1.1.1']);
        LoginAttempt::create(['email' => 'b@x.test', 'successful' => false, 'ip_address' => '2.2.2.2']);
        LoginAttempt::create(['email' => 'c@x.test', 'successful' => false, 'ip_address' => '2.2.2.2']);
        ErrorLog::create(['status' => 404, 'url' => '/a']);
        ErrorLog::create(['status' => 404, 'url' => '/a']);
        ErrorLog::create(['status' => 403, 'url' => '/b']);

        $this->actingAs($admin)->get('/admin/logins?result=failed')->assertInertia(fn ($page) => $page
            ->where('totals', ['successful' => 1, 'failed' => 2, 'people' => 1])
            ->has('attempts.data', 2)
            ->where('topFailed.0.name', '2.2.2.2')
            ->where('topFailed.0.total', 2));
        $this->actingAs($admin)->get('/admin/logins?search=a@x')->assertInertia(fn ($page) => $page->has('attempts.data', 1));
        $this->actingAs($admin)->get('/admin/errors?status=403')->assertInertia(fn ($page) => $page
            ->where('totals', ['not_found' => 2, 'forbidden' => 1])
            ->has('errors.data', 1)
            ->where('topUrls.0.name', '/b'));
    }

    public function test_the_user_page_filters_and_counts(): void
    {
        $admin = $this->admin();
        User::factory()->create(['email_verified_at' => null]);

        $this->actingAs($admin)->get('/admin/users?filter=unverified')->assertInertia(fn ($page) => $page
            ->where('totals.users', 2)
            ->where('totals.unverified', 1)
            ->has('users.data', 1));
        $this->actingAs($admin)->get('/admin/users?filter=admins')->assertInertia(fn ($page) => $page->has('users.data', 1)->where('users.data.0.last_login', null));
    }

    public function test_the_demo_seeder_fills_the_admin_pages_once(): void
    {
        $this->seed(DemoDataSeeder::class);
        $this->seed(DemoDataSeeder::class);

        $this->assertSame(60, User::where('email', 'like', '%@demo.test')->count());
        $this->assertGreaterThan(0, LoginAttempt::count());
        $this->assertGreaterThan(0, ErrorLog::count());
    }

    public function test_an_admin_can_send_a_password_reset_link(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $this->actingAs($this->admin())->post("/admin/users/{$user->id}/reset-password")->assertRedirect();
        $this->actingAs(User::factory()->create())->post("/admin/users/{$user->id}/reset-password")->assertForbidden();

        Notification::assertSentTo($user, QueuedResetPassword::class);
    }

    public function test_the_user_list_can_be_searched(): void
    {
        User::factory()->create(['username' => 'findable_person']);
        User::factory()->create(['username' => 'someone_else']);

        $this->actingAs($this->admin())->get('/admin/users?search=Findable')
            ->assertInertia(fn ($page) => $page->has('users.data', 1)->where('users.data.0.username', 'findable_person'));
    }

    public function test_logins_and_missing_pages_are_logged(): void
    {
        $user = User::factory()->create();

        $this->post('/login', ['email' => $user->email, 'password' => 'wrong']);
        $this->post('/login', ['email' => $user->email, 'password' => 'password']);
        $this->actingAs($user)->get('/factories/'.Factory::create(['name' => 'Private'])->id)->assertForbidden();
        $this->get('/nowhere')->assertNotFound();

        $this->assertSame([false, true], LoginAttempt::orderBy('id')->pluck('successful')->all());
        $this->assertSame([403, 404], ErrorLog::orderBy('id')->pluck('status')->all());
    }

    public function test_missing_pages_are_logged_at_most_60_times_an_hour_per_address(): void
    {
        for ($i = 0; $i < 61; $i++) {
            $this->get('/nowhere/'.$i);
        }

        $this->assertSame(60, ErrorLog::count());
    }

    public function test_maintenance_mode_only_lets_admins_and_allowed_addresses_in(): void
    {
        $this->actingAs($this->admin())->put('/admin/settings', ['maintenance' => true, 'allowed_ips' => '10.0.0.1, 10.0.0.2'])->assertRedirect();

        $this->assertTrue(SiteSetting::current()->maintenance);
        $this->actingAs($this->admin())->get('/links')->assertOk();
        $this->actingAs(User::factory()->create())->get('/links')->assertStatus(503);
        auth()->logout();
        $this->get('/login')->assertOk();
        $this->get(URL::signedRoute('unsubscribe', User::factory()->create()))->assertOk();
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.2'])->get('/links')->assertOk();
    }

    public function test_the_update_mail_goes_to_verified_users_who_want_it(): void
    {
        Mail::fake();
        User::factory()->create(['wants_updates' => true]);
        User::factory()->create(['wants_updates' => true, 'email_verified_at' => null]);
        User::factory()->create(['wants_updates' => false]);

        $admin = $this->admin();
        $this->actingAs($admin)->post('/admin/update-mail')->assertRedirect();

        Mail::assertQueuedCount(1);
        $this->actingAs($admin)->get('/admin/settings')->assertInertia(fn ($page) => $page->where('status', 'Queued 1 update mails for version '.ChangelogController::releases()[0]['version'].'.'));
        Mail::assertQueued(SiteUpdate::class);
    }

    public function test_the_update_mail_has_a_signed_unsubscribe_link_that_needs_no_login(): void
    {
        $user = User::factory()->create(['wants_updates' => true]);
        $mail = new SiteUpdate(ChangelogController::releases()[0], $user);
        $url = URL::signedRoute('unsubscribe', $user);

        $mail->assertSeeInHtml(e($url), false);
        $this->assertSame("<{$url}>", $mail->headers()->text['List-Unsubscribe']);

        $this->post("/unsubscribe/{$user->id}")->assertForbidden();
        $this->get($url)->assertInertia(fn ($page) => $page->component('unsubscribe')->where('unsubscribed', false));
        $this->post($url)->assertRedirect();

        $this->assertFalse($user->fresh()->wants_updates);
    }

    public function test_the_update_mail_and_link_suggestions_are_limited(): void
    {
        Mail::fake();
        $admin = $this->admin();

        $this->actingAs($admin)->post('/admin/update-mail')->assertRedirect();
        $this->actingAs($admin)->post('/admin/update-mail')->assertStatus(429);

        foreach (range(1, 5) as $i) {
            $this->actingAs($admin)->post('/links', ['name' => "L{$i}", 'url' => "https://l{$i}.example"])->assertRedirect();
        }
        $this->actingAs($admin)->post('/links', ['name' => 'L6', 'url' => 'https://l6.example'])->assertStatus(429);
    }

    public function test_links_are_suggested_and_approved_by_an_admin(): void
    {
        HelpfulLink::create(['name' => 'Wiki', 'url' => 'https://wiki.example', 'approved' => true]);
        $user = User::factory()->create();

        $this->post('/links', ['name' => 'Nope', 'url' => 'https://nope.example'])->assertRedirect('/login');
        $this->actingAs($user)->post('/links', ['name' => 'Map', 'url' => 'https://map.example'])->assertRedirect();
        $this->actingAs($user)->post('/links', ['name' => 'Again', 'url' => 'https://map.example'])->assertSessionHasErrors('url');
        $this->actingAs($user)->post('/links', ['name' => 'Bad', 'url' => 'javascript:alert(1)'])->assertSessionHasErrors('url');

        $link = HelpfulLink::where('name', 'Map')->sole();
        $this->assertFalse($link->approved);
        $this->actingAs($user)->get('/links')->assertInertia(fn ($page) => $page->has('links', 1)->has('pending', 0));
        $this->actingAs($user)->patch("/links/{$link->id}")->assertForbidden();

        $admin = $this->admin();
        $this->actingAs($admin)->get('/links')->assertInertia(fn ($page) => $page->has('pending', 1));
        $this->actingAs($admin)->patch("/links/{$link->id}")->assertRedirect();
        $this->assertTrue($link->fresh()->approved);
        $this->actingAs($admin)->delete("/links/{$link->id}")->assertRedirect();
        $this->assertModelMissing($link);
    }

    public function test_the_changelog_is_public(): void
    {
        $this->get('/changelog')->assertInertia(fn ($page) => $page->component('changelog')->has('releases'));
    }
}
