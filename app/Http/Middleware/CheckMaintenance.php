<?php

namespace App\Http\Middleware;

use App\Models\SiteSetting;
use Closure;
use Illuminate\Http\Request;

class CheckMaintenance
{
    public function handle(Request $request, Closure $next)
    {
        $settings = SiteSetting::current();

        if ($settings->maintenance && ! $request->user()?->is_admin && ! $settings->allows($request->ip()) && ! $request->is('login', 'logout', 'auth/google*', 'forgot-password', 'reset-password*', 'unsubscribe/*')) {
            abort(503, 'The site is down for maintenance. Please try again soon.');
        }

        return $next($request);
    }
}
