import type { GameData } from '@/calc';
import { useEffect, useMemo, useState } from 'react';

let cached: Promise<GameData> | null = null;

const load = () => (cached ??= fetch('/game-data').then((response) => response.json() as Promise<GameData>));

export function useGameData() {
    const [data, setData] = useState<GameData | null>(null);

    useEffect(() => {
        load().then(setData);
    }, []);

    return useMemo(() => {
        if (!data) return null;

        return {
            data,
            item: new Map(data.items.map((item) => [item.id, item])),
            building: new Map(data.buildings.map((building) => [building.id, building])),
            recipe: new Map(data.recipes.map((recipe) => [recipe.id, recipe])),
        };
    }, [data]);
}

export type GameLookup = NonNullable<ReturnType<typeof useGameData>>;
