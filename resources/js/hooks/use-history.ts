import { useCallback, useEffect, useReducer, useRef } from 'react';

type Entry<T> = { value: T; key: string };

const MERGE_MS = 800;
const LIMIT = 100;

const isEditing = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function useHistory<T>(value: T, key: string, restore: (value: T) => void) {
    const past = useRef<Entry<T>[]>([]);
    const future = useRef<Entry<T>[]>([]);
    const current = useRef<Entry<T>>({ value, key });
    const lastChange = useRef(0);
    const restoreRef = useRef(restore);
    restoreRef.current = restore;
    const [, update] = useReducer((count: number) => count + 1, 0);

    useEffect(() => {
        if (key === current.current.key) {
            current.current.value = value;

            return;
        }
        const now = Date.now();
        if (now - lastChange.current > MERGE_MS) past.current = [...past.current, current.current].slice(-LIMIT);
        lastChange.current = now;
        future.current = [];
        current.current = { value, key };
        update();
    }, [value, key]);

    const move = useCallback((from: typeof past, to: typeof past) => {
        const target = from.current.pop();
        if (!target) return;
        to.current.push(current.current);
        current.current = target;
        lastChange.current = 0;
        restoreRef.current(target.value);
        update();
    }, []);

    const undo = useCallback(() => move(past, future), [move]);
    const redo = useCallback(() => move(future, past), [move]);

    const reset = useCallback((value: T, key: string) => {
        past.current = [];
        future.current = [];
        current.current = { value, key };
        update();
    }, []);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || isEditing(event.target)) return;
            const letter = event.key.toLowerCase();
            if (letter === 'z' || letter === 'y') {
                event.preventDefault();
                if (letter === 'y' || event.shiftKey) redo();
                else undo();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [undo, redo]);

    return { undo, redo, reset, canUndo: past.current.length > 0, canRedo: future.current.length > 0 };
}
