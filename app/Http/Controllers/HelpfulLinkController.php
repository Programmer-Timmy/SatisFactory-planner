<?php

namespace App\Http\Controllers;

use App\Models\HelpfulLink;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HelpfulLinkController extends Controller
{
    public function index(Request $request): Response
    {
        $links = HelpfulLink::orderBy('name')->get(['id', 'name', 'description', 'url', 'approved']);

        return Inertia::render('links', [
            'links' => $links->where('approved', true)->values(),
            'pending' => $request->user()?->is_admin ? $links->where('approved', false)->values() : [],
        ])->withViewData(['seoTitle' => 'Helpful links', 'seoDescription' => 'Tools and guides other Satisfactory players use next to the planner.']);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'url' => ['required', 'url:http,https', 'max:255', 'unique:helpful_links,url'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        HelpfulLink::create($data + ['approved' => (bool) $request->user()->is_admin, 'suggested_by' => $request->user()->id]);

        return back();
    }

    public function update(HelpfulLink $link): RedirectResponse
    {
        $link->update(['approved' => true]);

        return back();
    }

    public function destroy(HelpfulLink $link): RedirectResponse
    {
        $link->delete();

        return back();
    }
}
