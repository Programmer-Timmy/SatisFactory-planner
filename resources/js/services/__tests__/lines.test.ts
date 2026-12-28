import { keepPage } from '@/services/lines';
import { router } from '@inertiajs/react';
import { describe, expect, it, vi } from 'vitest';

const handlers = vi.hoisted(() => new Map<string, () => void>());

vi.mock('@inertiajs/react', () => ({
    router: { replace: vi.fn(), on: (event: string, handler: () => void) => handlers.set(event, handler) },
}));

describe('keepPage', () => {
    const data = {} as Parameters<typeof keepPage>[0];
    const replaced = () => {
        vi.mocked(router.replace).mockClear();
        keepPage(data);

        return vi.mocked(router.replace).mock.calls.length > 0;
    };

    it('leaves the page alone while another one is loading', () => {
        expect(replaced()).toBe(true);

        handlers.get('start')!();
        expect(replaced()).toBe(false);
        handlers.get('finish')!();
        expect(replaced()).toBe(true);

        window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
        expect(replaced()).toBe(false);
        handlers.get('navigate')!();
        expect(replaced()).toBe(true);

        window.dispatchEvent(new PopStateEvent('popstate'));
        expect(replaced()).toBe(true);
    });
});
