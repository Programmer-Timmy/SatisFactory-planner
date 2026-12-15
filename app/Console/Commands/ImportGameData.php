<?php

namespace App\Console\Commands;

use App\Services\GameData\DocsParser;
use App\Services\GameData\GameDataImporter;
use Illuminate\Console\Command;

class ImportGameData extends Command
{
    protected $signature = 'game-data:import {path=database/data/Docs.json}';

    protected $description = 'Import items, buildings and recipes from the game Docs.json';

    public function handle(DocsParser $parser, GameDataImporter $importer): int
    {
        $data = $parser->parseFile(base_path($this->argument('path')));
        $importer->import($data);

        $this->info(sprintf('Imported %d items, %d buildings and %d recipes.', count($data['items']), count($data['buildings']), count($data['recipes'])));

        return self::SUCCESS;
    }
}
