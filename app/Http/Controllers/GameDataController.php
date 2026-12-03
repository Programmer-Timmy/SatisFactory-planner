<?php

namespace App\Http\Controllers;

use App\Services\GameData\GameData;
use Illuminate\Http\JsonResponse;

class GameDataController extends Controller
{
    public function __invoke(GameData $gameData): JsonResponse
    {
        return response()->json($gameData->all())
            ->setEtag($gameData->version())
            ->setPublic()
            ->setMaxAge(3600);
    }
}
