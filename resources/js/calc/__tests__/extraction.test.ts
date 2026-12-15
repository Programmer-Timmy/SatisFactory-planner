import { describe, expect, it } from 'vitest';
import { extractionOptions, extractorsFor } from '../extraction';
import { calculateLine, extractionRate } from '../line';
import type { GameData } from '../types';
import { data as base, INGOT, ORE } from './fixtures';

const IRON_ORE = 20;
const WATER = 21;
const IRON_ORE_CLASS = 'Desc_OreIron_C';
const WATER_CLASS = 'Desc_Water_C';

const data: GameData = {
    ...base,
    items: [
        { id: IRON_ORE, class_name: IRON_ORE_CLASS, name: 'Iron Ore', form: 'RF_SOLID' },
        { id: WATER, class_name: WATER_CLASS, name: 'Water', form: 'RF_LIQUID' },
    ],
    buildings: [
        ...base.buildings,
        {
            id: 11,
            class_name: 'Build_MinerMk1_C',
            name: 'Miner Mk.1',
            power_used: 5,
            power_generation: 0,
            extraction_rate: 60,
            extracts: [IRON_ORE_CLASS],
        },
        {
            id: 12,
            class_name: 'Build_MinerMk2_C',
            name: 'Miner Mk.2',
            power_used: 15,
            power_generation: 0,
            extraction_rate: 120,
            extracts: [IRON_ORE_CLASS],
        },
        {
            id: 13,
            class_name: 'Build_MinerMk3_C',
            name: 'Miner Mk.3',
            power_used: 45,
            power_generation: 0,
            extraction_rate: 240,
            extracts: [IRON_ORE_CLASS],
        },
        {
            id: 14,
            class_name: 'Build_WaterPump_C',
            name: 'Water Extractor',
            power_used: 20,
            power_generation: 0,
            extraction_rate: 120,
            extracts: [WATER_CLASS],
        },
        {
            id: 15,
            class_name: 'Build_FrackingSmasher_C',
            name: 'Resource Well Pressurizer',
            power_used: 150,
            power_generation: 0,
            extracts: [WATER_CLASS],
        },
        {
            id: 16,
            class_name: 'Build_FrackingExtractor_C',
            name: 'Resource Well Extractor',
            power_used: 0,
            power_generation: 0,
            extraction_rate: 60,
            extracts: [WATER_CLASS],
        },
    ],
};
const miner = (id: number) => data.buildings.find((building) => building.id === id)!;

describe('extractionRate', () => {
    it('follows the game table for every miner, purity and clock speed', () => {
        expect([1, 2, 3].map((tier) => ['impure', 'normal', 'pure'].map((purity) => extractionRate(miner(10 + tier), purity as never, 100)))).toEqual(
            [
                [30, 60, 120],
                [60, 120, 240],
                [120, 240, 480],
            ],
        );
        expect(extractionRate(miner(13), 'pure', 250)).toBe(1200);
    });

    it('ignores purity for the water extractor but not for a resource well', () => {
        expect(extractionRate(miner(14), 'pure', 100)).toBe(120);
        expect(['impure', 'normal', 'pure'].map((purity) => extractionRate(miner(16), purity as never, 100))).toEqual([30, 60, 120]);
    });
});

describe('extractorsFor', () => {
    it('gives miners for ores, the water extractor for water and nothing for made items', () => {
        expect(extractorsFor(data, IRON_ORE).map((building) => building.id)).toEqual([11, 12, 13]);
        expect(extractorsFor(data, WATER).map((building) => building.id)).toEqual([14, 15, 16]);
        expect(extractorsFor({ ...data, items: [{ id: 30, class_name: 'Desc_IronPlate_C', name: 'Iron Plate', form: 'RF_SOLID' }] }, 30)).toEqual([]);
    });
});

describe('extractionOptions', () => {
    it('sorts by power and splits the last machine into a lower clock', () => {
        const options = extractionOptions(data, IRON_ORE, 'normal', 270);
        const mk1 = options.find((option) => option.building.id === 11 && option.clockSpeed === 100)!;

        expect(mk1.build).toEqual({ full: 4, clock: 100, partialClock: 50 });
        expect(mk1.buildings).toBe(5);
        expect(options.map((option) => option.power)).toEqual([...options.map((option) => option.power)].sort((a, b) => a - b));
    });
});

describe('resource wells', () => {
    const well = (pressurizerClock: number | null, extractorClock: number) => [
        ...(pressurizerClock === null ? [] : [{ itemId: WATER, buildingId: 15, purity: 'normal' as const, count: 1, clockSpeed: pressurizerClock }]),
        { itemId: WATER, buildingId: 16, purity: 'pure' as const, count: 2, clockSpeed: extractorClock },
        { itemId: WATER, buildingId: 16, purity: 'impure' as const, count: 1, clockSpeed: extractorClock },
    ];

    it('lets the clock of the Pressurizer set the output of every extractor, whatever purity', () => {
        const result = calculateLine({ id: 1, steps: [], extraPower: [], extractors: well(200, 100) }, data);

        expect(result.extracted).toEqual([{ itemId: WATER, rate: 2 * 60 * 2 * 2 + 60 * 0.5 * 2 }]);
    });

    it('gives nothing without a Pressurizer', () => {
        const result = calculateLine({ id: 1, steps: [], extraPower: [], extractors: well(null, 250) }, data);

        expect(result.extracted).toEqual([{ itemId: WATER, rate: 0 }]);
        expect(result.exports).toEqual([]);
    });
});

describe('calculateLine with extractors', () => {
    it('takes the power of a well from its pressurizer and the water from its extractors', () => {
        const extractors = [
            { itemId: WATER, buildingId: 15, purity: 'normal' as const, count: 1, clockSpeed: 100 },
            { itemId: WATER, buildingId: 16, purity: 'pure' as const, count: 3, clockSpeed: 100 },
        ];
        const result = calculateLine({ id: 1, steps: [], extraPower: [], extractors }, data);

        expect(result.extracted).toEqual([{ itemId: WATER, rate: 360 }]);
        expect(result.power).toBeCloseTo(150);
    });

    it('reports what is extracted and adds the miner power', () => {
        const result = calculateLine(
            { id: 1, steps: [], extraPower: [], extractors: [{ itemId: IRON_ORE, buildingId: 12, purity: 'pure', count: 2, clockSpeed: 200 }] },
            data,
        );

        expect(result.extracted).toEqual([{ itemId: IRON_ORE, rate: 960 }]);
        expect(result.exports).toEqual([{ itemId: IRON_ORE, rate: 960 }]);
        expect(result.power).toBeCloseTo(2 * 15 * Math.pow(2, 1.321928), 5);
    });

    it('keeps only what the line does not need as left over', () => {
        const step = { recipeId: 1, rate: 30, clockSpeed: 100, useSomersloop: false };
        const result = calculateLine(
            { id: 1, steps: [step], extraPower: [], extractors: [{ itemId: ORE, buildingId: 12, purity: 'normal', count: 1, clockSpeed: 100 }] },
            data,
        );

        expect(result.imports).toEqual([{ itemId: ORE, rate: 30 }]);
        expect(result.exports.sort((a, b) => a.itemId - b.itemId)).toEqual([
            { itemId: ORE, rate: 90 },
            { itemId: INGOT, rate: 30 },
        ]);
    });

    it('feeds the line from its own miners before it calls anything an input', () => {
        const step = { recipeId: 1, rate: 30, clockSpeed: 100, useSomersloop: false };
        const group = { itemId: ORE, buildingId: 12, purity: 'normal' as const, count: 1, clockSpeed: 100 };
        const flows = (count: number) =>
            calculateLine({ id: 1, steps: [step], extraPower: [], extractors: [{ ...group, count }] }, data).flows.map(
                ({ from, to, itemId, rate, supplier }) => ({ from, to, itemId, rate, supplier }),
            );

        expect(flows(1)).toContainEqual({ from: null, to: 0, itemId: ORE, rate: 30, supplier: 'mined:0' });
        expect(flows(1)).toContainEqual({ from: null, to: null, itemId: ORE, rate: 90, supplier: 'mined:0' });
        expect(flows(0).filter((flow) => flow.supplier)).toEqual([]);
    });

    it('names the other lines that cover what the miners do not', () => {
        const step = { recipeId: 1, rate: 30, clockSpeed: 100, useSomersloop: false };
        const result = calculateLine(
            {
                id: 1,
                steps: [step],
                extraPower: [],
                imports: [{ lineId: 7, itemId: ORE, rate: 10 }],
            },
            data,
        );

        expect(result.flows.filter((flow) => flow.from === null).map(({ rate, supplier }) => ({ rate, supplier }))).toEqual([
            { rate: 10, supplier: 7 },
            { rate: 20, supplier: undefined },
        ]);
    });
});
