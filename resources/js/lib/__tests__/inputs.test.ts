import { inputStatus } from '@/lib/inputs';
import { describe, expect, it } from 'vitest';

const take = (rate: number) => ({ exporting_line_id: 1, item_id: 1, rate });

describe('inputStatus', () => {
    it('is open while an input is not fully supplied', () => {
        expect(inputStatus(30, [take(10)], 5, () => 100)).toEqual({ shortfall: 15, over: false, open: true });
    });

    it('is covered when lines and miners together supply it', () => {
        expect(inputStatus(30, [take(10)], 20, () => 100)).toMatchObject({ shortfall: 0, open: false });
    });

    it('ignores rounding noise', () => {
        expect(inputStatus(0.3, [take(0.1 + 0.2)], 0, () => 100).open).toBe(false);
    });

    it('is open when a line is asked for more than it has free', () => {
        expect(inputStatus(10, [take(10)], 0, () => 4)).toMatchObject({ shortfall: 0, over: true, open: true });
    });
});
