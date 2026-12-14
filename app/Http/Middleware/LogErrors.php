<?php

namespace App\Http\Middleware;

use App\Models\ErrorLog;
use Closure;
use Illuminate\Http\Request;

class LogErrors
{
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        if (in_array($response->getStatusCode(), [403, 404], true)) {
            ErrorLog::create([
                'status' => $response->getStatusCode(),
                'url' => $request->fullUrl(),
                'referrer' => $request->headers->get('referer'),
                'user_id' => $request->user()?->id,
                'ip_address' => $request->ip(),
            ]);
        }

        return $response;
    }
}
