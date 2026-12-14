<?php

namespace App\Console\Commands;

use App\Models\Recipe;
use App\Services\Legacy\LegacyImporter;
use Illuminate\Console\Command;

class LegacyImport extends Command
{
    protected $signature = 'legacy:import {dump : Path to a SQL dump of the old database} {--dry-run : Show what would be imported and roll back}';

    protected $description = 'Import users, factories and production lines from a dump of the old site';

    public function handle(LegacyImporter $importer): int
    {
        if (Recipe::doesntExist()) {
            $this->error('Run php artisan game-data:import first.');

            return self::FAILURE;
        }

        $count = $importer->import($this->argument('dump'), $this->option('dry-run'));

        $this->info(sprintf(
            '%s %d users, %d factories, %d lines, %d steps, %d line imports and %d links.',
            $this->option('dry-run') ? 'Would import' : 'Imported',
            $count['users'], $count['factories'], $count['lines'], $count['steps'], $count['imports'], $count['links'],
        ));
        if ($count['skipped']) {
            $this->warn('Skipped: '.implode(', ', $count['skipped']));
        }

        return self::SUCCESS;
    }
}
