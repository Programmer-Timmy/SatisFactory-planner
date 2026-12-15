<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\ChangelogController;
use App\Http\Controllers\Controller;
use App\Mail\SiteUpdate;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class SiteSettingController extends Controller
{
    public function edit(Request $request): Response
    {
        $release = ChangelogController::releases()[0];

        return Inertia::render('admin/settings', [
            'settings' => SiteSetting::current()->only('maintenance', 'allowed_ips'),
            'your_ip' => $request->ip(),
            'status' => $request->session()->get('status'),
            'queue' => ['waiting' => DB::table('jobs')->count(), 'failed' => DB::table('failed_jobs')->count()],
            'release' => ['version' => $release['version'], 'date' => $release['date']],
            'recipients' => User::where('wants_updates', true)->whereNotNull('email_verified_at')->count(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        SiteSetting::current()->update($request->validate([
            'maintenance' => ['required', 'boolean'],
            'allowed_ips' => ['nullable', 'string', 'max:1000'],
        ]));

        return back();
    }

    public function sendUpdate(): RedirectResponse
    {
        $release = ChangelogController::releases()[0];

        $recipients = User::where('wants_updates', true)->whereNotNull('email_verified_at')->get();
        $recipients->each(fn (User $user) => Mail::to($user)->queue(new SiteUpdate($release, $user)));

        return back()->with('status', "Queued {$recipients->count()} update mails for version {$release['version']}.");
    }
}
