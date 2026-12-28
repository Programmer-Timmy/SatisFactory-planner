import { diffLine, rebaseLine, refusedOf, type Lost, type Refused } from '@/lib/line-changes';
import { fetchLine, guardLeaving, HttpError, keepPage, sendChanges, type LinePayload } from '@/services/lines';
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

const backoff = (attempt: number) => Math.min(RETRY_MS * 2 ** attempt, RETRY_MAX_MS);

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
    const lost = useRef<Lost[]>([]);
    const failures = useRef(0);
    const sends = useRef(0);
    const sentRestores = useRef(0);
    const connectedSince = useRef(Infinity);
    const dirtySince = useRef<number>(undefined);
    const after = useRef<() => void>(undefined);
    const missed = useRef(false);
    const refetch = useRef<ReturnType<typeof setTimeout>>(undefined);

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

    const take = (page: Awaited<ReturnType<typeof fetchLine>>, from: LinePayload) => {
        const server = payloadOf(page.line);
        const merged = rebaseLine(from, latest.current, server, lost.current);
        version.current = page.line.updated_at!;
        base.current = merged.base;
        report(merged.removed);
        apply(merged.local);
        keepPage(page);
        render();

        return server;
    };

    const catchUp = async (wanted: () => boolean) => {
        const page = await fetchLine(factoryId, lineId);
        if (!mounted.current || !wanted() || page.line.id !== lineId || page.line.updated_at! < version.current) return;
        take(page, base.current);
    };

    const refresh = (attempt = 0) => {
        clearTimeout(refetch.current);
        missed.current = busy.current;
        if (demo || busy.current || blocked.current) return;
        const at = sends.current;
        catchUp(() => at === sends.current).catch(({ status }) => {
            if (status === 404) return void markDeleted();
            if (status === 403 || !mounted.current) return;
            refetch.current = setTimeout(() => actions.current.refresh(attempt + 1), backoff(attempt));
        });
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
        let request: Lost | undefined;
        try {
            if (failures.current) await catchUp(() => true);
            const content = latest.current;
            const changes = diffLine(base.current, content);
            if (changes) {
                const undone = restores.current;
                const live = !failures.current && undone === sentRestores.current && connectedSince.current <= dirtySince.current!;
                dirtySince.current = undefined;
                request = { base: base.current, sent: content };
                const page = await sendChanges(factoryId, lineId, { ...changes, live });
                sentRestores.current = undone;
                if (mounted.current) report(refusedOf(content, take(page, content), page.skipped, lost.current));
            }
            lost.current = [];
            failures.current = 0;
        } catch (reason) {
            const status = reason instanceof HttpError ? reason.status : 0;
            if (request && (!status || status >= 500)) lost.current.push(request);
            failures.current++;
            after.current = undefined;
            missed.current ||= status === 422;
            if (status !== 422 || latest.current === request?.sent) fail(reason);
        }
        busy.current = false;
        render();
        if (!mounted.current) return;
        if (missed.current) refresh();
        if (failures.current || pending()) return;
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

        return () => {
            mounted.current = false;
            clearTimeout(refetch.current);
        };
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
        const timer = setTimeout(retry, backoff(failures.current - 1));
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
        refresh: () => refresh(),
        markDeleted,
        onConnection,
    };
}
