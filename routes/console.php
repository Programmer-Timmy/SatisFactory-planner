<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('model:prune')->daily();
Schedule::command('queue:prune-failed --hours=720')->daily();
Schedule::command('queue:work --stop-when-empty --max-time=55 --tries=3 --backoff=60')->everyMinute()->withoutOverlapping(5);
