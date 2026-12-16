import { router } from '@inertiajs/react';

export const unsubscribe = (url: string) => router.post(url, {}, { preserveState: true });
