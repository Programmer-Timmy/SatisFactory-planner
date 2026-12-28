import type { PresentUser } from '@/hooks/use-line-presence';

export function LinePresence({ users, userId }: { users: PresentUser[]; userId?: number }) {
    const names = users.map((user) => (user.id === userId ? `${user.name} (you)` : user.name)).join(', ');

    return (
        <p role="status" className={names ? 'text-muted-foreground mb-4 text-sm' : undefined}>
            {names && `On this line: ${names}`}
        </p>
    );
}
