import type { LineChanges, Skipped } from '@/lib/line-changes';
import type { ExtraPowerRow, ExtractorRow, GoalRow, ImportRow, LineData, StepRow } from '@/types/models';
import { router } from '@inertiajs/react';

export type LinePayload = {
    name: string;
    is_active: boolean;
    goals: GoalRow[];
    steps: StepRow[];
    extra_power: ExtraPowerRow[];
    extractors: ExtractorRow[];
    imports: ImportRow[];
};

type LinePage = { line: LineData; otherLines: LineData[] };

export class HttpError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
    }
}

const TIMEOUT_MS = 20000;

const lineUrl = (factoryId: number, lineId: number) => `/factories/${factoryId}/lines/${lineId}`;

export const xsrfToken = () => decodeURIComponent(document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1] ?? '');

let socketId: () => string | undefined = () => undefined;

async function json<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
    const id = socketId();
    const response = await fetch(url, {
        method,
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': xsrfToken(),
            ...(id ? { 'X-Socket-ID': id } : {}),
        },
    });
    if (!response.ok) {
        const { message, errors } = await response.json().catch(() => ({}));
        throw new HttpError(response.status, Object.values<string[]>(errors ?? {})[0]?.[0] ?? message);
    }

    return response.json();
}

export const fetchLine = (factoryId: number, lineId: number) => json<LinePage>(lineUrl(factoryId, lineId));

export const sendChanges = (factoryId: number, lineId: number, changes: LineChanges) =>
    json<LinePage & { skipped: Skipped }>(`${lineUrl(factoryId, lineId)}/changes`, 'PATCH', changes);

let navigating = false;
if (typeof window !== 'undefined') {
    router.on('start', () => void (navigating = true));
    router.on('finish', () => void (navigating = false));
    router.on('navigate', () => void (navigating = false));
    window.addEventListener('popstate', (event) => (navigating = !!event.state));
}

export const keepPage = ({ line, otherLines }: LinePage) => {
    if (!navigating) router.replace({ props: (props) => ({ ...props, line, otherLines }), preserveState: true, preserveScroll: true });
};

export const sendSocketId = (getId: () => string | undefined) => {
    socketId = getId;

    return router.on('before', (event) => {
        const id = getId();
        if (id) event.detail.visit.headers['X-Socket-ID'] = id;
    });
};

export const deleteLine = (factoryId: number, lineId: number) => router.delete(lineUrl(factoryId, lineId));

export const openFactory = (factoryId: number) => router.visit(`/factories/${factoryId}`);

export const openHome = () => router.visit('/');

export const guardLeaving = (shouldWarn: () => boolean) =>
    router.on('before', (event) => {
        const { method, prefetch } = event.detail.visit;
        if (method === 'get' && !prefetch && shouldWarn() && !confirm('You have unsaved changes. Leave without saving?')) event.preventDefault();
    });
