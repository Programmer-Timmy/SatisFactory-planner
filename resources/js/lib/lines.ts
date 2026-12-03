import { calculateLine, type GameData, type GameRecipe, type Line } from '@/calc';
import type { ExtraPowerRow, GoalRow, StepRow } from '@/types/models';

export const toCalcLine = (line: { id: number; steps: StepRow[]; extra_power: ExtraPowerRow[] }): Line => ({
    id: line.id,
    steps: line.steps.map((step) => ({
        recipeId: step.recipe_id,
        rate: Number(step.rate),
        clockSpeed: Number(step.clock_speed),
        useSomersloop: step.use_somersloop,
    })),
    extraPower: line.extra_power.map((row) => ({ buildingId: row.building_id, count: row.count, clockSpeed: Number(row.clock_speed) })),
});

const CONVERTERS = ['Build_Converter_C', 'Build_QuantumEncoder_C'];

const round = (value: number) => Math.ceil(value * 10000 - 1e-6) / 10000;

export const producersOf = (data: GameData, itemId: number) =>
    data.recipes
        .filter((recipe) => recipe.products.some((product) => product.item_id === itemId))
        .sort((a, b) => Number(a.is_alternate) - Number(b.is_alternate) || a.name.localeCompare(b.name));

export const newStep = (recipeId: number, rate = 0): StepRow => ({
    recipe_id: recipeId,
    rate: round(rate),
    clock_speed: 100,
    use_somersloop: false,
    is_built: false,
    is_tested: false,
});

export const stepForItem = (recipe: GameRecipe, itemId: number, rate: number): StepRow => {
    const wanted = recipe.products.find((product) => product.item_id === itemId);

    return newStep(recipe.id, wanted ? (rate * recipe.products[0].rate) / wanted.rate : rate);
};

export function fillChain(data: GameData, steps: StepRow[], goals: GoalRow[], sourced: Set<number>): StepRow[] {
    const rows = steps.map((step) => ({ ...step }));
    const supply = (itemId: number, rate: number) => {
        const existing = rows.find((row) => data.recipes.find((recipe) => recipe.id === row.recipe_id)?.products[0]?.item_id === itemId);
        if (existing) {
            existing.rate = round(Number(existing.rate) + rate);

            return true;
        }
        const recipe = producersOf(data, itemId).find(
            (candidate) =>
                candidate.products[0].item_id === itemId &&
                !candidate.is_alternate &&
                !candidate.name.startsWith('Unpackage') &&
                !CONVERTERS.includes(data.buildings.find((b) => b.id === candidate.building_id)?.class_name ?? ''),
        );
        if (!recipe) return false;
        rows.push(stepForItem(recipe, itemId, rate));

        return true;
    };

    goals.forEach((goal) => {
        const produced = rows.reduce(
            (sum, row) =>
                sum + (data.recipes.find((recipe) => recipe.id === row.recipe_id)?.products[0]?.item_id === goal.item_id ? Number(row.rate) : 0),
            0,
        );
        if (produced < goal.rate) supply(goal.item_id, goal.rate - produced);
    });

    for (let round = 0; round < 50; round++) {
        const missing = calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [] }), data).imports.filter((need) => !sourced.has(need.itemId));
        if (!missing.map((need) => supply(need.itemId, need.rate)).some(Boolean)) break;
    }

    return rows;
}
