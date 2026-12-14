<?php

namespace App\Http\Controllers;

use App\Actions\SaveProductionLine;
use App\Http\Requests\SaveFactoryRequest;
use App\Http\Requests\SaveProductionLineRequest;
use App\Models\Factory;
use App\Models\ProductionLine;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductionLineController extends Controller
{
    public function store(SaveFactoryRequest $request, Factory $factory): RedirectResponse
    {
        $this->authorize('update', $factory);

        $line = $factory->lines()->create($request->validated() + ['position' => $factory->lines()->count()]);

        return to_route('factories.lines.show', [$factory, $line]);
    }

    public function show(Request $request, Factory $factory, ProductionLine $line): Response
    {
        $this->authorize('view', $factory);

        return Inertia::render('lines/show', [
            'factory' => ['id' => $factory->id, 'name' => $factory->name],
            'role' => $factory->roleOf($request->user())->value,
            'line' => $line->load(['goals', 'steps', 'extraPower', 'extractors', 'imports']),
            'otherLines' => $factory->lines()->whereKeyNot($line->id)->with(['goals', 'steps', 'extraPower', 'extractors', 'imports'])->get(),
        ]);
    }

    public function update(SaveProductionLineRequest $request, SaveProductionLine $save, Factory $factory, ProductionLine $line): RedirectResponse
    {
        $this->authorize('update', $factory);
        if ($request->filled('updated_at') && ! $line->updated_at->equalTo($request->date('updated_at'))) {
            return back()->withErrors(['updated_at' => 'Someone else changed this line.']);
        }
        $save->handle($line, $request->validated());

        return back();
    }

    public function destroy(Factory $factory, ProductionLine $line): RedirectResponse
    {
        $this->authorize('update', $factory);
        $line->delete();

        return to_route('factories.show', $factory);
    }
}
