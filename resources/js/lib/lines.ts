import type { Line } from '@/calc';
import type { ExtraPowerRow, StepRow } from '@/types/models';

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
