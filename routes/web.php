<?php

use App\Enums\Role;
use App\Http\Controllers\FactoryController;
use App\Http\Controllers\GameDataController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\PowerPlantController;
use App\Http\Controllers\ProductionLineController;
use App\Models\Factory;
use App\Models\Item;
use App\Models\ProductionLine;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::get('game-data', GameDataController::class)->name('game-data');
Route::get('privacy', fn () => Inertia::render('privacy', ['contact' => config('app.privacy_email')]))->name('privacy');

Route::get('demo', fn () => Inertia::render('lines/show', [
    'factory' => ['id' => 0, 'name' => 'Demo'],
    'role' => Role::Owner->value,
    'line' => [
        'id' => 0,
        'name' => 'My first line',
        'is_active' => true,
        'goals' => Item::where('class_name', 'Desc_IronPlateReinforced_C')->pluck('id')->map(fn ($id) => ['item_id' => $id, 'rate' => 10]),
        'steps' => [],
        'extra_power' => [],
        'extractors' => [],
        'imports' => [],
    ],
    'otherLines' => [],
    'demo' => true,
]))->name('demo');

Route::permanentRedirect('game_saves', 'factories');
Route::permanentRedirect('home', '/');
Route::permanentRedirect('account', 'settings/profile');
Route::get('game_save', fn () => redirect(request()->integer('id') ? 'game_save/'.request()->integer('id') : 'factories', 301));
Route::get('game_save/{factory:legacy_id}/{page?}', fn (Factory $factory) => to_route('factories.show', $factory, 301))
    ->whereIn('page', ['dedicated_server'])
    ->missing(fn () => redirect('factories'));
Route::get('game_save/{factory:legacy_id}/production_line/{line:legacy_id}', fn (Factory $factory, ProductionLine $line) => to_route('factories.lines.show', [$factory, $line], 301))
    ->scopeBindings()
    ->missing(fn () => redirect('factories'));

Route::middleware(['auth'])->group(function () {
    Route::resource('factories', FactoryController::class)->except(['create', 'edit']);
    Route::put('factories/{factory}/power-plants', [PowerPlantController::class, 'update'])->name('factories.power-plants.update');

    Route::post('factories/{factory}/members', [MemberController::class, 'store'])->name('factories.members.store');
    Route::patch('factories/{factory}/members/{user}', [MemberController::class, 'update'])->name('factories.members.update');
    Route::delete('factories/{factory}/members/{user}', [MemberController::class, 'destroy'])->name('factories.members.destroy');
    Route::post('invites/{factory}', [MemberController::class, 'accept'])->name('invites.accept');
    Route::delete('invites/{factory}', [MemberController::class, 'decline'])->name('invites.decline');

    Route::scopeBindings()->group(function () {
        Route::resource('factories.lines', ProductionLineController::class)->except(['index', 'create', 'edit']);
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
