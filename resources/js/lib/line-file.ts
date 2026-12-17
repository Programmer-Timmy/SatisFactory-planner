import type { GameData } from '@/calc';
import type { ExtraPowerRow, ExtractorRow, GoalRow, StepRow } from '@/types/models';

const TYPE = 'satisfactory-planner-line';

export type LineContent = { goals: GoalRow[]; steps: StepRow[]; extraPower: ExtraPowerRow[]; extractors: ExtractorRow[] };

export function exportLine(data: GameData, name: string, { goals, steps, extraPower, extractors }: LineContent): string {
    const classOf = (rows: { id: number; class_name: string }[], id: number) => rows.find((row) => row.id === id)?.class_name;

    return JSON.stringify(
        {
            type: TYPE,
            version: 1,
            name,
            goals: goals.map((goal) => ({ item: classOf(data.items, goal.item_id), rate: Number(goal.rate) })),
            steps: steps.map((step) => ({
                recipe: classOf(data.recipes, step.recipe_id),
                rate: Number(step.rate),
                clock_speed: Number(step.clock_speed),
                somersloops: step.somersloops,
                is_built: step.is_built,
                is_tested: step.is_tested,
                ...(step.group_name && { group_name: step.group_name }),
            })),
            extra_power: extraPower.map((row) => ({
                building: classOf(data.buildings, row.building_id),
                count: row.count,
                clock_speed: Number(row.clock_speed),
            })),
            extractors: extractors.map((row) => ({
                item: classOf(data.items, row.item_id),
                building: classOf(data.buildings, row.building_id),
                purity: row.purity,
                count: row.count,
                clock_speed: Number(row.clock_speed),
            })),
        },
        null,
        2,
    );
}

type Raw = Record<string, unknown>;

export function parseLineFile(data: GameData, text: string): LineContent & { name: string; skipped: number } {
    let file: Raw;
    try {
        file = JSON.parse(text);
    } catch {
        throw new Error('This file is not valid JSON.');
    }
    if (file?.type !== TYPE || file.version !== 1) throw new Error('This is not a production line export.');

    let skipped = 0;
    const number = (value: unknown, min: number, max: number, fallback: number) =>
        typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
    const rows = <T>(list: unknown, known: { id: number; class_name: string }[], key: string, build: (id: number, row: Raw) => T): T[] =>
        (Array.isArray(list) ? list : []).flatMap((row: Raw) => {
            const found = known.find((entry) => entry.class_name === row?.[key]);
            if (!found) skipped++;

            return found ? [build(found.id, row)] : [];
        });
    const rate = (row: Raw) => number(row.rate, 0, 99999999, 0);
    const clock = (row: Raw) => number(row.clock_speed, 1, 250, 100);

    const goals = rows(file.goals, data.items, 'item', (item_id, row): GoalRow => ({ item_id, rate: rate(row) }));
    const steps = rows(
        file.steps,
        data.recipes,
        'recipe',
        (recipe_id, row): StepRow => ({
            recipe_id,
            rate: rate(row),
            clock_speed: clock(row),
            somersloops: Number.isInteger(row.somersloops) ? Math.max(0, row.somersloops as number) : row.use_somersloop === true ? 4 : 0,
            is_built: row.is_built === true,
            is_tested: row.is_tested === true,
            ...(typeof row.group_name === 'string' && row.group_name && { group_name: row.group_name.slice(0, 50) }),
        }),
    );
    const extraPower = rows(
        file.extra_power,
        data.buildings,
        'building',
        (building_id, row): ExtraPowerRow => ({
            building_id,
            count: Math.round(number(row.count, 1, 100000, 1)),
            clock_speed: clock(row),
        }),
    );
    const extractors = rows(
        file.extractors,
        data.buildings,
        'building',
        (building_id, row): ExtractorRow => ({
            item_id: data.items.find((item) => item.class_name === row.item)?.id ?? 0,
            building_id,
            purity: row.purity === 'impure' || row.purity === 'pure' ? row.purity : 'normal',
            count: Math.round(number(row.count, 1, 100000, 1)),
            clock_speed: clock(row),
        }),
    ).filter((row) => {
        if (!row.item_id) skipped++;

        return row.item_id;
    });

    return { name: typeof file.name === 'string' ? file.name : '', goals, steps, extraPower, extractors, skipped };
}
