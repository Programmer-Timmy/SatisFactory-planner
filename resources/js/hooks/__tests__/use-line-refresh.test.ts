import { useLineSave } from '@/hooks/use-line-save';
import { useLineState } from '@/hooks/use-line-state';
import { reloadLine, saveLine } from '@/services/lines';
import type { LineData } from '@/types/models';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/services/lines', () => ({ saveLine: vi.fn(), reloadLine: vi.fn(), guardLeaving: vi.fn() }));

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
const newer: LineData = { ...line, updated_at: '2026-01-01T10:00:05.000000Z', steps: [{ ...step, rate: 20 }] };

const setup = () =>
    renderHook(() => {
        const state = useLineState(line);
        const save = useLineSave({
            demo: false,
            factoryId: 1,
            lineId: 2,
            updatedAt: line.updated_at,
            payload: state.payload,
            contentKey: state.contentKey,
            replaceLine: state.replaceLine,
        });

        return { ...state, ...save };
    });

describe('refreshing a line someone else saved', () => {
    let answer: (next: LineData) => void;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.mocked(saveLine).mockReset();
        vi.mocked(reloadLine)
            .mockReset()
            .mockImplementation((onSuccess) => {
                answer = onSuccess;
            });
    });
    afterEach(() => vi.useRealTimers());

    it('shows the new line without saving it back or offering an undo', () => {
        const { result } = setup();
        act(() => result.current.setSteps((rows) => rows.map((row) => ({ ...row, rate: 15 }))));
        act(() => result.current.setSteps((rows) => rows.map((row) => ({ ...row, rate: 10 }))));

        act(() => result.current.refresh());
        act(() => answer(newer));
        act(() => void vi.advanceTimersByTime(5000));

        expect(result.current.steps[0]).toMatchObject({ rate: 20, uid: 'saved' });
        expect(result.current.state).toBe('saved');
        expect(result.current.history.canUndo).toBe(false);
        expect(saveLine).not.toHaveBeenCalled();

        act(() => result.current.setName('Mine'));
        act(() => result.current.save());

        expect(vi.mocked(saveLine).mock.calls[0][3]).toBe(newer.updated_at);
    });

    it('sends a lasting key with a new row', () => {
        const { result } = setup();
        act(() => result.current.addGoal(1));
        const uid = result.current.goals[0].uid;

        act(() => result.current.save());
        act(() => vi.mocked(saveLine).mock.calls[0][4].onSuccess(newer.updated_at!));

        expect(vi.mocked(saveLine).mock.calls[0][2].goals[0].uid).toBe(uid);
        expect(result.current.goals[0].uid).toBe(uid);
        expect(result.current.state).toBe('saved');
    });

    it('does not fetch with unsaved changes', () => {
        const { result } = setup();
        act(() => result.current.setName('Mine'));

        act(() => result.current.refresh());

        expect(reloadLine).not.toHaveBeenCalled();
    });

    it('keeps an edit made while fetching and saves it with the old version', () => {
        const { result } = setup();
        act(() => result.current.refresh());
        act(() => result.current.setName('Mine'));

        act(() => answer(newer));
        act(() => result.current.save());

        expect(result.current.name).toBe('Mine');
        expect(result.current.steps[0].rate).toBe(10);
        expect(vi.mocked(saveLine).mock.calls[0][3]).toBe(line.updated_at);
    });

    it('ignores an answer older than what it has', () => {
        const { result } = setup();
        act(() => result.current.refresh());
        const late = answer;
        act(() => result.current.refresh());

        act(() => answer(newer));
        act(() => late(line));

        expect(result.current.steps[0].rate).toBe(20);
    });

    it('ignores the answer for a page that was left', () => {
        const { result } = setup();
        act(() => result.current.refresh());

        act(() => answer(undefined as unknown as LineData));
        act(() => answer({ ...newer, id: 3 }));

        expect(result.current.steps[0].rate).toBe(10);
    });

    it('stops saving a deleted line', () => {
        const { result } = setup();
        act(() => result.current.setName('Mine'));

        act(() => expect(result.current.markDeleted()).toBe(false));
        act(() => void vi.advanceTimersByTime(5000));

        expect(saveLine).not.toHaveBeenCalled();
        expect(result.current.saveError).toBe('This line was deleted.');
    });
});
