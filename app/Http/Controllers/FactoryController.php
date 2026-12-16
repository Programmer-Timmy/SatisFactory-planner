<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\FactoryVisibilityRequest;
use App\Http\Requests\SaveFactoryRequest;
use App\Http\Resources\FactoryInviteResource;
use App\Http\Resources\FactoryMemberResource;
use App\Http\Resources\FactoryOverviewResource;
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

        $accepted = $memberships->whereNotNull('pivot.accepted_at');

        return Inertia::render('factories/index', [
            'factories' => $accepted->whereNull('pivot.hidden_at')->values()
                ->map(fn (Factory $factory) => (new FactoryOverviewResource($factory, $inviters))->resolve()),
            'hidden' => $accepted->whereNotNull('pivot.hidden_at')->values()
                ->map(fn (Factory $factory) => ['id' => $factory->id, 'name' => $factory->name]),
            'invites' => $memberships->whereNull('pivot.accepted_at')->values()
                ->map(fn (Factory $factory) => (new FactoryInviteResource($factory, $inviters))->resolve()),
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
            'members' => FactoryMemberResource::collection(
                $factory->members->filter(fn ($member) => $canInvite || $member->pivot->accepted_at)->values()
            )->resolve(),
            'powerPlants' => $factory->powerPlants()->get(['id', 'building_id', 'count', 'clock_speed', 'fueled']),
            'lines' => $factory->lines()->withDetails()->get(),
        ]);
    }

    public function visibility(FactoryVisibilityRequest $request, Factory $factory): RedirectResponse
    {
        $this->authorize('view', $factory);

        $hidden = $request->boolean('hidden');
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
