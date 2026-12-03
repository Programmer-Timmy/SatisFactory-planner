import { fillChain, toCalcLine } from '@/lib/lines';
import { describe, expect, it } from 'vitest';
import { calculateLine } from '../line';
import { data, FUEL, INGOT, OIL, ORE, PLASTIC, PLATE, RESIDUE } from './fixtures';

describe('fillChain', () => {
    it('adds every step a goal needs and stops at raw items', () => {
        const rows = fillChain(data, [], [{ item_id: PLATE, rate: 20 }], new Set());

        expect(rows.map((row) => [row.recipe_id, row.rate])).toEqual([
            [2, 20],
            [1, 30],
        ]);
    });

    it('does not add steps for sourced items', () => {
        const rows = fillChain(data, [], [{ item_id: PLATE, rate: 20 }], new Set([INGOT]));

        expect(rows).toHaveLength(1);
    });

    it('raises an existing step instead of adding a duplicate', () => {
        const existing = { recipe_id: 1, rate: 30, clock_speed: 100, use_somersloop: false, is_built: false, is_tested: false };
        const rows = fillChain(data, [existing], [{ item_id: PLATE, rate: 40 }], new Set([ORE]));

        expect(rows.find((row) => row.recipe_id === 1)?.rate).toBe(60);
    });

    it('does not use a recipe that only makes the item as a by-product', () => {
        expect(fillChain(data, [], [{ item_id: RESIDUE, rate: 10 }], new Set())).toEqual([]);
    });

    it('leaves no tiny shortfall behind when rates do not divide evenly', () => {
        const rows = fillChain(data, [], [{ item_id: PLATE, rate: 10 }], new Set());

        expect(calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [] }), data).imports).toEqual([{ itemId: ORE, rate: 15 }]);
    });

    it('lets a by-product cover a step instead of leaving it unused', () => {
        const withResidueRecipe = {
            ...data,
            recipes: [
                ...data.recipes,
                {
                    id: 9,
                    name: 'Heavy Oil Residue',
                    is_alternate: false,
                    building_id: 3,
                    ingredients: [{ item_id: OIL, rate: 30 }],
                    products: [{ item_id: RESIDUE, rate: 40 }],
                },
            ],
        };
        const rows = fillChain(
            withResidueRecipe,
            [],
            [
                { item_id: FUEL, rate: 40 },
                { item_id: PLASTIC, rate: 20 },
            ],
            new Set(),
        );
        const result = calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [] }), withResidueRecipe);

        expect(rows.find((row) => row.recipe_id === 9)?.rate).toBe(50);
        expect(result.exports.map((row) => row.itemId).sort()).toEqual([PLASTIC, FUEL].sort());
    });

    it('keeps a goal as leftover when another goal also consumes that item', () => {
        const rows = fillChain(
            data,
            [],
            [
                { item_id: PLATE, rate: 20 },
                { item_id: INGOT, rate: 30 },
            ],
            new Set(),
        );
        const exported = calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [] }), data).exports;

        expect(exported.find((row) => row.itemId === PLATE)?.rate).toBeCloseTo(20);
        expect(exported.find((row) => row.itemId === INGOT)?.rate).toBeCloseTo(30);
    });
});
