<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirect;
use Throwable;

class GoogleController extends Controller
{
    public function redirect(): SymfonyRedirect
    {
        return Socialite::driver('google')->redirect();
    }

    public function callback(): RedirectResponse
    {
        try {
            $google = Socialite::driver('google')->user();
        } catch (Throwable $e) {
            if (! $e instanceof InvalidStateException) {
                report($e);
            }

            return to_route('login')->withErrors(['google' => 'Google sign-in failed. Please try again.']);
        }
        if (! ($google->user['email_verified'] ?? false)) {
            return to_route('login')->withErrors(['google' => 'Google has not verified this email address.']);
        }
        $email = Str::lower($google->getEmail());

        $user = User::firstWhere('google_id', $google->getId());
        $linkedByEmail = ! $user;
        $user ??= User::firstWhere('email', $email);

        if (! $user) {
            $base = Str::limit(Str::slug($google->getNickname() ?: $google->getName(), '_') ?: 'player', 38, '');
            $username = $base;
            for ($i = 2; User::where('username', $username)->exists(); $i++) {
                $username = $base.$i;
            }
            $user = User::create(['username' => $username, 'email' => $email])->forceFill(['email_verified_at' => now()]);
        } elseif ($linkedByEmail && $user->email_verified_at === null) {
            $user->forceFill(['password' => null, 'remember_token' => Str::random(60), 'email_verified_at' => now()]);
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        $user->forceFill(['google_id' => $google->getId()])->save();

        Auth::login($user, remember: true);

        return redirect()->intended(route('factories.index', absolute: false));
    }
}
