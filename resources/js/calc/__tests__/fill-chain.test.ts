import { fillChain, toCalcLine } from '@/lib/lines';
import { describe, expect, it } from 'vitest';
import { calculateLine } from '../line';
import { data, INGOT, ORE, PLATE, RESIDUE } from './fixtures';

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
});
