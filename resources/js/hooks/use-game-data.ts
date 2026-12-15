import type { GameData } from '@/calc';
import { useEffect, useMemo, useState } from 'react';

let cached: Promise<GameData> | null = null;

const load = () =>
    (cached ??= fetch('/game-data')
        .then((response) => {
            if (!response.ok) throw new Error(`Game data request failed (${response.status})`);

            return response.json() as Promise<GameData>;
        })
        .then((data) => {
            if (data.recipes.length === 0) throw new Error('The game data is empty. Run: php artisan game-data:import');

            return data;
        })
        .catch((error: Error) => {
            cached = null;
            throw error;
        }));

export function useGameData() {
    const [data, setData] = useState<GameData | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        load().then(setData, (reason: Error) => setError(reason.message));
    }, []);

    const game = useMemo(() => {
        if (!data) return null;

        return {
            data,
            item: new Map(data.items.map((item) => [item.id, item])),
            building: new Map(data.buildings.map((building) => [building.id, building])),
            recipe: new Map(data.recipes.map((recipe) => [recipe.id, recipe])),
        };
    }, [data]);

    return { game, error };
}

export type GameLookup = NonNullable<ReturnType<typeof useGameData>['game']>;
