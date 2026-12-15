import { balanceChain, fillChain, toCalcLine } from '@/lib/lines';
import { describe, expect, it } from 'vitest';
import { calculateLine } from '../line';
import { data, FUEL, INGOT, OIL, ORE, PLASTIC, PLATE, RESIDUE } from './fixtures';

describe('fillChain', () => {
    it('adds every step a goal needs and stops at raw items', () => {
        const rows = fillChain(data, [], [{ item_id: PLATE, rate: 20 }], new Map());

        expect(rows.map((row) => [row.recipe_id, row.rate])).toEqual([
            [2, 20],
            [1, 30],
        ]);
    });

    it('does not add steps for sourced items', () => {
        const rows = fillChain(data, [], [{ item_id: PLATE, rate: 20 }], new Map([[INGOT, 30]]));

        expect(rows).toHaveLength(1);
    });

    it('only adds what an item that is partly supplied still misses', () => {
        const rows = fillChain(data, [], [{ item_id: PLATE, rate: 20 }], new Map([[INGOT, 10]]));

        expect(rows.find((row) => row.recipe_id === 1)?.rate).toBe(20);
    });

    it('spreads demand over the chosen steps that make an item', () => {
        const step = (rate: number) => ({ recipe_id: 1, rate, clock_speed: 100, use_somersloop: false, is_built: false, is_tested: false });
        const rows = balanceChain(data, [step(10), step(30), { ...step(500), recipe_id: 2 }], [{ item_id: PLATE, rate: 40 }], new Map());

        expect(rows.map((row) => [row.recipe_id, row.rate])).toEqual([
            [1, 15],
            [1, 45],
            [2, 40],
        ]);
    });

    it('raises an existing step instead of adding a duplicate', () => {
        const existing = { recipe_id: 1, rate: 30, clock_speed: 100, use_somersloop: false, is_built: false, is_tested: false };
        const rows = fillChain(data, [existing], [{ item_id: PLATE, rate: 40 }], new Map([[ORE, 60]]));

        expect(rows.find((row) => row.recipe_id === 1)?.rate).toBe(60);
    });

    it('does not use a recipe that only makes the item as a by-product', () => {
        expect(fillChain(data, [], [{ item_id: RESIDUE, rate: 10 }], new Map())).toEqual([]);
    });

    it('falls back to a converter recipe for a goal item but not for inputs', () => {
        const converter = { id: 6, class_name: 'Build_Converter_C', name: 'Converter', power_used: 0, power_generation: 0 };
        const withConverter = {
            ...data,
            buildings: [...data.buildings, converter],
            recipes: [
                ...data.recipes,
                {
                    id: 9,
                    class_name: 'Recipe_Test_C',
                    name: 'Ore (Plate)',
                    is_alternate: false,
                    building_id: 6,
                    ingredients: [{ item_id: PLATE, rate: 10 }],
                    products: [{ item_id: ORE, rate: 10 }],
                },
            ],
        };

        expect(fillChain(withConverter, [], [{ item_id: ORE, rate: 10 }], new Map()).map((row) => row.recipe_id)).toEqual([9, 2, 1]);
        expect(fillChain(withConverter, [], [{ item_id: INGOT, rate: 10 }], new Map()).map((row) => row.recipe_id)).toEqual([1]);
    });

    it('does not add a converter for a goal that mined surplus already covers', () => {
        const withConverter = {
            ...data,
            buildings: [...data.buildings, { id: 6, class_name: 'Build_Converter_C', name: 'Converter', power_used: 0, power_generation: 0 }],
            recipes: [
                ...data.recipes,
                {
                    id: 9,
                    class_name: 'Recipe_OreFromPlate_C',
                    name: 'Ore (Plate)',
                    is_alternate: false,
                    building_id: 6,
                    ingredients: [{ item_id: PLATE, rate: 10 }],
                    products: [{ item_id: ORE, rate: 10 }],
                },
            ],
        };
        const mined = [{ item_id: ORE, building_id: 5, purity: 'normal' as const, count: 2, clock_speed: 100 }];
        const miner = {
            ...withConverter,
            buildings: [
                ...withConverter.buildings,
                { id: 5, class_name: 'Build_MinerMk1_C', name: 'Miner', power_used: 5, power_generation: 0, extraction_rate: 60 },
            ],
        };

        expect(fillChain(miner, [], [{ item_id: ORE, rate: 100 }], new Map([[ORE, 120]]), [], mined)).toEqual([]);
        expect(balanceChain(miner, [], [{ item_id: ORE, rate: 100 }], new Map([[ORE, 120]]), mined)).toEqual([]);
    });

    it('leaves no tiny shortfall behind when rates do not divide evenly', () => {
        const rows = fillChain(data, [], [{ item_id: PLATE, rate: 10 }], new Map());

        expect(calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [] }), data).imports).toEqual([{ itemId: ORE, rate: 15 }]);
    });

    it('lets a by-product cover a step instead of leaving it unused', () => {
        const withResidueRecipe = {
            ...data,
            recipes: [
                ...data.recipes,
                {
                    id: 9,
                    class_name: 'Recipe_Test_C',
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
            new Map(),
        );
        const result = calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [] }), withResidueRecipe);

        expect(rows.find((row) => row.recipe_id === 9)?.rate).toBe(50);
        expect(result.exports.map((row) => row.itemId).sort()).toEqual([PLASTIC, FUEL].sort());
    });

    it('balances the chain around the recipes the user picked', () => {
        const withAlternate = {
            ...data,
            recipes: [
                ...data.recipes,
                {
                    id: 9,
                    class_name: 'Recipe_Test_C',
                    name: 'Alternate: Plate',
                    is_alternate: true,
                    building_id: 2,
                    ingredients: [{ item_id: INGOT, rate: 20 }],
                    products: [{ item_id: PLATE, rate: 20 }],
                },
            ],
        };
        const existing = (recipe_id: number, rate: number) => ({
            recipe_id,
            rate,
            clock_speed: 150,
            use_somersloop: false,
            is_built: true,
            is_tested: false,
        });
        const rows = balanceChain(withAlternate, [existing(9, 5), existing(1, 999), existing(3, 10)], [{ item_id: PLATE, rate: 40 }], new Map());

        expect(rows.map((row) => [row.recipe_id, row.rate, row.clock_speed, row.is_built])).toEqual([
            [9, 40, 150, true],
            [1, 40, 150, true],
        ]);
    });

    it('keeps a goal as leftover when another goal also consumes that item', () => {
        const rows = fillChain(
            data,
            [],
            [
                { item_id: PLATE, rate: 20 },
                { item_id: INGOT, rate: 30 },
            ],
            new Map(),
        );
        const exported = calculateLine(toCalcLine({ id: 0, steps: rows, extra_power: [] }), data).exports;

        expect(exported.find((row) => row.itemId === PLATE)?.rate).toBeCloseTo(20);
        expect(exported.find((row) => row.itemId === INGOT)?.rate).toBeCloseTo(30);
    });
});
