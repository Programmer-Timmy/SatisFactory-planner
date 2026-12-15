import type { BuildPlan, Extractor, Flow, GameBuilding, GameData, GameRecipe, ItemRate, Line, LineResult, Purity, Step, StepResult } from './types';

export const POWER_EXPONENT = 1.321928;
export const SOMERSLOOP_POWER_EXPONENT = 2;
export const MIN_CLOCK_SPEED = 1;
const EPSILON = 1e-6;
const BUILD_TOLERANCE = 1e-4;

const clean = (value: number) => (Math.abs(value) < EPSILON ? 0 : value);

export const machinePower = (basePower: number, clockSpeed: number) => basePower * Math.pow(clockSpeed / 100, POWER_EXPONENT);

export const PURITY_MULTIPLIER: Record<Purity, number> = { impure: 0.5, normal: 1, pure: 2 };

export const hasPurity = (building: GameBuilding) => (building.extraction_rate ?? 0) > 0 && building.class_name !== 'Build_WaterPump_C';

export const extractionRate = (building: GameBuilding, purity: Purity, clockSpeed: number) =>
    (building.extraction_rate ?? 0) * (hasPurity(building) ? PURITY_MULTIPLIER[purity] : 1) * (clockSpeed / 100);

export const PRESSURIZER = 'Build_FrackingSmasher_C';
export const WELL_EXTRACTOR = 'Build_FrackingExtractor_C';

export function extractorOutputs(rows: Extractor[], buildings: Map<number, GameBuilding>) {
    const pressurizerClock = (itemId: number) =>
        rows.find((row) => row.itemId === itemId && buildings.get(row.buildingId)?.class_name === PRESSURIZER)?.clockSpeed ?? 0;

    return rows.map((row) => {
        const building = buildings.get(row.buildingId);
        if (!building) return { rate: 0, power: 0 };
        const clock = building.class_name === WELL_EXTRACTOR ? pressurizerClock(row.itemId) : row.clockSpeed;

        return {
            rate: row.count * extractionRate(building, row.purity, clock),
            power: row.count * machinePower(building.power_used, row.clockSpeed),
        };
    });
}

export function amplification(building: GameBuilding | undefined, somersloops: number): number {
    const slots = building?.somersloop_slots ?? 0;

    return slots > 0 ? 1 + Math.min(somersloops, slots) / slots : 1;
}

export function machineCount(step: Step, recipe: GameRecipe, boost = 1): number {
    const perMachine = recipe.products[0].rate * (step.clockSpeed / 100) * boost;

    return perMachine > 0 ? step.rate / perMachine : 0;
}

export function buildPlan(machines: number, clockSpeed: number): BuildPlan {
    const full = Math.floor(machines + BUILD_TOLERANCE);
    const remainder = machines - full;
    const partialClock = clockSpeed * remainder;

    if (remainder < BUILD_TOLERANCE) return { full, clock: clockSpeed, partialClock: null };
    if (partialClock >= MIN_CLOCK_SPEED || full === 0) return { full, clock: clockSpeed, partialClock: Math.max(partialClock, MIN_CLOCK_SPEED) };

    const slowed = clockSpeed - (MIN_CLOCK_SPEED - partialClock) / full;

    return { full, clock: slowed >= MIN_CLOCK_SPEED ? slowed : clockSpeed, partialClock: MIN_CLOCK_SPEED };
}

export function stepPower(plan: BuildPlan, basePower: number, boost = 1): number {
    const multiplier = Math.pow(boost, SOMERSLOOP_POWER_EXPONENT);
    const partial = plan.partialClock === null ? 0 : machinePower(basePower, plan.partialClock);

    return multiplier * (plan.full * machinePower(basePower, plan.clock) + partial);
}

export function calculateLine(line: Line, data: GameData): LineResult {
    const recipes = new Map(data.recipes.map((recipe) => [recipe.id, recipe]));
    const buildings = new Map(data.buildings.map((building) => [building.id, building]));

    const steps = line.steps.map((step) => ({ step, recipe: recipes.get(step.recipeId) }));
    const mainLeft = steps.map(({ step }) => step.rate);
    const byproductLeft = steps.map(({ step, recipe }) =>
        recipe?.products[1] ? step.rate * (recipe.products[1].rate / recipe.products[0].rate) : 0,
    );
    const mainUsed = steps.map(() => 0);
    const byproductUsed = steps.map(() => 0);
    const missing = new Map<number, number>();
    const flows: Flow[] = [];

    const boosts = steps.map(({ step, recipe }) => amplification(recipe && buildings.get(recipe.building_id), step.somersloops));

    const needs = steps.map(({ step, recipe }, index) => {
        if (!recipe || !recipe.products[0] || recipe.products[0].rate <= 0) {
            return [];
        }
        const scale = step.rate / recipe.products[0].rate / boosts[index];

        return recipe.ingredients.map((ingredient) => ({ itemId: ingredient.item_id, rate: ingredient.rate * scale }));
    });

    needs.forEach((stepNeeds, consumer) => {
        for (const need of stepNeeds) {
            let remaining = need.rate;

            for (let j = 0; j < steps.length && remaining > EPSILON; j++) {
                if (steps[j].recipe?.products[0]?.item_id !== need.itemId) continue;
                const take = Math.min(mainLeft[j], remaining);
                mainLeft[j] -= take;
                mainUsed[j] += take;
                remaining -= take;
                if (take > EPSILON) flows.push({ from: j, to: consumer, itemId: need.itemId, rate: take });
            }
            for (let j = 0; j < steps.length && remaining > EPSILON; j++) {
                if (steps[j].recipe?.products[1]?.item_id !== need.itemId) continue;
                const take = Math.min(byproductLeft[j], remaining);
                byproductLeft[j] -= take;
                byproductUsed[j] += take;
                remaining -= take;
                if (take > EPSILON) flows.push({ from: j, to: consumer, itemId: need.itemId, rate: take });
            }
            if (remaining > EPSILON) {
                missing.set(need.itemId, (missing.get(need.itemId) ?? 0) + remaining);
                flows.push({ from: null, to: consumer, itemId: need.itemId, rate: remaining });
            }
        }
    });

    const results: StepResult[] = steps.map(({ step, recipe }, index) => {
        const building = recipe ? buildings.get(recipe.building_id) : undefined;
        const machines = recipe ? machineCount(step, recipe, boosts[index]) : 0;
        const build = buildPlan(machines, step.clockSpeed);
        const second = recipe?.products[1];

        return {
            machines,
            build,
            power: building ? stepPower(build, recipe?.power_used ?? building.power_used, boosts[index]) : 0,
            needs: needs[index],
            used: mainUsed[index],
            left: clean(mainLeft[index]),
            byproduct: second
                ? {
                      itemId: second.item_id,
                      rate: byproductUsed[index] + byproductLeft[index],
                      used: byproductUsed[index],
                      left: clean(byproductLeft[index]),
                  }
                : null,
        };
    });

    const exports = new Map<number, number>();
    results.forEach((result, index) => {
        const main = steps[index].recipe?.products[0];
        if (main && result.left > 0) {
            exports.set(main.item_id, (exports.get(main.item_id) ?? 0) + result.left);
            flows.push({ from: index, to: null, itemId: main.item_id, rate: result.left });
        }
        if (result.byproduct && result.byproduct.left > 0) {
            exports.set(result.byproduct.itemId, (exports.get(result.byproduct.itemId) ?? 0) + result.byproduct.left);
            flows.push({ from: index, to: null, itemId: result.byproduct.itemId, rate: result.byproduct.left });
        }
    });

    const extra = line.extraPower.reduce((sum, row) => {
        const building = buildings.get(row.buildingId);

        return sum + (building ? row.count * machinePower(building.power_used, row.clockSpeed) : 0);
    }, 0);

    const extracted = new Map<number, number>();
    const mined = extractorOutputs(line.extractors ?? [], buildings);
    const extractorPower = mined.reduce((sum, row) => sum + row.power, 0);
    (line.extractors ?? []).forEach((row, index) => extracted.set(row.itemId, (extracted.get(row.itemId) ?? 0) + mined[index].rate));
    extracted.forEach((rate, itemId) => {
        const surplus = rate - (missing.get(itemId) ?? 0);
        if (surplus > EPSILON) exports.set(itemId, (exports.get(itemId) ?? 0) + surplus);
    });

    const pools = [
        ...(line.extractors ?? []).map((row, index) => ({ supplier: `mined:${index}` as const, itemId: row.itemId, rate: mined[index].rate })),
        ...(line.imports ?? []).map((row) => ({ supplier: row.lineId, itemId: row.itemId, rate: row.rate })),
    ];
    const sourced = flows.flatMap((flow): Flow[] => {
        if (flow.from !== null) return [flow];
        let rest = flow.rate;
        const parts = pools.flatMap((pool): Flow[] => {
            const take = pool.itemId === flow.itemId ? Math.min(pool.rate, rest) : 0;
            if (take <= EPSILON) return [];
            pool.rate -= take;
            rest -= take;

            return [{ ...flow, rate: take, supplier: pool.supplier }];
        });

        return rest > EPSILON ? [...parts, { ...flow, rate: rest }] : parts;
    });
    pools.forEach(({ supplier, itemId, rate }) => {
        if (typeof supplier === 'string' && rate > EPSILON) sourced.push({ from: null, to: null, itemId, rate, supplier });
    });

    const toList = (map: Map<number, number>): ItemRate[] => [...map].map(([itemId, rate]) => ({ itemId, rate }));

    return {
        steps: results,
        flows: sourced,
        imports: toList(missing),
        exports: toList(exports),
        extracted: toList(extracted),
        power: results.reduce((sum, result) => sum + result.power, 0) + extra + extractorPower,
    };
}
