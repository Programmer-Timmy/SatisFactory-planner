import { Panel, RolePill } from '@/components/panel';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { roleLabel } from '@/lib/format';
import { acceptInvite, declineInvite } from '@/services/factories';
import { useState } from 'react';

export interface Invite {
    id: number;
    name: string;
    role: string;
    invited_by: string | null;
}

export function InviteCard({ invite }: { invite: Invite }) {
    const [busy, setBusy] = useState(false);
    const visit = { onStart: () => setBusy(true), onFinish: () => setBusy(false) };

    return (
        <Panel className="border-l-secondary mb-4 flex-row flex-wrap items-center gap-3 border-l-[3px] px-3.5 py-2.5">
            <Avatar className="size-[30px]">
                <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                    {(invite.invited_by ?? '?').charAt(0).toUpperCase()}
                </AvatarFallback>
            </Avatar>
            <p className="min-w-[200px] flex-1">
                <b>{invite.invited_by ?? 'Someone'}</b> invited you to <b>{invite.name}</b> as <RolePill>{roleLabel(invite.role)}</RolePill>
            </p>
            <div className="flex gap-2">
                <Button size="sm" disabled={busy} aria-label={`Accept invite to ${invite.name}`} onClick={() => acceptInvite(invite.id, visit)}>
                    Accept
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    aria-label={`Decline invite to ${invite.name}`}
                    onClick={() => declineInvite(invite.id, visit)}
                >
                    Decline
                </Button>
            </div>
        </Panel>
    );
}
