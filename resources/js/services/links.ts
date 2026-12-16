import { router } from '@inertiajs/react';

export const approveLink = (id: number) => router.patch(`/links/${id}`, {}, { preserveScroll: true });

export const deleteLink = (id: number) => router.delete(`/links/${id}`, { preserveScroll: true });
