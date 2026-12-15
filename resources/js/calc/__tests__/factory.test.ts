import { describe, expect, it } from 'vitest';
import { calculateFactory, powerProduction } from '../factory';
import { data, INGOT, ORE, step } from './fixtures';

const smelting = { id: 1, steps: [step(1, 60)], extraPower: [] };
const plates = { id: 2, steps: [step(2, 40)], extraPower: [] };

describe('calculateFactory', () => {
    it('assigns exported items to the line that imports them', () => {
        const results = calculateFactory([smelting, plates], [{ importingLineId: 2, exportingLineId: 1, itemId: INGOT, rate: 60 }], data);

        expect(results.get(2)!.allocated).toEqual([{ exportingLineId: 1, itemId: INGOT, rate: 60 }]);
        expect(results.get(2)!.missing).toEqual([]);
    });

    it('never assigns more than the exporting line has left', () => {
        const smaller = { id: 1, steps: [step(1, 20)], extraPower: [] };
        const results = calculateFactory([smaller, plates], [{ importingLineId: 2, exportingLineId: 1, itemId: INGOT, rate: 60 }], data);

        expect(results.get(2)!.allocated[0].rate).toBeCloseTo(20);
        expect(results.get(2)!.missing).toEqual([{ itemId: INGOT, rate: 40 }]);
    });

    it('does not hand out the same export twice', () => {
        const other = { id: 3, steps: [step(2, 40)], extraPower: [] };
        const choices = [
            { importingLineId: 2, exportingLineId: 1, itemId: INGOT, rate: 60 },
            { importingLineId: 3, exportingLineId: 1, itemId: INGOT, rate: 60 },
        ];
        const results = calculateFactory([smelting, plates, other], choices, data);

        expect(results.get(2)!.allocated[0].rate).toBeCloseTo(60);
        expect(results.get(3)!.allocated).toEqual([]);
        expect(results.get(3)!.missing).toEqual([{ itemId: INGOT, rate: 60 }]);
    });

    it('does not take from other lines what its own miners already cover', () => {
        const miner = { id: 13, class_name: 'Build_MinerMk3_C', name: 'Miner', power_used: 45, power_generation: 0, extraction_rate: 240 };
        const mined = { ...plates, extractors: [{ itemId: INGOT, buildingId: 13, purity: 'normal' as const, count: 1, clockSpeed: 25 }] };
        const results = calculateFactory([smelting, mined], [{ importingLineId: 2, exportingLineId: 1, itemId: INGOT, rate: 60 }], {
            ...data,
            buildings: [...data.buildings, miner],
        });

        expect(results.get(2)!.allocated).toEqual([]);
        expect(results.get(2)!.missing).toEqual([]);
    });

    it('lets inactive lines neither supply nor take', () => {
        const choice = [{ importingLineId: 2, exportingLineId: 1, itemId: INGOT, rate: 60 }];

        expect(calculateFactory([{ ...smelting, active: false }, plates], choice, data).get(2)!.allocated).toEqual([]);
        expect(calculateFactory([smelting, { ...plates, active: false }], choice, data).get(2)!.allocated).toEqual([]);
    });

    it('still reports raw resources a line needs as missing', () => {
        const results = calculateFactory([smelting], [], data);

        expect(results.get(1)!.missing).toEqual([{ itemId: ORE, rate: 60 }]);
    });
});

describe('powerProduction', () => {
    it('sums generators by clock speed', () => {
        expect(powerProduction([{ buildingId: 4, count: 4, clockSpeed: 50 }], data)).toBeCloseTo(150);
    });

    it('adds 10 percent per power augmenter', () => {
        const plants = [
            { buildingId: 4, count: 4, clockSpeed: 100 },
            { buildingId: 5, count: 2, clockSpeed: 100 },
        ];

        expect(powerProduction(plants, data)).toBeCloseTo(300 * 1.2);
    });

    it('adds 30 percent per augmenter fueled with Alien Power Matrix', () => {
        const plants = [
            { buildingId: 4, count: 4, clockSpeed: 100 },
            { buildingId: 5, count: 1, clockSpeed: 100 },
            { buildingId: 5, count: 1, clockSpeed: 100, fueled: true },
        ];

        expect(powerProduction(plants, data)).toBeCloseTo(300 * 1.4);
    });
});
