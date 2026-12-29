<?php

namespace App\Providers;

use App\Models\LoginAttempt;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $attempt = fn (string $email, bool $successful, ?int $userId) => LoginAttempt::create([
            'user_id' => $userId,
            'email' => $email,
            'successful' => $successful,
            'ip_address' => request()->ip(),
        ]);

        $byUserOrIp = fn (Request $request) => $request->user()?->id ?? $request->ip();
        RateLimiter::for('register', fn (Request $request) => Limit::perMinute(6)->by($request->ip()));
        RateLimiter::for('password-reset', fn (Request $request) => Limit::perMinute(6)->by($request->ip()));
        RateLimiter::for('profile', fn (Request $request) => Limit::perMinute(10)->by($byUserOrIp($request)));
        RateLimiter::for('invite', fn (Request $request) => Limit::perMinute(10)->by($byUserOrIp($request)));
        RateLimiter::for('suggest-link', fn (Request $request) => Limit::perMinute(5)->by($byUserOrIp($request)));
        RateLimiter::for('admin-reset', fn (Request $request) => Limit::perMinute(20)->by($request->user()->id));
        RateLimiter::for('update-mail', fn (Request $request) => Limit::perMinutes(5, 1)->by($byUserOrIp($request)));

        Event::listen(Login::class, fn (Login $event) => $attempt($event->user->email, true, $event->user->id));
        Event::listen(Failed::class, fn (Failed $event) => $attempt($event->credentials['email'] ?? '', false, $event->user?->id));
    }
}
