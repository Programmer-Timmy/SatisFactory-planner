import { useLineSave } from '@/hooks/use-line-save';
import { payloadOf, useLineState } from '@/hooks/use-line-state';
import type { Skipped } from '@/lib/line-changes';
import { fetchLine, HttpError, keepPage, sendChanges } from '@/services/lines';
import type { LineData } from '@/types/models';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/services/lines', async (original) => ({
    keepPage: vi.fn(),
    HttpError: (await original<typeof import('@/services/lines')>()).HttpError,
    fetchLine: vi.fn(),
    sendChanges: vi.fn(),
    guardLeaving: vi.fn(),
}));

const step = { uid: 'saved', recipe_id: 1, rate: 10, clock_speed: 100, somersloops: 0, is_built: false, is_tested: false };
const line: LineData = {
    id: 2,
    name: 'Plates',
    is_active: true,
    updated_at: '2026-01-01T10:00:00.000000Z',
    goals: [],
    steps: [step],
    extra_power: [],
    extractors: [],
    imports: [],
};
const skipped: Skipped = { line: [], goals: [], steps: [], extractors: [], extra_power: [], imports: [] };
const page = (line: LineData) => ({ line, otherLines: [] });
const ok = () => ({ ...page(server), skipped });

let server: LineData;

const setup = () =>
    renderHook(() => {
        const state = useLineState(line);
        const save = useLineSave({
            demo: false,
            factoryId: 1,
            lineId: 2,
            updatedAt: line.updated_at,
            payload: state.payload,
            payloadOf,
            replaceContent: state.replaceContent,
            restores: state.restores,
        });

        return { ...state, ...save };
    });

const wait = (ms = 400) => act(() => vi.advanceTimersByTimeAsync(ms));
const sent = (call: number) => vi.mocked(sendChanges).mock.calls[call][2];
const rate = (value: number) => (rows: ReturnType<typeof useLineState>['steps']) => rows.map((row) => ({ ...row, rate: value }));

describe('saving changes', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        server = { ...line, updated_at: '2026-01-01T10:00:05.000000Z' };
        vi.mocked(sendChanges)
            .mockReset()
            .mockImplementation(async () => ok());
        vi.mocked(fetchLine)
            .mockReset()
            .mockImplementation(async () => page(server));
    });
    afterEach(() => vi.useRealTimers());

    it('sends only the changes shortly after an edit, and not live without a connection', async () => {
        const { result } = setup();
        await wait();
        act(() => result.current.setSteps(rate(20)));
        server = { ...server, steps: [{ ...step, rate: 20 }] };
        await wait();

        expect(sent(0)).toEqual({ steps: { add: [], update: [{ uid: 'saved', rate: { old: 10, value: 20 } }], delete: [] }, live: false });
        expect(result.current.state).toBe('saved');
        expect(result.current.history.canUndo).toBe(true);
    });

    it('is live while connected, but not for undo', async () => {
        const { result } = setup();
        act(() => result.current.onConnection(true));
        server = { ...line };
        await wait(1000);
        act(() => result.current.setName('Mine'));
        server = { ...line, name: 'Mine' };
        await wait(1000);
        act(() => result.current.history.undo());
        server = { ...line };
        await wait();

        expect([sent(0).live, sent(1).live]).toEqual([true, false]);
    });

    it('shows what others changed while it keeps its own edit', async () => {
        const { result } = setup();
        await wait();
        act(() => result.current.setName('Mine'));
        server = { ...server, steps: [{ ...step, rate: 20 }] };

        await act(async () => result.current.refresh());

        expect(result.current).toMatchObject({ name: 'Mine', state: 'dirty' });
        expect(result.current.steps[0].rate).toBe(20);
        expect(result.current.history.canUndo).toBe(false);
    });

    it('drops a fetch that was overtaken by a save', async () => {
        const { result } = setup();
        await wait();
        let answer: (next: ReturnType<typeof page>) => void;
        vi.mocked(fetchLine).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
        act(() => result.current.refresh());
        act(() => result.current.setName('Mine'));
        server = { ...server, name: 'Mine' };
        await wait();

        await act(async () => answer(page({ ...line, updated_at: '2026-01-01T10:00:09.000000Z' })));

        expect(result.current.name).toBe('Mine');
    });

    it('fetches first and then retries after a lost answer, with its own value as old', async () => {
        const { result } = setup();
        await wait();
        vi.mocked(sendChanges).mockRejectedValueOnce(new TypeError('offline'));
        act(() => result.current.setSteps(rate(20)));
        await wait();
        expect(result.current.state).toBe('error');

        act(() => result.current.setSteps(rate(30)));
        server = { ...server, steps: [{ ...step, rate: 20 }] };
        await wait(2000);

        expect(sent(1)).toEqual({ steps: { add: [], update: [{ uid: 'saved', rate: { old: 20, value: 30 } }], delete: [] }, live: false });
        expect(result.current.refused).toEqual([]);
    });

    it('takes the value of someone else when it is refused', async () => {
        const { result } = setup();
        await wait();
        vi.mocked(sendChanges).mockImplementationOnce(async () => ({ ...ok(), skipped: { ...skipped, line: [{ field: 'name' }] } }));
        act(() => result.current.setName('Mine'));
        server = { ...server, name: 'Theirs' };
        await wait();

        expect(result.current).toMatchObject({ name: 'Theirs', state: 'saved', refused: [{ kind: 'line', field: 'name' }] });
    });

    it('waits for another edit after a rejected value', async () => {
        const { result } = setup();
        await wait();
        vi.mocked(sendChanges).mockRejectedValueOnce(new HttpError(422, 'The name is required.'));
        act(() => result.current.setName(''));
        await wait(60000);
        expect(result.current).toMatchObject({ state: 'error', saveError: 'The name is required.' });
        expect(sendChanges).toHaveBeenCalledTimes(1);

        act(() => result.current.setName('Mine'));
        server = { ...server, name: 'Mine' };
        await wait();

        expect(result.current.state).toBe('saved');
    });

    it('sends a lasting key with a new row', async () => {
        const { result } = setup();
        await wait();
        act(() => result.current.addGoal(1, 5));
        const uid = result.current.goals[0].uid;
        server = { ...server, goals: [{ uid, item_id: 1, rate: 5 }] };
        await wait();

        expect(sent(0).goals).toEqual({ add: [{ uid, item_id: 1, rate: 5, position: 0 }], update: [], delete: [] });
        expect(result.current.goals.map((goal) => goal.uid)).toEqual([uid]);
    });

    it('ignores an answer that is older or for another line', async () => {
        const { result } = setup();
        await wait();

        for (const answer of [
            { ...line, updated_at: '2025-01-01T10:00:00.000000Z', name: 'Old' },
            { ...server, id: 3, name: 'Other' },
        ]) {
            vi.mocked(fetchLine).mockResolvedValueOnce(page(answer));
            await act(async () => result.current.refresh());
        }

        expect(result.current.name).toBe('Plates');
    });

    it('does not fetch again after a save and keeps the page current', async () => {
        const { result } = setup();
        await wait();
        act(() => result.current.setName('Mine'));
        server = { ...server, name: 'Mine' };
        await wait();

        expect(fetchLine).toHaveBeenCalledTimes(1);
        expect(keepPage).toHaveBeenLastCalledWith(expect.objectContaining({ line: server }));
    });

    it('fetches again when a signal arrived during a save', async () => {
        const { result } = setup();
        await wait();
        let answer: () => void;
        vi.mocked(sendChanges).mockImplementationOnce(() => new Promise((resolve) => (answer = () => resolve(ok()))));
        act(() => result.current.setName('Mine'));
        server = { ...server, name: 'Mine' };
        await wait();
        act(() => result.current.refresh());

        await act(async () => answer());

        expect(fetchLine).toHaveBeenCalledTimes(2);
    });

    it('tries a failed fetch again', async () => {
        vi.mocked(fetchLine).mockRejectedValueOnce(new TypeError('offline'));
        const { result } = setup();
        server = { ...server, name: 'Theirs' };
        await wait(2500);

        expect(result.current.name).toBe('Theirs');
    });

    it('adds a goal again that was brought back after a delete without an answer', async () => {
        const { result } = setup();
        await wait();
        act(() => result.current.addGoal(1, 5));
        const goals = result.current.goals;
        server = { ...server, goals };
        await wait(1000);
        vi.mocked(sendChanges).mockRejectedValueOnce(new TypeError('offline'));
        act(() => result.current.setGoals([]));
        server = { ...server, goals: [] };
        await wait();
        act(() => result.current.history.undo());
        vi.mocked(sendChanges).mockImplementationOnce(async () => ({ ...page({ ...server, goals }), skipped }));
        await wait(2500);

        expect(sent(2).goals).toMatchObject({ add: [{ uid: goals[0].uid }] });
        expect(result.current.goals).toHaveLength(1);
    });

    it('stops saving a deleted line', async () => {
        const { result } = setup();
        await wait();
        act(() => result.current.setName('Mine'));

        act(() => expect(result.current.markDeleted()).toBe(false));
        await wait(60000);

        expect(sendChanges).not.toHaveBeenCalled();
        expect(result.current.saveError).toBe('This line was deleted.');
    });
});
