<?php

use App\Http\Controllers\FactoryController;
use App\Http\Controllers\GameDataController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\PowerPlantController;
use App\Http\Controllers\ProductionLineController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::get('game-data', GameDataController::class)->name('game-data');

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
