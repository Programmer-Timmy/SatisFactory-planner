import { calculateLine, type Extractor, type GameData, type GameRecipe, type Line, type LineImport, type LineResult } from '@/calc';
import { exportLine, type LineContent } from '@/lib/line-file';
import type { ExtraPowerRow, ExtractorRow, GoalRow, ImportRow, PlantRow, StepRow } from '@/types/models';

export const toExtractors = (rows: ExtractorRow[]): Extractor[] =>
    rows.map((row) => ({
        itemId: row.item_id,
        buildingId: row.building_id,
        purity: row.purity,
        count: row.count,
        clockSpeed: Number(row.clock_speed),
    }));

export const toCalcLine = (line: {
    id: number;
    is_active?: boolean;
    steps: StepRow[];
    extra_power: ExtraPowerRow[];
    extractors?: ExtractorRow[];
    imports?: ImportRow[];
}): Line => ({
    id: line.id,
    active: line.is_active ?? true,
    steps: line.steps.map((step) => ({
        recipeId: step.recipe_id,
        rate: Number(step.rate),
        clockSpeed: Number(step.clock_speed),
        somersloops: step.somersloops,
    })),
    extraPower: line.extra_power.map((row) => ({ buildingId: row.building_id, count: row.count, clockSpeed: Number(row.clock_speed) })),
    extractors: toExtractors(line.extractors ?? []),
    imports: (line.imports ?? []).map((row) => ({ lineId: row.exporting_line_id, itemId: row.item_id, rate: Number(row.rate) })),
});

export const toLineImports = (lines: { id: number; imports: ImportRow[] }[]): LineImport[] =>
    lines.flatMap((line) =>
        line.imports.map((row) => ({
            importingLineId: line.id,
            exportingLineId: row.exporting_line_id,
            itemId: row.item_id,
            rate: Number(row.rate),
        })),
    );

export const toPowerPlants = (plants: PlantRow[]) =>
    plants.map((plant) => ({ buildingId: plant.building_id, count: plant.count, clockSpeed: Number(plant.clock_speed), fueled: plant.fueled }));

export type Keyed<T> = T & { uid: string };

let counter = 0;
export const keyed = <T>(rows: T[]): Keyed<T>[] => rows.map((row) => ({ ...row, uid: `row-${++counter}` }));

const omit = <T extends object, K extends keyof T>(row: T, key: K): Omit<T, K> => {
    const copy = { ...row };
    delete copy[key];

    return copy;
};
export const stripUid = <T extends { uid: string }>(row: T) => omit(row, 'uid');
export const withoutId = <T extends { id?: number }>(row: T) => omit(row, 'id');

export const buildingCount = (build: { full: number; partialClock: number | null }) => build.full + (build.partialClock !== null ? 1 : 0);

const CONVERTERS = ['Build_Converter_C', 'Build_QuantumEncoder_C'];

export const round = (value: number) => Math.ceil(value * 10000 - 1e-6) / 10000;

export const producersOf = (data: GameData, itemId: number) =>
    data.recipes
        .filter((recipe) => recipe.products.some((product) => product.item_id === itemId))
        .sort((a, b) => Number(a.is_alternate) - Number(b.is_alternate) || a.name.localeCompare(b.name));

export const newStep = (recipeId: number, rate = 0): StepRow => ({
    recipe_id: recipeId,
    rate: round(rate),
    clock_speed: 100,
    somersloops: 0,
    is_built: false,
    is_tested: false,
});

export const stepForItem = (recipe: GameRecipe, itemId: number, rate: number): StepRow => {
    const wanted = recipe.products.find((product) => product.item_id === itemId);

    return newStep(recipe.id, wanted ? (rate * recipe.products[0].rate) / wanted.rate : rate);
};

export function fillChain(
    data: GameData,
    steps: StepRow[],
    goals: GoalRow[],
    supplied: Map<number, number>,
    weights: number[] = [],
    extractors: ExtractorRow[] = [],
): StepRow[] {
    const rows = steps.map((step) => ({ ...step }));
    const weight = new Map(rows.map((row, i) => [row, weights[i] ?? 0]));
    const trimFrom = weights.length ? 0 : steps.length;
    const supply = (itemId: number, rate: number, convert: boolean) => {
        const existing = rows.filter((row) => data.recipes.find((recipe) => recipe.id === row.recipe_id)?.products[0]?.item_id === itemId);
        if (existing.length) {
            const total = existing.reduce((sum, row) => sum + (weight.get(row) ?? 0), 0);
            existing.forEach((row, i) => {
                const share = total > 0 ? (weight.get(row) ?? 0) / total : Number(i === 0);
                if (share > 0) row.rate = round(Number(row.rate) + rate * share);
            });

            return true;
        }
        const isConverter = (recipe: GameRecipe) => CONVERTERS.includes(data.buildings.find((b) => b.id === recipe.building_id)?.class_name ?? '');
        const usable = producersOf(data, itemId).filter(
            (candidate) => candidate.products[0].item_id === itemId && !candidate.name.startsWith('Unpackage'),
        );
        const candidates = usable.some((candidate) => !candidate.is_alternate) ? usable.filter((candidate) => !candidate.is_alternate) : usable;
        const recipe = candidates.find((candidate) => !isConverter(candidate)) ?? (convert ? candidates[0] : undefined);
        if (!recipe) return false;
        rows.push(stepForItem(recipe, itemId, rate));

        return true;
    };

    const wanted = new Map<number, number>();
    goals.forEach((goal) => wanted.set(goal.item_id, (wanted.get(goal.item_id) ?? 0) + Number(goal.rate)));
    const calc = () => calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [], extractors }), data);
    const exported = (result: LineResult, itemId: number) => result.exports.find((row) => row.itemId === itemId)?.rate ?? 0;

    const addMissing = () => {
        for (let pass = 0; pass < 50; pass++) {
            const result = calc();
            const shortages = [
                ...result.imports
                    .map((need) => ({ itemId: need.itemId, rate: need.rate - (supplied.get(need.itemId) ?? 0), convert: false }))
                    .filter((need) => need.rate > 1e-6),
                ...[...wanted]
                    .map(([itemId, rate]) => ({ itemId, rate: rate - exported(result, itemId), convert: true }))
                    .filter((goal) => goal.rate > 1e-6),
            ];
            if (!shortages.map((shortage) => supply(shortage.itemId, shortage.rate, shortage.convert)).some(Boolean)) break;
        }
    };

    addMissing();

    let trimmed = true;
    for (let pass = 0; trimmed && pass < 100; pass++) {
        const result = calc();
        trimmed = false;
        for (let i = trimFrom; i < rows.length && !trimmed; i++) {
            const item = data.recipes.find((recipe) => recipe.id === rows[i].recipe_id)?.products[0]?.item_id ?? 0;
            const cut = Math.min(exported(result, item) - (wanted.get(item) ?? 0), Number(rows[i].rate));
            const rate = round(Math.max(Number(rows[i].rate) - cut, 0));
            if (cut > 1e-6 && rate < Number(rows[i].rate)) {
                rows[i].rate = rate;
                trimmed = true;
            }
        }
    }

    const kept = rows.filter((row, i) => i < trimFrom || Number(row.rate) > 0);
    rows.splice(0, rows.length, ...kept);
    addMissing();

    return rows;
}

export const balanceChain = (data: GameData, steps: StepRow[], goals: GoalRow[], supplied: Map<number, number>, extractors: ExtractorRow[] = []) =>
    fillChain(
        data,
        steps.map((step) => ({ ...step, rate: 0 })),
        goals,
        supplied,
        steps.map((step) => Number(step.rate)),
        extractors,
    ).filter((row) => Number(row.rate) > 0);

export function downloadLine(data: GameData, name: string, content: LineContent) {
    const url = URL.createObjectURL(new Blob([exportLine(data, name, content)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'production-line'}.json`;
    link.click();
    URL.revokeObjectURL(url);
}
