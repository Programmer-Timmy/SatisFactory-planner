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

type SaveCallbacks = {
    onSuccess: (updatedAt: string) => void;
    onError: (errors: Record<string, string>) => void;
    onFinish: () => void;
};

const lineUrl = (factoryId: number, lineId: number) => `/factories/${factoryId}/lines/${lineId}`;

export function saveLine(factoryId: number, lineId: number, payload: LinePayload, updatedAt: string | undefined, callbacks: SaveCallbacks) {
    router.put(
        lineUrl(factoryId, lineId),
        { ...payload, updated_at: updatedAt },
        {
            preserveScroll: true,
            preserveState: true,
            onSuccess: (page) => callbacks.onSuccess((page.props as unknown as { line: { updated_at: string } }).line.updated_at),
            onError: callbacks.onError,
            onFinish: callbacks.onFinish,
        },
    );
}

export const reloadLine = (onSuccess: (line: LineData) => void) =>
    router.reload({ only: ['line'], onSuccess: (page) => onSuccess((page.props as unknown as { line: LineData }).line) });

export const sendSocketId = (socketId: () => string | undefined) =>
    router.on('before', (event) => {
        const id = socketId();
        if (id) event.detail.visit.headers['X-Socket-ID'] = id;
    });

export const deleteLine = (factoryId: number, lineId: number) => router.delete(lineUrl(factoryId, lineId));

export const openFactory = (factoryId: number) => router.visit(`/factories/${factoryId}`);

export const openHome = () => router.visit('/');

export const guardLeaving = (shouldWarn: () => boolean) =>
    router.on('before', (event) => {
        const { method, prefetch } = event.detail.visit;
        if (method === 'get' && !prefetch && shouldWarn() && !confirm('You have unsaved changes. Leave without saving?')) event.preventDefault();
    });
