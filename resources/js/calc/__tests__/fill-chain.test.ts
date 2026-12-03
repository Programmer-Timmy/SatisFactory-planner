import { fillChain } from '@/lib/lines';
import { describe, expect, it } from 'vitest';
import { data, INGOT, ORE, PLATE } from './fixtures';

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
});
