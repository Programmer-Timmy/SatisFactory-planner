import { useHistory } from '@/hooks/use-history';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('useHistory', () => {
    const restore = vi.fn();
    const setup = () => renderHook(({ value }) => useHistory(value, String(value), restore), { initialProps: { value: 1 } });
    const change = (hook: ReturnType<typeof setup>, value: number, wait = 1000) => {
        vi.setSystemTime(Date.now() + wait);
        hook.rerender({ value });
    };

    beforeEach(() => {
        vi.useFakeTimers();
        restore.mockClear();
    });
    afterEach(() => vi.useRealTimers());

    it('has nothing to undo at the start', () => {
        const { result } = setup();

        expect(result.current).toMatchObject({ canUndo: false, canRedo: false });
    });

    it('undoes and redoes a change', () => {
        const hook = setup();
        change(hook, 2);

        expect(hook.result.current.canUndo).toBe(true);
        act(() => hook.result.current.undo());
        expect(restore).toHaveBeenLastCalledWith(1);
        hook.rerender({ value: 1 });
        expect(hook.result.current).toMatchObject({ canUndo: false, canRedo: true });

        act(() => hook.result.current.redo());
        expect(restore).toHaveBeenLastCalledWith(2);
    });

    it('merges quick changes into one step', () => {
        const hook = setup();
        change(hook, 2);
        change(hook, 3, 100);
        act(() => hook.result.current.undo());

        expect(restore).toHaveBeenLastCalledWith(1);
    });

    it('forgets what can be redone after a new change', () => {
        const hook = setup();
        change(hook, 2);
        act(() => hook.result.current.undo());
        hook.rerender({ value: 1 });
        change(hook, 5);

        expect(hook.result.current.canRedo).toBe(false);
    });

    it('undoes with Ctrl+Z but not while typing in a field', () => {
        const hook = setup();
        change(hook, 2);
        const input = document.body.appendChild(document.createElement('input'));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
        expect(restore).not.toHaveBeenCalled();

        act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })));
        expect(restore).toHaveBeenLastCalledWith(1);
    });
});
