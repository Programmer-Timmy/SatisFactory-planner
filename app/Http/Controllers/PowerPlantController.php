<?php

namespace App\Http\Controllers;

use App\Models\Factory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PowerPlantController extends Controller
{
    public function update(Request $request, Factory $factory): RedirectResponse
    {
        $this->authorize('update', $factory);

        $plants = $request->validate([
            'plants' => ['array'],
            'plants.*.building_id' => ['required', 'exists:buildings,id'],
            'plants.*.count' => ['required', 'integer', 'min:1', 'max:100000'],
            'plants.*.clock_speed' => ['required', 'numeric', 'min:1', 'max:250'],
            'plants.*.fueled' => ['boolean'],
        ])['plants'] ?? [];

        DB::transaction(function () use ($factory, $plants) {
            $factory->powerPlants()->delete();
            $factory->powerPlants()->createMany($plants);
        });

        return back();
    }
}
