<?php

namespace App\Http\Middleware;

use App\Models\ErrorLog;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class LogErrors
{
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        if (in_array($response->getStatusCode(), [403, 404], true)) {
            RateLimiter::attempt('log-errors:'.$request->ip(), 60, fn () => ErrorLog::create([
                'status' => $response->getStatusCode(),
                'url' => Str::limit($request->fullUrl(), 2000, ''),
                'referrer' => Str::limit($request->headers->get('referer') ?? '', 2000, '') ?: null,
                'user_id' => $request->user()?->id,
                'ip_address' => $request->ip(),
            ]), 3600);
        }

        return $response;
    }
}
