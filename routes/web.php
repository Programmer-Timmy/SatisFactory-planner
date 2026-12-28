<?php

use App\Enums\Role;
use App\Http\Controllers\Admin\AdminController;
use App\Http\Controllers\Admin\LogController;
use App\Http\Controllers\Admin\SiteSettingController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\ChangelogController;
use App\Http\Controllers\FactoryController;
use App\Http\Controllers\GameDataController;
use App\Http\Controllers\HelpfulLinkController;
use App\Http\Controllers\ItemController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\PowerPlantController;
use App\Http\Controllers\ProductionLineController;
use App\Http\Controllers\UnsubscribeController;
use App\Models\Item;
use App\Services\GameData\GameData;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome')->withViewData([
        'seoTitle' => 'Plan your factories',
        'jsonLd' => [
            '@context' => 'https://schema.org',
            '@type' => 'WebApplication',
            'name' => config('app.name'),
            'url' => route('home'),
            'applicationCategory' => 'GameApplication',
            'operatingSystem' => 'Any',
            'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'EUR'],
        ],
    ]);
})->name('home');

Route::get('game-data', GameDataController::class)->name('game-data');
Route::get('items', [ItemController::class, 'index'])->name('items.index');
Route::get('items/{slug}', [ItemController::class, 'show'])->name('items.show');
Route::get('links', [HelpfulLinkController::class, 'index'])->name('links.index');
Route::get('changelog', ChangelogController::class)->name('changelog');
Route::get('unsubscribe/{user}', [UnsubscribeController::class, 'show'])->middleware('signed')->name('unsubscribe');
Route::post('unsubscribe/{user}', [UnsubscribeController::class, 'store'])->middleware('signed');
Route::get('privacy', fn () => Inertia::render('privacy', ['contact' => config('app.privacy_email'), 'analytics' => (bool) config('services.umami.id')])->withViewData(['seoTitle' => 'Privacy statement', 'seoDescription' => 'How Satisfactory Planner handles your data.']))->name('privacy');

Route::get('robots.txt', fn () => response(
    "User-agent: *\n".collect(['admin', 'factories', 'settings', 'game-data', 'invites', 'unsubscribe', 'login', 'register', 'forgot-password', 'reset-password', 'verify-email', 'confirm-password', 'auth'])->map(fn ($path) => "Disallow: /$path\n")->implode('').'Sitemap: '.route('sitemap')."\n",
    200,
    ['Content-Type' => 'text/plain'],
));
Route::get('sitemap.xml', fn (GameData $gameData) => response()->view('sitemap', ['urls' => array_merge(
    array_map('route', ['home', 'demo', 'items.index', 'links.index', 'changelog', 'privacy']),
    ItemController::pages($gameData)->map(fn ($item) => route('items.show', $item['slug']))->all(),
)], 200, ['Content-Type' => 'application/xml']))->name('sitemap');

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
])->withViewData(['seoTitle' => 'Demo', 'seoDescription' => 'Try the production line planner without an account. Pick a goal and see the machines and power you need.']))->name('demo');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('factories', [FactoryController::class, 'index'])->name('factories.index');
    Route::post('factories', [FactoryController::class, 'store'])->name('factories.store');
    Route::middleware('can:view,factory')->group(function () {
        Route::get('factories/{factory}', [FactoryController::class, 'show'])->name('factories.show');
        Route::patch('factories/{factory}/visibility', [FactoryController::class, 'visibility'])->name('factories.visibility');
    });
    Route::middleware('can:update,factory')->group(function () {
        Route::match(['put', 'patch'], 'factories/{factory}', [FactoryController::class, 'update'])->name('factories.update');
        Route::put('factories/{factory}/power-plants', [PowerPlantController::class, 'update'])->name('factories.power-plants.update');
    });
    Route::delete('factories/{factory}', [FactoryController::class, 'destroy'])->middleware('can:delete,factory')->name('factories.destroy');

    Route::post('factories/{factory}/members', [MemberController::class, 'store'])->middleware('can:invite,factory')->name('factories.members.store');
    Route::patch('factories/{factory}/members/{user}', [MemberController::class, 'update'])->middleware('can:changeRole,factory,user')->name('factories.members.update');
    Route::delete('factories/{factory}/members/{user}', [MemberController::class, 'destroy'])->middleware('can:removeMember,factory,user')->name('factories.members.destroy');
    Route::post('invites/{factory}', [MemberController::class, 'accept'])->name('invites.accept');
    Route::delete('invites/{factory}', [MemberController::class, 'decline'])->name('invites.decline');

    Route::post('links', [HelpfulLinkController::class, 'store'])->middleware('throttle:suggest-link')->name('links.store');

    Route::middleware('admin')->group(function () {
        Route::patch('links/{link}', [HelpfulLinkController::class, 'update'])->name('links.update');
        Route::delete('links/{link}', [HelpfulLinkController::class, 'destroy'])->name('links.destroy');

        Route::prefix('admin')->name('admin.')->group(function () {
            Route::get('/', AdminController::class)->name('index');
            Route::get('users', [UserController::class, 'index'])->name('users.index');
            Route::patch('users/{user}', [UserController::class, 'update'])->name('users.update');
            Route::delete('users/{user}', [UserController::class, 'destroy'])->name('users.destroy');
            Route::post('users/{user}/reset-password', [UserController::class, 'resetPassword'])->middleware('throttle:admin-reset')->name('users.reset-password');
            Route::get('logins', [LogController::class, 'logins'])->name('logins');
            Route::get('errors', [LogController::class, 'errors'])->name('errors');
            Route::get('settings', [SiteSettingController::class, 'edit'])->name('settings.edit');
            Route::put('settings', [SiteSettingController::class, 'update'])->name('settings.update');
            Route::post('update-mail', [SiteSettingController::class, 'sendUpdate'])->middleware('throttle:update-mail')->name('update-mail');
        });
    });

    Route::scopeBindings()->group(function () {
        Route::get('factories/{factory}/lines/{line}', [ProductionLineController::class, 'show'])->middleware('can:view,factory')->name('factories.lines.show');
        Route::middleware('can:update,factory')->group(function () {
            Route::post('factories/{factory}/lines', [ProductionLineController::class, 'store'])->name('factories.lines.store');
            Route::match(['put', 'patch'], 'factories/{factory}/lines/{line}', [ProductionLineController::class, 'update'])->name('factories.lines.update');
            Route::patch('factories/{factory}/lines/{line}/changes', [ProductionLineController::class, 'changes'])->name('factories.lines.changes');
            Route::delete('factories/{factory}/lines/{line}', [ProductionLineController::class, 'destroy'])->name('factories.lines.destroy');
        });
    });
});

Route::permanentRedirect('game_saves', '/factories');
Route::get('game_save', fn () => redirect(request()->integer('id') ? '/factories/'.request()->integer('id') : '/factories', 301));
Route::permanentRedirect('game_save/{factory}', '/factories/{factory}');
Route::permanentRedirect('game_save/{factory}/production_line/{line}', '/factories/{factory}/lines/{line}');
Route::permanentRedirect('game_save/{factory}/dedicated_server', '/factories/{factory}');
Route::permanentRedirect('helpfulLinks', '/links');
Route::permanentRedirect('account', '/settings/profile');
Route::permanentRedirect('home', '/');
Route::permanentRedirect('unsubscribe', '/settings/profile');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';

Route::fallback(fn () => abort(404));
