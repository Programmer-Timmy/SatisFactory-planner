import type { GameData } from '@/calc';
import { exportLine, parseLineFile } from '@/lib/line-file';
import { describe, expect, it } from 'vitest';

const data = (offset: number): GameData => ({
    version: 'test',
    items: [{ id: offset + 1, class_name: 'Desc_Plate_C', name: 'Plate', form: 'RF_SOLID' }],
    buildings: [{ id: offset + 2, class_name: 'Build_Miner_C', name: 'Miner', power_used: 5, power_generation: 0 }],
    recipes: [
        { id: offset + 3, class_name: 'Recipe_Plate_C', name: 'Plate', is_alternate: false, building_id: offset + 2, ingredients: [], products: [] },
    ],
});
const content = {
    goals: [{ id: 7, item_id: 1, rate: 20 }],
    steps: [{ id: 8, recipe_id: 3, rate: 20, clock_speed: 150, use_somersloop: true, is_built: true, is_tested: false }],
    extraPower: [{ id: 9, building_id: 2, count: 4, clock_speed: 100 }],
    extractors: [{ id: 5, item_id: 1, building_id: 2, purity: 'pure' as const, count: 3, clock_speed: 200 }],
};

describe('line files', () => {
    it('moves a line to an install with other ids, without database ids', () => {
        const result = parseLineFile(data(100), exportLine(data(0), 'Plates', content));

        expect(result).toEqual({
            name: 'Plates',
            skipped: 0,
            goals: [{ item_id: 101, rate: 20 }],
            steps: [{ recipe_id: 103, rate: 20, clock_speed: 150, use_somersloop: true, is_built: true, is_tested: false }],
            extraPower: [{ building_id: 102, count: 4, clock_speed: 100 }],
            extractors: [{ item_id: 101, building_id: 102, purity: 'pure', count: 3, clock_speed: 200 }],
        });
    });

    it('skips unknown entries and keeps numbers within the allowed range', () => {
        const file = {
            type: 'satisfactory-planner-line',
            version: 1,
            steps: [{ recipe: 'Recipe_Gone_C' }, { recipe: 'Recipe_Plate_C', rate: -5, clock_speed: 900 }],
        };
        const result = parseLineFile(data(0), JSON.stringify(file));

        expect(result.skipped).toBe(1);
        expect(result.steps).toMatchObject([{ rate: 0, clock_speed: 250 }]);
    });

    it('rejects other files', () => {
        expect(() => parseLineFile(data(0), 'nope')).toThrow('not valid JSON');
        expect(() => parseLineFile(data(0), '{"production":[]}')).toThrow('not a production line export');
    });
});
