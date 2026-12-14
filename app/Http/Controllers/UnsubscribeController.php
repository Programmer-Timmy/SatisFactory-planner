<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class UnsubscribeController extends Controller
{
    public function show(User $user): Response
    {
        return Inertia::render('unsubscribe', ['unsubscribed' => ! $user->wants_updates]);
    }

    public function store(User $user): RedirectResponse
    {
        $user->update(['wants_updates' => false]);

        return back();
    }
}
