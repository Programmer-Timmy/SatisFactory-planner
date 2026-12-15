<?php

namespace App\Console\Commands;

use App\Services\GameData\DocsParser;
use App\Services\GameData\GameDataImporter;
use Illuminate\Console\Command;
use RuntimeException;

class ImportGameData extends Command
{
    protected $signature = 'game-data:import {path=database/data/Docs.json}';

    protected $description = 'Import items, buildings and recipes from the game Docs.json';

    public function handle(DocsParser $parser, GameDataImporter $importer): int
    {
        $data = $parser->parseFile(base_path($this->argument('path')));
        try {
            $importer->import($data);
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->info(sprintf('Imported %d items, %d buildings and %d recipes.', count($data['items']), count($data['buildings']), count($data['recipes'])));

        return self::SUCCESS;
    }
}
