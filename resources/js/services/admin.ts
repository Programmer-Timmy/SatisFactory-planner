import { router } from '@inertiajs/react';

export type AdminParams = Record<string, string | number | null | undefined>;

const clean = (params: AdminParams) =>
    Object.fromEntries(Object.entries(params).filter(([, value]) => value !== null && value !== undefined && value !== '' && value !== 'all'));

export const visitAdmin = (path: string, params: AdminParams, preserveScroll = false) =>
    router.get(path, clean(params), { preserveState: true, preserveScroll });

export const setUserAdmin = (id: number, is_admin: boolean) => router.patch(`/admin/users/${id}`, { is_admin }, { preserveScroll: true });

export const resetUserPassword = (id: number) => router.post(`/admin/users/${id}/reset-password`, {}, { preserveScroll: true });

export const deleteUser = (id: number) => router.delete(`/admin/users/${id}`, { preserveScroll: true });

export const sendUpdateMail = () => router.post('/admin/update-mail', {}, { preserveScroll: true });
