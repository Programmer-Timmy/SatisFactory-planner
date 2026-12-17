<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class ChangelogController extends Controller
{
    public static function releases(): array
    {
        return json_decode(file_get_contents(database_path('data/changelog.json')), true);
    }

    public function __invoke(): Response
    {
        return Inertia::render('changelog', ['releases' => self::releases()])->withViewData(['seoTitle' => 'Changelog', 'seoDescription' => 'What changed in Satisfactory Planner, release by release.']);
    }
}
