<?php

namespace App\Http\Controllers;

use App\Services\GameData\GameData;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ItemController extends Controller
{
    public static function pages(GameData $gameData): Collection
    {
        $data = $gameData->all();
        $used = collect($data['recipes'])->flatMap(fn ($recipe) => array_merge(array_column($recipe['ingredients'], 'item_id'), array_column($recipe['products'], 'item_id')))->flip();

        return collect($data['items'])
            ->filter(fn ($item) => $used->has($item['id']))
            ->map(fn ($item) => ['name' => $item['name'], 'class_name' => $item['class_name'], 'slug' => Str::slug($item['name']), 'id' => $item['id']])
            ->unique('slug')
            ->values();
    }

    public function index(GameData $gameData): Response
    {
        return Inertia::render('items/index', ['items' => self::pages($gameData)->map(fn ($item) => Arr::only($item, ['name', 'class_name', 'slug']))])
            ->withViewData(['seoTitle' => 'Items and recipes', 'seoDescription' => 'Every Satisfactory item with the recipes that make it and the recipes that use it, with machine, power and rates per minute.']);
    }

    public function show(GameData $gameData, string $slug): Response
    {
        $pages = self::pages($gameData)->keyBy('id');
        $item = $pages->firstWhere('slug', $slug) ?? abort(404);
        $data = $gameData->all();
        $buildings = collect($data['buildings'])->keyBy('id');
        $line = fn ($line) => ($pages[$line['item_id']] ?? ['name' => 'Unknown', 'class_name' => '', 'slug' => null]) + ['rate' => $line['rate']];
        $recipes = collect($data['recipes'])->map(fn ($recipe) => [
            'name' => $recipe['name'],
            'is_alternate' => $recipe['is_alternate'],
            'building' => $buildings[$recipe['building_id']]['name'],
            'building_class' => $buildings[$recipe['building_id']]['class_name'],
            'power_used' => $recipe['power_used'] ?? (float) $buildings[$recipe['building_id']]['power_used'],
            'ingredients' => array_map($line, $recipe['ingredients']),
            'products' => array_map($line, $recipe['products']),
        ]);
        $contains = fn (string $side) => fn ($recipe) => collect($recipe[$side])->contains('slug', $slug);
        $madeBy = $recipes->filter($contains('products'))->sortBy('is_alternate')->values();
        $usedIn = $recipes->filter($contains('ingredients'))->sortBy('is_alternate')->values();

        $extractor = $buildings->filter(fn ($building) => in_array($item['class_name'], $building['extracts']))->sortBy(fn ($building) => count($building['extracts']))->first();
        $mined = $buildings->filter(fn ($building) => $building['extraction_rate'] > 0 && in_array($item['class_name'], $building['extracts']))
            ->sortBy('extraction_rate')->map(fn ($building) => ['building' => $building['name'], 'building_class' => $building['class_name'], 'rate' => (float) $building['extraction_rate'], 'power_used' => (float) $building['power_used']])->values();
        $details = Arr::only(collect($data['items'])->firstWhere('id', $item['id']), ['form', 'description', 'stack_size', 'sink_points', 'energy']);

        return Inertia::render('items/show', ['item' => $item + $details, 'madeBy' => $madeBy, 'usedIn' => $usedIn, 'mined' => $mined])
            ->withViewData(['seoTitle' => "{$item['name']}: recipes and rates", 'seoDescription' => $this->description($item['name'], $details['description'], $extractor['name'] ?? null, $madeBy, $usedIn), 'seoImage' => asset('images/items/'.strtolower(str_replace('_', '-', $item['class_name'])).'_64.png'), 'jsonLd' => $this->breadcrumbs($item)]);
    }

    private function breadcrumbs(array $item): array
    {
        $trail = [['Home', route('home')], ['Items', route('items.index')], [$item['name'], route('items.show', $item['slug'])]];

        return [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => collect($trail)->map(fn ($crumb, $index) => ['@type' => 'ListItem', 'position' => $index + 1, 'name' => $crumb[0], 'item' => $crumb[1]])->all(),
        ];
    }

    private function description(string $name, ?string $about, ?string $extractor, Collection $madeBy, Collection $usedIn): string
    {
        $text = "{$name} in Satisfactory.";
        $standard = $madeBy->firstWhere('is_alternate', false);

        if ($extractor) {
            $text .= " Extracted by the {$extractor}.";
        } elseif ($standard) {
            $rate = fn ($line) => round($line['rate'], 2).' '.$line['name'];
            $product = collect($standard['products'])->firstWhere('slug', Str::slug($name));
            $text .= ' Standard recipe: '.collect($standard['ingredients'])->map($rate)->implode(' and ')." per minute in a {$standard['building']} makes {$rate($product)} per minute.";
        }

        return trim("{$text} {$about}").' Made in '.$madeBy->count().' '.Str::plural('recipe', $madeBy->count()).' and used in '.$usedIn->count().'.';
    }
}
