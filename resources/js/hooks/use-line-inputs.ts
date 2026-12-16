import { calculateFactory, extractorOutputs, type LineResult } from '@/calc';
import type { GameLookup } from '@/hooks/use-game-data';
import { inputStatus } from '@/lib/inputs';
import { producersOf, toCalcLine, toExtractors, toLineImports } from '@/lib/lines';
import type { ExtractorRow, GoalRow, ImportRow, LineData } from '@/types/models';
import { useMemo } from 'react';

type Options = {
    game: GameLookup | null;
    result: LineResult | null;
    otherLines: LineData[];
    goals: GoalRow[];
    imports: ImportRow[];
    extractors: ExtractorRow[];
};

export function useLineInputs({ game, result, otherLines, goals, imports, extractors }: Options) {
    const available = useMemo(() => {
        const map = new Map<string, number>();
        if (!game) return map;
        const results = calculateFactory(otherLines.map(toCalcLine), toLineImports(otherLines), game.data);
        otherLines
            .filter((other) => other.is_active)
            .forEach((other) => results.get(other.id)!.exports.forEach((item) => map.set(`${other.id}:${item.itemId}`, item.rate)));
        results.forEach((lineResult) =>
            lineResult.allocated.forEach((row) => {
                const key = `${row.exportingLineId}:${row.itemId}`;
                map.set(key, Math.max((map.get(key) ?? 0) - row.rate, 0));
            }),
        );

        return map;
    }, [game, otherLines]);

    const inputOf = (itemId: number, rate: number) =>
        inputStatus(
            rate,
            imports.filter((row) => row.item_id === itemId),
            result?.extracted.find((row) => row.itemId === itemId)?.rate ?? 0,
            (row) => available.get(`${row.exporting_line_id}:${row.item_id}`) ?? 0,
        );

    const supplied = () => {
        const map = new Map<number, number>();
        const add = (itemId: number, rate: number) => map.set(itemId, (map.get(itemId) ?? 0) + rate);
        imports.forEach((row) => add(row.item_id, Math.min(Number(row.rate), available.get(`${row.exporting_line_id}:${row.item_id}`) ?? 0)));
        if (game) extractorOutputs(toExtractors(extractors), game.building).forEach(({ rate }, index) => add(extractors[index].item_id, rate));

        return map;
    };

    const rawGoals = goals.filter(
        (goal) =>
            game &&
            !producersOf(game.data, goal.item_id).some(
                (recipe) => recipe.products[0].item_id === goal.item_id && !recipe.name.startsWith('Unpackage'),
            ),
    );
    const needs = [
        ...(result?.imports ?? []).map((need) => ({
            ...need,
            rate: need.rate + rawGoals.filter((goal) => goal.item_id === need.itemId).reduce((sum, goal) => sum + Number(goal.rate), 0),
        })),
        ...rawGoals
            .filter((goal) => !result?.imports.some((need) => need.itemId === goal.item_id))
            .map((goal) => ({ itemId: goal.item_id, rate: Number(goal.rate) })),
    ];
    const unused = [...new Set([...extractors, ...imports].map((row) => row.item_id))]
        .filter((itemId) => !needs.some((need) => need.itemId === itemId))
        .map((itemId) => ({ itemId, rate: 0 }));
    const inputs = [...needs, ...unused]
        .map((need) => ({ need, ...inputOf(need.itemId, need.rate) }))
        .sort((a, b) => Number(b.open) - Number(a.open) || b.need.rate - a.need.rate);

    return { available, supplied, needs, inputs };
}
