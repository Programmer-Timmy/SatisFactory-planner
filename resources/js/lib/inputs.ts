import type { ImportRow } from '@/types/models';

const EPSILON = 1e-6;

export function inputStatus(need: number, taken: ImportRow[], extracted: number, free: (row: ImportRow) => number) {
    const shortfall = need - taken.reduce((sum, row) => sum + Number(row.rate), 0) - extracted;
    const over = taken.some((row) => Number(row.rate) > free(row) + EPSILON);

    return { shortfall: Math.max(shortfall, 0), over, open: shortfall > EPSILON || over };
}
