<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Los grupos del AD cambian poco: basta con sincronizar cada hora (cada minuto eran ~1.440 llamadas/día).
Schedule::command('enso:sync-azure-groups')->hourly()->withoutOverlapping();

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
