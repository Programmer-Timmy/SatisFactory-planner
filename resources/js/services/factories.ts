import type { PlantRow } from '@/types/models';
import { router, type InertiaFormProps } from '@inertiajs/react';

const keepScroll = { preserveScroll: true };

export const createFactory = (form: Pick<InertiaFormProps<{ name: string }>, 'post'>) => form.post('/factories');

export const renameFactory = (factoryId: number, name: string) => router.put(`/factories/${factoryId}`, { name }, keepScroll);

export const deleteFactory = (factoryId: number) => router.delete(`/factories/${factoryId}`);

export const setFactoryHidden = (factoryId: number, hidden: boolean, preserveScroll = false) =>
    router.patch(`/factories/${factoryId}/visibility`, { hidden }, { preserveScroll });

export const savePowerPlants = (factoryId: number, plants: PlantRow[]) => router.put(`/factories/${factoryId}/power-plants`, { plants }, keepScroll);

export const inviteMember = (form: Pick<InertiaFormProps<{ email: string; role: string }>, 'post' | 'reset'>, factoryId: number) =>
    form.post(`/factories/${factoryId}/members`, { ...keepScroll, onSuccess: () => form.reset('email') });

export const changeMemberRole = (factoryId: number, userId: number, role: string) =>
    router.patch(`/factories/${factoryId}/members/${userId}`, { role }, keepScroll);

export const removeMember = (factoryId: number, userId: number) => router.delete(`/factories/${factoryId}/members/${userId}`, keepScroll);

export const createLine = (form: Pick<InertiaFormProps<{ name: string }>, 'post'>, factoryId: number) => form.post(`/factories/${factoryId}/lines`);

type Visit = { onStart?: () => void; onFinish?: () => void };

export const acceptInvite = (factoryId: number, visit: Visit) => router.post(`/invites/${factoryId}`, {}, visit);

export const declineInvite = (factoryId: number, visit: Visit) => router.delete(`/invites/${factoryId}`, visit);
