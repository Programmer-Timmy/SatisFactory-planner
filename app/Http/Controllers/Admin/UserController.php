<?php

namespace App\Http\Controllers\Admin;

use App\Actions\DeleteUser;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Admin\PerDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $search = (string) $request->query('search');
        $filter = in_array($request->query('filter'), ['admins', 'unverified', 'updates'], true) ? $request->query('filter') : 'all';
        $days = PerDay::days($request->query('days'));

        return Inertia::render('admin/users', [
            'status' => $request->session()->get('status'),
            'search' => $search,
            'filter' => $filter,
            'days' => $days,
            'totals' => [
                'users' => User::count(),
                'admins' => User::where('is_admin', true)->count(),
                'unverified' => User::whereNull('email_verified_at')->count(),
                'updates' => User::where('wants_updates', true)->count(),
            ],
            'chart' => PerDay::count(User::query(), $days, ['count(*)']),
            'users' => User::query()
                ->when($search, fn ($query) => $query->where(fn ($query) => $query->where('username', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")))
                ->when($filter === 'admins', fn ($query) => $query->where('is_admin', true))
                ->when($filter === 'unverified', fn ($query) => $query->whereNull('email_verified_at'))
                ->when($filter === 'updates', fn ($query) => $query->where('wants_updates', true))
                ->withCount('factories')
                ->withMax(['loginAttempts as last_login' => fn ($query) => $query->where('successful', true)], 'created_at')
                ->orderBy('username')
                ->paginate(25)
                ->withQueryString()
                ->through(fn (User $user) => [
                    'id' => $user->id,
                    'username' => $user->username,
                    'email' => $user->email,
                    'is_admin' => $user->is_admin,
                    'verified' => $user->email_verified_at !== null,
                    'factories' => $user->factories_count,
                    'created_at' => $user->created_at,
                    'last_login' => $user->last_login,
                ]),
        ]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        abort_if($user->is($request->user()), 403);

        $user->forceFill($request->validate(['is_admin' => ['required', 'boolean']]))->save();

        return back();
    }

    public function resetPassword(User $user): RedirectResponse
    {
        $sent = Password::sendResetLink(['email' => $user->email]) === Password::RESET_LINK_SENT;

        return back()->with('status', $sent ? "Password reset link sent to {$user->username}." : "A reset link was sent to {$user->username} a moment ago. Try again soon.");
    }

    public function destroy(Request $request, DeleteUser $delete, User $user): RedirectResponse
    {
        abort_if($user->is($request->user()), 403);

        $delete->handle($user);

        return back();
    }
}
