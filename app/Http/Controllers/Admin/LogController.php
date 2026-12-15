<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ErrorLog;
use App\Models\LoginAttempt;
use App\Services\Admin\PerDay;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LogController extends Controller
{
    public function logins(Request $request): Response
    {
        $days = PerDay::days($request->query('days'));
        $result = $request->query('result') === 'failed' ? 'failed' : 'all';
        $search = (string) $request->query('search');
        $period = LoginAttempt::where('created_at', '>=', now()->subDays($days - 1)->startOfDay());

        return Inertia::render('admin/logins', [
            'days' => $days,
            'result' => $result,
            'search' => $search,
            'totals' => [
                'successful' => (clone $period)->where('successful', true)->count(),
                'failed' => (clone $period)->where('successful', false)->count(),
                'people' => (clone $period)->where('successful', true)->distinct()->count('user_id'),
            ],
            'chart' => PerDay::count(LoginAttempt::query(), $days, ['sum(successful = 1)', 'sum(successful = 0)']),
            'topFailed' => (clone $period)->where('successful', false)->whereNotNull('ip_address')
                ->selectRaw('ip_address as name, count(*) as total')->groupBy('ip_address')->orderByDesc('total')->limit(5)->get(),
            'attempts' => LoginAttempt::query()
                ->when($result === 'failed', fn ($query) => $query->where('successful', false))
                ->when($search, fn ($query) => $query->where('email', 'like', "%{$search}%"))
                ->latest('id')->simplePaginate(50)->withQueryString(),
        ]);
    }

    public function errors(Request $request): Response
    {
        $days = PerDay::days($request->query('days'));
        $status = in_array((int) $request->query('status'), [403, 404], true) ? (int) $request->query('status') : null;
        $period = ErrorLog::where('created_at', '>=', now()->subDays($days - 1)->startOfDay());

        return Inertia::render('admin/errors', [
            'days' => $days,
            'status' => $status,
            'totals' => [
                'not_found' => (clone $period)->where('status', 404)->count(),
                'forbidden' => (clone $period)->where('status', 403)->count(),
            ],
            'chart' => PerDay::count(ErrorLog::query(), $days, ['sum(status = 404)', 'sum(status = 403)']),
            'topUrls' => (clone $period)->when($status, fn ($query) => $query->where('status', $status))
                ->selectRaw('url as name, count(*) as total')->groupBy('url')->orderByDesc('total')->limit(8)->get(),
            'errors' => ErrorLog::with('user:id,username')
                ->when($status, fn ($query) => $query->where('status', $status))
                ->latest('id')->simplePaginate(50)->withQueryString(),
        ]);
    }
}
