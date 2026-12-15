<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\InviteMemberRequest;
use App\Models\Factory;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MemberController extends Controller
{
    public function store(InviteMemberRequest $request, Factory $factory): RedirectResponse
    {
        $this->authorize('invite', $factory);

        $invitee = User::where('email', $request->email)->firstOrFail();
        $already = fn () => back()->withErrors(['email' => 'This user is already a member or invited.']);
        if ($factory->members()->whereKey($invitee->id)->exists()) {
            return $already();
        }
        try {
            $factory->members()->attach($invitee->id, ['role' => $request->role, 'invited_by' => $request->user()->id]);
        } catch (UniqueConstraintViolationException) {
            return $already();
        }

        return back();
    }

    public function update(Request $request, Factory $factory, User $user): RedirectResponse
    {
        $this->authorize('invite', $factory);
        abort_if($user->is($request->user()) || $factory->roleOf($user) === Role::Owner, 403);

        $data = $request->validate(['role' => ['required', Rule::enum(Role::class)->except([Role::Owner])]]);
        $factory->members()->updateExistingPivot($user, $data);

        return back();
    }

    public function destroy(Request $request, Factory $factory, User $user): RedirectResponse
    {
        abort_unless($user->is($request->user()) || $request->user()->can('invite', $factory), 403);
        abort_if($factory->roleOf($user) === Role::Owner, 403);

        $factory->members()->detach($user);

        return $user->is($request->user()) ? to_route('factories.index') : back();
    }

    public function accept(Request $request, Factory $factory): RedirectResponse
    {
        $updated = $factory->members()->wherePivotNull('accepted_at')->updateExistingPivot($request->user(), ['accepted_at' => now()]);
        abort_unless($updated, 404);

        return to_route('factories.show', $factory);
    }

    public function decline(Request $request, Factory $factory): RedirectResponse
    {
        $removed = $factory->members()->wherePivotNull('accepted_at')->detach($request->user());
        abort_unless($removed, 404);

        return to_route('factories.index');
    }
}
