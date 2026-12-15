import { describe, expect, it } from 'vitest';
import { buildPlan, calculateLine } from '../line';
import { data, FUEL, INGOT, OIL, ORE, PLASTIC, PLATE, RESIDUE, step } from './fixtures';

const line = (steps: ReturnType<typeof step>[]) => ({ id: 1, steps, extraPower: [] });

describe('calculateLine', () => {
    it('needs one machine and its full power at 100% clock', () => {
        const result = calculateLine(line([step(3, 20)]), data);

        expect(result.steps[0].machines).toBeCloseTo(1);
        expect(result.power).toBeCloseTo(30);
        expect(result.imports).toEqual([{ itemId: OIL, rate: 30 }]);
    });

    it('uses the power of the recipe when it has its own', () => {
        const variable = { ...data, recipes: data.recipes.map((recipe) => (recipe.id === 3 ? { ...recipe, power_used: 12 } : recipe)) };

        expect(calculateLine(line([step(3, 20)]), variable).power).toBeCloseTo(12);
    });

    it('needs more machines at a lower clock and uses less power per machine', () => {
        const result = calculateLine(line([step(3, 20, 50)]), data);

        expect(result.steps[0].machines).toBeCloseTo(2);
        expect(result.power).toBeCloseTo(2 * 30 * Math.pow(0.5, 1.321928));
    });

    it('splits a fractional machine count into full machines and one lower clocked machine', () => {
        const plan = calculateLine(line([step(2, 50)]), data).steps[0].build;

        expect(plan.full).toBe(2);
        expect(plan.partialClock).toBeCloseTo(50);
    });

    it('does not add a building for a rounding sliver or a tiny negative remainder', () => {
        expect(buildPlan(2.00001, 100)).toEqual({ full: 2, clock: 100, partialClock: null });
        expect(buildPlan(0.999999, 100)).toEqual({ full: 1, clock: 100, partialClock: null });
    });

    it('keeps the full machines at the chosen clock when slowing them would go under 1%', () => {
        expect(buildPlan(2.5, 1)).toEqual({ full: 2, clock: 1, partialClock: 1 });
    });

    it('never clocks the partial machine below the game minimum of 1%', () => {
        const plan = buildPlan(2.004, 100);

        expect(plan.partialClock).toBe(1);
        expect(plan.clock).toBeCloseTo(99.7);
        expect(buildPlan(0.001, 100)).toEqual({ full: 0, clock: 100, partialClock: 1 });
    });

    it('feeds one step from another and only imports what is missing', () => {
        const result = calculateLine(line([step(1, 60), step(2, 40)]), data);

        expect(result.steps[0].used).toBeCloseTo(60);
        expect(result.steps[0].left).toBe(0);
        expect(result.imports).toEqual([{ itemId: ORE, rate: 60 }]);
        expect(result.exports).toEqual([{ itemId: PLATE, rate: 40 }]);
    });

    it('imports the shortfall when a producer is too small', () => {
        const result = calculateLine(line([step(1, 30), step(2, 40)]), data);

        expect(result.imports).toContainEqual({ itemId: INGOT, rate: 30 });
    });

    it('uses a by-product locally and exports only what is left', () => {
        const result = calculateLine(line([step(3, 20), step(4, 40)]), data);
        const plastic = result.steps[0];

        expect(plastic.byproduct).toMatchObject({ itemId: RESIDUE, rate: 10, used: 10, left: 0 });
        expect(result.imports).toContainEqual({ itemId: RESIDUE, rate: 50 });
        expect(result.exports).toEqual(
            expect.arrayContaining([
                { itemId: FUEL, rate: 40 },
                { itemId: PLASTIC, rate: 20 },
            ]),
        );
    });

    it('halves ingredient need and the machine count with a Somersloop and quadruples power per machine', () => {
        const normal = calculateLine(line([step(2, 40)]), data);
        const sloop = calculateLine(line([step(2, 40, 100, 1)]), data);

        expect(sloop.imports[0].rate).toBeCloseTo(normal.imports[0].rate / 2);
        expect(sloop.steps[0].machines).toBeCloseTo(normal.steps[0].machines / 2);
        expect(sloop.power).toBeCloseTo(normal.power * 2);
    });

    it('amplifies by the filled share of the slots of the building', () => {
        const rate = (40 * 3) / calculateLine(line([step(3, 40)]), data).steps[0].machines;
        const normal = calculateLine(line([step(3, rate)]), data);
        const half = calculateLine(line([step(3, rate, 100, 1)]), data);
        const over = calculateLine(line([step(3, rate, 100, 9)]), data);
        const full = calculateLine(line([step(3, rate, 100, 2)]), data);

        expect(half.steps[0].machines).toBeCloseTo(normal.steps[0].machines / 1.5);
        expect(half.steps[0].power).toBeCloseTo(normal.steps[0].power * 1.5);
        expect(over.steps[0]).toEqual(full.steps[0]);
    });

    it('ignores Somersloops on a building without slots', () => {
        expect(calculateLine(line([step(1, 40, 100, 1)]), data).steps[0]).toEqual(calculateLine(line([step(1, 40)]), data).steps[0]);
    });

    it('removes floating point noise from left over amounts', () => {
        const result = calculateLine(line([step(1, 0.1 + 0.2), step(2, 0.1 + 0.2)]), data);

        expect(result.steps[0].left).toBe(0);
    });

    it('adds hand added power buildings to the line power', () => {
        const result = calculateLine({ id: 1, steps: [], extraPower: [{ buildingId: 3, count: 2, clockSpeed: 100 }] }, data);

        expect(result.power).toBeCloseTo(60);
    });

    it('reports where every item comes from and goes to', () => {
        const result = calculateLine(line([step(3, 20), step(4, 20)]), data);

        expect(result.flows).toContainEqual({ from: null, to: 0, itemId: OIL, rate: 30 });
        expect(result.flows).toContainEqual({ from: 0, to: 1, itemId: RESIDUE, rate: 10 });
        expect(result.flows).toContainEqual({ from: null, to: 1, itemId: RESIDUE, rate: 20 });
        expect(result.flows).toContainEqual({ from: 0, to: null, itemId: PLASTIC, rate: 20 });
        expect(result.flows).toContainEqual({ from: 1, to: null, itemId: FUEL, rate: 20 });
    });
});
