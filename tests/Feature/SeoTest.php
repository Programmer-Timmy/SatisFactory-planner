<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeoTest extends TestCase
{
    use RefreshDatabase;

    public function test_sitemap_lists_public_pages(): void
    {
        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/xml')
            ->assertSee(route('home'), false)
            ->assertSee(route('links.index'), false);
    }

    public function test_robots_points_to_sitemap(): void
    {
        $this->get('/robots.txt')->assertOk()->assertSee('Disallow: /admin')->assertSee('Disallow: /factories')->assertSee('Sitemap: '.route('sitemap'));
    }

    public function test_pages_have_canonical_and_open_graph_tags(): void
    {
        $this->get('/links?page=2')
            ->assertSee('<link rel="canonical" href="'.route('links.index').'">', false)
            ->assertSee('<title inertia>Helpful links - '.config('app.name').'</title>', false)
            ->assertSee('<meta property="og:site_name" content="'.config('app.name').'">', false);
    }

    public function test_home_has_preview_image_and_structured_data(): void
    {
        $this->get('/')
            ->assertSee('<meta property="og:image" content="'.asset('images/og.jpg').'">', false)
            ->assertSee('"@type":"WebApplication"', false);

        $this->get('/privacy')->assertDontSee('application/ld+json', false);
    }

    public function test_umami_is_shared_only_when_configured(): void
    {
        config(['services.umami.id' => null]);

        $this->get('/')->assertInertia(fn ($page) => $page->where('umami', null));

        $this->get('/privacy')->assertInertia(fn ($page) => $page->where('analytics', false));

        config(['services.umami.id' => 'abc']);

        $this->get('/privacy')->assertInertia(fn ($page) => $page->where('analytics', true));

        $this->get('/')->assertInertia(fn ($page) => $page->where('umami.id', 'abc'));
    }
}
