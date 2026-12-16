import { leftovers, powerSlices, summarizeLines, type LineSummary } from '@/lib/factory-summary';
import type { LineData } from '@/types/models';
import { describe, expect, it } from 'vitest';

const line = (id: number, active = true): LineData =>
    ({
        id,
        name: `Line ${id}`,
        is_active: active,
        goals: [{ item_id: 7, rate: '12.5' }],
        steps: [
            { is_built: true, is_tested: false },
            { is_built: false, is_tested: false },
        ],
        extra_power: [],
        extractors: [],
        imports: [],
    }) as unknown as LineData;

const summary = (id: number, power: number, active = true): LineSummary => ({
    line: line(id, active),
    power,
    steps: 0,
    built: 0,
    tested: 0,
    outputs: [],
});

describe('summarizeLines', () => {
    it('counts steps and reads power from the results', () => {
        const [row] = summarizeLines([line(1)], new Map([[1, { power: 30 }]]));

        expect(row).toMatchObject({ power: 30, steps: 2, built: 1, tested: 0, outputs: [{ itemId: 7, rate: 12.5 }] });
    });

    it('uses zero power without results', () => {
        expect(summarizeLines([line(1)], null)[0].power).toBe(0);
    });
});

describe('powerSlices', () => {
    it('skips inactive and powerless lines', () => {
        const { slices, rest } = powerSlices([summary(1, 10), summary(2, 5, false), summary(3, 0)]);

        expect(slices.map((slice) => slice.key)).toEqual(['1']);
        expect(rest).toEqual([]);
    });

    it('keeps 8 series without an other slice', () => {
        const { slices } = powerSlices(Array.from({ length: 8 }, (_, i) => summary(i + 1, i + 1)));

        expect(slices).toHaveLength(8);
        expect(slices.at(-1)?.key).not.toBe('other');
    });

    it('groups the smallest lines into other past 8 lines', () => {
        const { slices, rest } = powerSlices(Array.from({ length: 10 }, (_, i) => summary(i + 1, i + 1)));

        expect(slices).toHaveLength(8);
        expect(slices.at(-1)).toMatchObject({ key: 'other', name: 'Other (3)', power: 6, color: 'var(--muted-foreground)' });
        expect(rest.map((item) => item.line.id).sort((a, b) => a - b)).toEqual([1, 2, 3]);
    });
});

describe('leftovers', () => {
    const results = new Map([
        [1, { exports: [{ itemId: 5, rate: 10 }], allocated: [] }],
        [2, { exports: [], allocated: [{ exportingLineId: 1, itemId: 5, rate: 4 }] }],
    ]) as never;

    it('subtracts what other lines take', () => {
        expect(leftovers([line(1), line(2)], results)).toEqual([{ line: expect.objectContaining({ id: 1 }), itemId: 5, rate: 6 }]);
    });

    it('drops fully used output and inactive lines', () => {
        const used = new Map([
            [1, { exports: [{ itemId: 5, rate: 4 }], allocated: [] }],
            [2, { exports: [], allocated: [{ exportingLineId: 1, itemId: 5, rate: 4 }] }],
        ]) as never;

        expect(leftovers([line(1), line(2)], used)).toEqual([]);
        expect(leftovers([line(1, false)], results)).toEqual([]);
        expect(leftovers([line(1)], null)).toEqual([]);
    });
});
