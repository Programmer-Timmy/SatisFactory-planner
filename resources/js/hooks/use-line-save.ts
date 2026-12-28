import { guardLeaving, reloadLine, saveLine, type LinePayload } from '@/services/lines';
import type { LineData } from '@/types/models';
import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

type Options = {
    demo: boolean;
    factoryId: number;
    lineId: number;
    updatedAt?: string;
    payload: LinePayload;
    contentKey: string;
    replaceLine: (line: LineData) => string;
};

const AUTOSAVE_MS = 2500;

export function useLineSave({ demo, factoryId, lineId, updatedAt, payload, contentKey, replaceLine }: Options) {
    const [state, setState] = useState<SaveState>('saved');
    const [saveError, setSaveError] = useState<string>();
    const savedKey = useRef(contentKey);
    const currentKey = useRef(contentKey);
    currentKey.current = contentKey;
    const latest = useRef(payload);
    latest.current = payload;
    const inFlight = useRef(false);
    const version = useRef(updatedAt);
    const conflict = useRef(false);

    const save = useCallback(
        (after?: () => void) => {
            if (demo || contentKey === savedKey.current) return after?.();
            if (inFlight.current) return;
            if (conflict.current) return setState('error');
            inFlight.current = true;
            setState('saving');
            setSaveError(undefined);
            saveLine(factoryId, lineId, latest.current, version.current, {
                onSuccess: (nextVersion) => {
                    version.current = nextVersion;
                    savedKey.current = contentKey;
                    setState(currentKey.current === contentKey ? 'saved' : 'dirty');
                    after?.();
                },
                onError: (errors) => {
                    conflict.current = 'updated_at' in errors;
                    setSaveError(Object.values(errors)[0]);
                    setState('error');
                },
                onFinish: () => {
                    inFlight.current = false;
                    setState((current) => (current === 'saving' ? 'error' : current));
                },
            });
        },
        [contentKey, demo, factoryId, lineId],
    );

    const refresh = () => {
        const base = savedKey.current;
        const untouched = () => !inFlight.current && savedKey.current === base && currentKey.current === base;
        if (!untouched()) return;
        reloadLine((line) => {
            if (line?.id !== lineId || !untouched() || line.updated_at! < version.current!) return;
            version.current = line.updated_at;
            savedKey.current = currentKey.current = replaceLine(line);
            conflict.current = false;
            setSaveError(undefined);
            setState('saved');
        });
    };

    const markDeleted = () => {
        conflict.current = true;
        setSaveError('This line was deleted.');
        setState('error');

        return currentKey.current === savedKey.current;
    };

    useEffect(() => {
        if (contentKey !== savedKey.current) setState((current) => (current === 'saving' ? current : 'dirty'));
        else setState((current) => (current === 'dirty' || (current === 'error' && !conflict.current) ? 'saved' : current));
    }, [contentKey]);

    useEffect(() => {
        if (state !== 'dirty') return;
        const timer = setTimeout(() => save(), AUTOSAVE_MS);

        return () => clearTimeout(timer);
    }, [state, contentKey, save]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                event.preventDefault();
                save();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [save]);

    useEffect(() => {
        if (demo || state === 'saved') return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);

        return () => window.removeEventListener('beforeunload', warn);
    }, [demo, state]);

    useEffect(() => {
        if (demo) return;

        return guardLeaving(() => currentKey.current !== savedKey.current);
    }, [demo]);

    return { state, saveError, save, refresh, markDeleted };
}
