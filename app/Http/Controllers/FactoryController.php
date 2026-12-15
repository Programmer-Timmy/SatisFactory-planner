<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\SaveFactoryRequest;
use App\Models\Factory;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FactoryController extends Controller
{
    public function index(Request $request): Response
    {
        $memberships = $request->user()->factories()
            ->with(['lines.goals', 'lines.steps', 'lines.extraPower', 'lines.extractors', 'powerPlants', 'members'])
            ->get();
        $inviters = User::whereIn('id', $memberships->pluck('pivot.invited_by')->filter())->pluck('username', 'id');

        return Inertia::render('factories/index', [
            'factories' => $memberships->whereNotNull('pivot.accepted_at')->whereNull('pivot.hidden_at')->values()
                ->map(fn (Factory $factory) => [
                    'id' => $factory->id,
                    'name' => $factory->name,
                    'role' => $factory->pivot->role,
                    'shared_by' => $inviters[$factory->pivot->invited_by] ?? null,
                    'edited_at' => $factory->lines->pluck('updated_at')->push($factory->updated_at)->max(),
                    'members' => $factory->members->whereNotNull('pivot.accepted_at')->pluck('username')->values(),
                    'power_plants' => $factory->powerPlants,
                    'lines' => $factory->lines,
                ]),
            'hidden' => $memberships->whereNotNull('pivot.accepted_at')->whereNotNull('pivot.hidden_at')->values()
                ->map(fn (Factory $factory) => ['id' => $factory->id, 'name' => $factory->name]),
            'invites' => $memberships->whereNull('pivot.accepted_at')->values()
                ->map(fn (Factory $factory) => [
                    'id' => $factory->id,
                    'name' => $factory->name,
                    'role' => $factory->pivot->role,
                    'invited_by' => $inviters[$factory->pivot->invited_by] ?? null,
                ]),
        ]);
    }

    public function store(SaveFactoryRequest $request): RedirectResponse
    {
        $factory = Factory::create($request->validated());
        $factory->members()->attach($request->user(), ['role' => Role::Owner->value, 'accepted_at' => now()]);

        return to_route('factories.show', $factory);
    }

    public function show(Request $request, Factory $factory): Response
    {
        $this->authorize('view', $factory);

        $factory->members()->updateExistingPivot($request->user(), ['last_visited_at' => now()]);
        $canInvite = $request->user()->can('invite', $factory);

        return Inertia::render('factories/show', [
            'factory' => [
                'id' => $factory->id,
                'name' => $factory->name,
                'hidden' => $factory->members->firstWhere('id', $request->user()->id)->pivot->hidden_at !== null,
            ],
            'role' => $factory->roleOf($request->user())->value,
            'members' => $factory->members->filter(fn ($member) => $canInvite || $member->pivot->accepted_at)->values()->map(fn ($member) => [
                'id' => $member->id,
                'name' => $member->username,
                'role' => $member->pivot->role,
                'accepted' => $member->pivot->accepted_at !== null,
            ]),
            'powerPlants' => $factory->powerPlants()->get(['id', 'building_id', 'count', 'clock_speed', 'fueled']),
            'lines' => $factory->lines()->with(['goals', 'steps', 'extraPower', 'extractors', 'imports'])->get(),
        ]);
    }

    public function visibility(Request $request, Factory $factory): RedirectResponse
    {
        $this->authorize('view', $factory);

        $hidden = $request->validate(['hidden' => ['required', 'boolean']])['hidden'];
        $factory->members()->updateExistingPivot($request->user(), ['hidden_at' => $hidden ? now() : null]);

        return $hidden ? to_route('factories.index') : back();
    }

    public function update(SaveFactoryRequest $request, Factory $factory): RedirectResponse
    {
        $this->authorize('update', $factory);
        $factory->update($request->validated());

        return back();
    }

    public function destroy(Factory $factory): RedirectResponse
    {
        $this->authorize('delete', $factory);
        $factory->delete();

        return to_route('factories.index');
    }
}
