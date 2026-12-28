<?php

namespace App\Http\Controllers;

use App\Actions\ApplyLineChanges;
use App\Actions\SaveProductionLine;
use App\Http\Requests\ApplyLineChangesRequest;
use App\Http\Requests\SaveFactoryRequest;
use App\Http\Requests\SaveProductionLineRequest;
use App\Models\Factory;
use App\Models\ProductionLine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Inertia\Inertia;
use Inertia\Response;

class ProductionLineController extends Controller
{
    public function store(SaveFactoryRequest $request, Factory $factory): RedirectResponse
    {
        $line = $factory->lines()->create($request->validated() + ['position' => $factory->lines()->count()]);

        return to_route('factories.lines.show', [$factory, $line]);
    }

    public function show(Request $request, Factory $factory, ProductionLine $line): Response|JsonResponse
    {
        if ($request->wantsJson()) {
            return response()->json($this->lineProps($factory, $line));
        }

        return Inertia::render('lines/show', [
            'factory' => ['id' => $factory->id, 'name' => $factory->name],
            'role' => $factory->roleOf($request->user())->value,
        ] + $this->lineProps($factory, $line));
    }

    public function update(SaveProductionLineRequest $request, SaveProductionLine $save, Factory $factory, ProductionLine $line): RedirectResponse
    {
        if (! $save->handle($line, $request->validated())) {
            return back()->withErrors(['updated_at' => 'Someone else saved this line in the meantime. Reload the page to see their changes.']);
        }

        $this->signal($line, 'LineSaved');

        return back();
    }

    public function changes(ApplyLineChangesRequest $request, ApplyLineChanges $apply, Factory $factory, ProductionLine $line): JsonResponse
    {
        $result = $apply->handle($line, $request->validated());
        $this->signal($line, 'LineSaved');

        return response()->json($result + $this->lineProps($factory, $line->refresh()));
    }

    public function destroy(Factory $factory, ProductionLine $line): RedirectResponse
    {
        $line->delete();
        $this->signal($line, 'LineDeleted');

        return to_route('factories.show', $factory);
    }

    private function lineProps(Factory $factory, ProductionLine $line): array
    {
        return [
            'line' => $line->load(['goals', 'steps', 'extraPower', 'extractors', 'imports']),
            'otherLines' => $factory->lines()->whereKeyNot($line->id)->withDetails()->get(),
        ];
    }

    private function signal(ProductionLine $line, string $event): void
    {
        if (config('broadcasting.default') === 'reverb') {
            rescue(fn () => Broadcast::presence("factories.{$line->factory_id}.lines.{$line->id}")->as($event)->toOthers()->sendNow());
        }
    }
}
