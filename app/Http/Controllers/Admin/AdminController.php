<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ErrorLog;
use App\Models\LoginAttempt;
use App\Models\User;
use App\Services\Admin\PerDay;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $days = PerDay::days($request->query('days'));

        return Inertia::render('admin/index', [
            'days' => $days,
            'counts' => [
                'users' => User::count(),
                'failed_logins' => LoginAttempt::where('successful', false)->where('created_at', '>', now()->subDay())->count(),
                'errors' => ErrorLog::where('created_at', '>', now()->subDay())->count(),
            ],
            'charts' => [
                'users' => PerDay::count(User::query(), $days, ['count(*)']),
                'logins' => PerDay::count(LoginAttempt::query(), $days, ['sum(successful = 1)', 'sum(successful = 0)']),
                'errors' => PerDay::count(ErrorLog::query(), $days, ['sum(status = 404)', 'sum(status = 403)']),
            ],
        ]);
    }
}
