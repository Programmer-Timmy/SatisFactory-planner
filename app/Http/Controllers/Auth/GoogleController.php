<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirect;

class GoogleController extends Controller
{
    public function redirect(): SymfonyRedirect
    {
        return Socialite::driver('google')->redirect();
    }

    public function callback(): RedirectResponse
    {
        $google = Socialite::driver('google')->user();

        $user = User::firstWhere('google_id', $google->getId()) ?? User::firstWhere('email', $google->getEmail());

        if (! $user) {
            $user = User::create(['name' => $google->getName(), 'email' => $google->getEmail()]);
        } elseif ($user->email_verified_at === null) {
            $user->password = null;
        }

        $user->forceFill(['google_id' => $google->getId(), 'email_verified_at' => $user->email_verified_at ?? now()])->save();

        Auth::login($user, remember: true);

        return redirect()->intended(route('factories.index', absolute: false));
    }
}
