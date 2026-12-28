import { describeRefused, diffLine, rebaseLine, refusedOf, type Skipped } from '@/lib/line-changes';
import type { LinePayload } from '@/services/lines';
import { describe, expect, it } from 'vitest';

const step = { uid: 'a', recipe_id: 1, rate: 10, clock_speed: 100, somersloops: 0, is_built: false, is_tested: false };
const input = { exporting_line_id: 5, item_id: 7, rate: 1 };
const line: LinePayload = { name: 'Plates', is_active: true, goals: [], steps: [step], extra_power: [], extractors: [], imports: [] };
const withStep = (patch: Partial<typeof step>, from = line): LinePayload => ({ ...from, steps: [{ ...from.steps[0], ...patch } as typeof step] });
const none: Skipped = { line: [], goals: [], steps: [], extractors: [], extra_power: [], imports: [] };

describe('diffLine', () => {
    it('is empty when nothing changed, also with other decimals or a trailing space', () => {
        expect(diffLine(line, { ...withStep({ rate: 10.00001 }), name: 'Plates ' })).toBeNull();
    });

    it('sends only the changed fields with their old value', () => {
        expect(diffLine(line, withStep({ rate: 20 }))).toEqual({
            steps: { add: [], update: [{ uid: 'a', rate: { old: 10, value: 20 } }], delete: [] },
        });
    });

    it('adds and deletes rows by their key', () => {
        const next = { ...line, steps: [{ ...step, uid: 'b' }], imports: [input] };

        expect(diffLine(line, next)).toEqual({
            steps: { add: [{ ...step, uid: 'b', position: 0 }], update: [], delete: ['a'] },
            imports: { add: [input], update: [], delete: [] },
        });
        expect(diffLine(next, { ...next, imports: [] })).toEqual({
            imports: { add: [], update: [], delete: [{ exporting_line_id: 5, item_id: 7 }] },
        });
    });
});

describe('rebaseLine', () => {
    it('takes what others changed and keeps what is not saved yet', () => {
        const other = { ...step, uid: 'b' };
        const server = { ...withStep({ clock_speed: 50 }), name: 'Theirs', steps: [{ ...step, clock_speed: 50 }, other] };
        const merged = rebaseLine(line, withStep({ rate: 20 }), server, []);

        expect(merged.local.name).toBe('Theirs');
        expect(merged.local.steps).toEqual([{ ...step, rate: 20, clock_speed: 50 }, other]);
        expect(diffLine(merged.base, merged.local)).toEqual(diffLine(line, withStep({ rate: 20 })));
    });

    it('keeps the old value of a field both changed, so the server decides', () => {
        const merged = rebaseLine(line, withStep({ rate: 20 }), withStep({ rate: 30 }), []);

        expect(merged.local.steps[0].rate).toBe(20);
        expect(merged.base.steps[0].rate).toBe(10);
    });

    it('knows its own value from a request without an answer', () => {
        const merged = rebaseLine(line, withStep({ rate: 25 }), withStep({ rate: 20 }), [{ base: line, sent: withStep({ rate: 20 }) }]);

        expect(diffLine(merged.base, merged.local)).toEqual({
            steps: { add: [], update: [{ uid: 'a', rate: { old: 20, value: 25 } }], delete: [] },
        });
    });

    it('does not add a row twice and still deletes one that was added without an answer', () => {
        const empty = { ...line, steps: [] };

        const lost = [{ base: empty, sent: line }];

        expect(diffLine(rebaseLine(empty, line, line, lost).base, line)).toBeNull();
        const deleted = rebaseLine(empty, empty, line, lost);
        expect(deleted.local.steps).toEqual([]);
        expect(diffLine(deleted.base, deleted.local)?.steps).toMatchObject({ delete: ['a'] });
    });

    it('adds a row again that was brought back after a delete without an answer', () => {
        const gone = { ...line, steps: [] };
        const merged = rebaseLine(line, line, gone, [{ base: line, sent: gone }]);

        expect(merged.local.steps).toEqual([step]);
        expect(diffLine(merged.base, merged.local)?.steps).toMatchObject({ add: [{ uid: 'a', position: 0 }] });
    });

    it('lets a delete win over an edit', () => {
        const gone = { ...line, steps: [] };
        const merged = rebaseLine(line, withStep({ rate: 20 }), gone, []);

        expect(merged.local.steps).toEqual([]);
        expect(diffLine(merged.base, merged.local)).toBeNull();
        expect(merged.removed).toHaveLength(1);
        expect(rebaseLine(line, line, gone, []).removed).toEqual([]);
        expect(rebaseLine(line, gone, withStep({ rate: 20 }), []).local.steps).toEqual([]);
    });
});

describe('refusedOf', () => {
    const sent = withStep({ rate: 20 });
    const theirs = withStep({ rate: 30 });
    const skipped = { ...none, steps: [{ uid: 'a', field: 'rate' }] };

    it('names what was not applied', () => {
        const names = { recipe: new Map([[1, { name: 'Iron Plate' }]]), item: new Map(), building: new Map() };

        expect(describeRefused(refusedOf(sent, theirs, skipped, []), names)).toBe('Iron Plate step (rate)');
        expect(refusedOf(sent, { ...line, steps: [] }, { ...none, steps: [{ uid: 'a', deleted: true }] }, [])).toEqual([
            { kind: 'steps', row: sent.steps[0], field: undefined },
        ]);
    });

    it('leaves out its own value', () => {
        expect(refusedOf(sent, theirs, skipped, [{ base: line, sent: theirs }])).toEqual([]);
    });
});
