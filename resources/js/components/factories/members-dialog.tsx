import { RolePill } from '@/components/panel';
import { RoleGuide } from '@/components/role-guide';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { roleLabel } from '@/lib/format';
import { changeMemberRole, inviteMember, removeMember } from '@/services/factories';
import { type SharedData } from '@/types';
import { useForm, usePage } from '@inertiajs/react';
import { RoleSelect } from './role-select';

export interface Member {
    id: number;
    name: string;
    role: string;
    accepted: boolean;
}

export function MembersDialog({ factoryId, role, members }: { factoryId: number; role: string; members: Member[] }) {
    const form = useForm({ email: '', role: 'supervisor' });
    const canInvite = role === 'owner' || role === 'engineer';
    const me = usePage<SharedData>().props.auth.user.id;

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline">Members</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Members</DialogTitle>
                    <DialogDescription>Everyone with access to this factory.</DialogDescription>
                </DialogHeader>
                <ul className="grid gap-2">
                    {members.map((member) => (
                        <li key={member.id} className="flex items-center gap-2">
                            <span className="flex-1">{member.name}</span>
                            {canInvite && member.role !== 'owner' && member.id !== me ? (
                                <RoleSelect
                                    label={`Role of ${member.name}`}
                                    value={member.role}
                                    onChange={(value) => changeMemberRole(factoryId, member.id, value)}
                                />
                            ) : (
                                <RolePill>{roleLabel(member.role)}</RolePill>
                            )}
                            {!member.accepted && <Badge variant="outline">Invited</Badge>}
                            {(canInvite || member.id === me) && member.role !== 'owner' && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label={member.id === me ? 'Leave this factory' : `Remove ${member.name}`}
                                    onClick={() =>
                                        confirm(member.id === me ? 'Leave this factory?' : `Remove ${member.name} from this factory?`) &&
                                        removeMember(factoryId, member.id)
                                    }
                                >
                                    {member.id === me ? 'Leave' : 'Remove'}
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
                <RoleGuide />
                {canInvite && (
                    <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            inviteMember(form, factoryId);
                        }}
                    >
                        <Input
                            className="min-w-48 flex-1"
                            type="email"
                            placeholder="Email of an existing user"
                            value={form.data.email}
                            onChange={(event) => form.setData('email', event.target.value)}
                            aria-label="Email"
                        />
                        <RoleSelect label="Role" value={form.data.role} onChange={(value) => form.setData('role', value)} />
                        <Button type="submit" disabled={form.processing || !form.data.email}>
                            Invite
                        </Button>
                        {(form.errors.email || form.errors.role) && (
                            <p role="alert" className="text-destructive w-full text-sm">
                                {form.errors.email ?? form.errors.role}
                            </p>
                        )}
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
