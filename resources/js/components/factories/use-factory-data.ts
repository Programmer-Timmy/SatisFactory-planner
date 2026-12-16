import { calculateFactory, powerProduction } from '@/calc';
import type { GameLookup } from '@/hooks/use-game-data';
import { leftovers, summarizeLines } from '@/lib/factory-summary';
import { toCalcLine, toLineImports, toPowerPlants } from '@/lib/lines';
import type { LineData, PlantRow } from '@/types/models';
import { useMemo } from 'react';

export function useFactoryData(game: GameLookup | null, lines: LineData[], powerPlants: PlantRow[]) {
    const results = useMemo(() => (game ? calculateFactory(lines.map(toCalcLine), toLineImports(lines), game.data) : null), [game, lines]);
    const summaries = useMemo(() => summarizeLines(lines, results), [lines, results]);
    const free = useMemo(() => leftovers(lines, results), [lines, results]);
    const used = summaries.filter((summary) => summary.line.is_active).reduce((sum, summary) => sum + summary.power, 0);
    const capacity = game ? powerProduction(toPowerPlants(powerPlants), game.data) : 0;

    return { summaries, leftovers: free, used, capacity };
}
