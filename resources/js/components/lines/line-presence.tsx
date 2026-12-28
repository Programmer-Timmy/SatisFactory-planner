import type { PresentUser } from '@/hooks/use-line-presence';

export function LinePresence({ users }: { users: PresentUser[] }) {
    return (
        <p role="status" className="text-muted-foreground mb-4 text-sm empty:hidden">
            {users.length > 0 && `On this line: ${users.map((user) => user.name).join(', ')}`}
        </p>
    );
}
