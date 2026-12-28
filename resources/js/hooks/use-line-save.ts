import { applySkipped, diffLine, rebaseLine, type Refused } from '@/lib/line-changes';
import { fetchLine, guardLeaving, HttpError, sendChanges, type LinePayload } from '@/services/lines';
import type { LineData } from '@/types/models';
import { useEffect, useReducer, useRef, useState, type RefObject } from 'react';

export type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

type Options = {
    demo: boolean;
    factoryId: number;
    lineId: number;
    updatedAt?: string;
    payload: LinePayload;
    payloadOf: (line: LineData) => LinePayload;
    replaceContent: (content: LinePayload) => void;
    restores: RefObject<number>;
};

const AUTOSAVE_MS = 300;
const RETRY_MS = 2000;
const RETRY_MAX_MS = 30000;

export function useLineSave({ demo, factoryId, lineId, updatedAt, payload, payloadOf, replaceContent, restores }: Options) {
    const [, render] = useReducer((count: number) => count + 1, 0);
    const [error, setError] = useState<{ message: string; retry?: boolean }>();
    const [refused, setRefused] = useState<Refused[]>([]);
    const base = useRef(payload);
    const latest = useRef(payload);
    latest.current = payload;
    const version = useRef(updatedAt ?? '');
    const busy = useRef(false);
    const blocked = useRef(false);
    const mounted = useRef(true);
    const lost = useRef<LinePayload[]>([]);
    const failures = useRef(0);
    const sends = useRef(0);
    const sentRestores = useRef(0);
    const connectedSince = useRef(Infinity);
    const dirtySince = useRef<number>(undefined);
    const after = useRef<() => void>(undefined);

    const dirty = !demo && (lost.current.length > 0 || diffLine(base.current, payload) !== null);
    if (dirty) dirtySince.current ??= Date.now();
    else dirtySince.current = undefined;

    const pending = () => !demo && (busy.current || lost.current.length > 0 || diffLine(base.current, latest.current) !== null);

    const apply = (next: LinePayload) => {
        if (JSON.stringify(next) === JSON.stringify(latest.current)) return;
        latest.current = next;
        replaceContent(next);
    };

    const report = (more: Refused[]) => more.length && setRefused((all) => [...all, ...more]);

    const markDeleted = () => {
        blocked.current = true;
        setError({ message: 'This line was deleted.' });

        return !pending();
    };

    const catchUp = async (wanted: () => boolean) => {
        const line = await fetchLine(factoryId, lineId);
        if (!mounted.current || !wanted() || line.id !== lineId || line.updated_at! < version.current) return;
        const merged = rebaseLine(base.current, latest.current, payloadOf(line), lost.current);
        version.current = line.updated_at!;
        base.current = merged.base;
        report(merged.removed);
        apply(merged.local);
        render();
    };

    const refresh = () => {
        if (demo || busy.current || blocked.current) return;
        const at = sends.current;
        catchUp(() => at === sends.current).catch((reason) => reason.status === 404 && markDeleted());
    };

    const fail = (reason: unknown) => {
        const status = reason instanceof HttpError ? reason.status : 0;
        if (status === 404) return void markDeleted();
        blocked.current = status === 403;
        const message = {
            401: 'You are logged out. Log in again in another tab to save.',
            403: 'You can no longer edit this line.',
            422: (reason as Error).message,
        }[status];
        setError({ message: message ?? 'Could not save, trying again.', retry: status !== 403 && status !== 422 });
    };

    const send = async () => {
        if (blocked.current || busy.current) return;
        if (!pending()) return setError(undefined);
        busy.current = true;
        sends.current++;
        setError(undefined);
        render();
        let sent: LinePayload | undefined;
        try {
            if (failures.current) await catchUp(() => true);
            const content = latest.current;
            const changes = diffLine(base.current, content);
            if (changes) {
                const undone = restores.current;
                const live = !failures.current && undone === sentRestores.current && connectedSince.current <= dirtySince.current!;
                dirtySince.current = undefined;
                sent = content;
                const result = await sendChanges(factoryId, lineId, { ...changes, live });
                const applied = applySkipped(content, latest.current, result.skipped, lost.current);
                sentRestores.current = undone;
                version.current = result.updated_at;
                base.current = applied.base;
                report(applied.refused);
                apply(applied.local);
            }
            lost.current = [];
            failures.current = 0;
        } catch (reason) {
            const status = reason instanceof HttpError ? reason.status : 0;
            if (sent && (!status || status >= 500)) lost.current.push(sent);
            failures.current++;
            after.current = undefined;
            if (status !== 422 || latest.current === sent) fail(reason);
        }
        busy.current = false;
        render();
        if (failures.current || !mounted.current) return;
        refresh();
        if (pending()) return;
        const then = after.current;
        after.current = undefined;
        then?.();
    };

    const save = (then?: () => void) => {
        if (!pending()) return then?.();
        after.current = then ?? after.current;
        send();
    };

    const onConnection = (connected: boolean) => {
        connectedSince.current = connected ? Math.min(connectedSince.current, Date.now()) : Infinity;
    };

    const actions = useRef({ save, send, refresh, pending });
    actions.current = { save, send, refresh, pending };

    useEffect(() => {
        mounted.current = true;
        actions.current.refresh();

        return () => void (mounted.current = false);
    }, []);

    useEffect(() => {
        if (!blocked.current) setError((current) => (current?.retry ? current : undefined));
    }, [payload]);

    const saving = busy.current;

    useEffect(() => {
        if (!dirty || saving || error) return;
        const timer = setTimeout(() => actions.current.send(), AUTOSAVE_MS);

        return () => clearTimeout(timer);
    }, [payload, dirty, saving, error]);

    useEffect(() => {
        if (!error?.retry) return;
        const retry = () => actions.current.send();
        const timer = setTimeout(retry, Math.min(RETRY_MS * 2 ** (failures.current - 1), RETRY_MAX_MS));
        window.addEventListener('online', retry);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('online', retry);
        };
    }, [error]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                event.preventDefault();
                actions.current.save();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const unsaved = dirty || saving;

    useEffect(() => {
        if (!unsaved) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);

        return () => window.removeEventListener('beforeunload', warn);
    }, [unsaved]);

    useEffect(() => guardLeaving(() => actions.current.pending()), []);

    const state: SaveState = saving ? 'saving' : error ? 'error' : dirty ? 'dirty' : 'saved';

    return {
        state,
        saveError: error?.message,
        refused,
        dismissRefused: () => setRefused([]),
        save,
        refresh,
        markDeleted,
        onConnection,
    };
}
