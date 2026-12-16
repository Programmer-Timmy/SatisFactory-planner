import { Hint } from '@/components/hint';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import type { ComponentProps, ReactNode } from 'react';

export function Label({ children, className }: { children: ReactNode; className?: string }) {
    return <span className={cn('font-display text-muted-foreground text-xs font-semibold tracking-[0.08em] uppercase', className)}>{children}</span>;
}

export function Num({ value, unit, className }: { value: ReactNode; unit?: string; className?: string }) {
    return (
        <span className={className}>
            <span className="font-mono text-[0.92em]">{value}</span>
            {unit && <span className="text-muted-foreground ml-0.5 text-[0.82em]">{unit}</span>}
        </span>
    );
}

export function Panel({ className, ...props }: ComponentProps<typeof Card>) {
    return <Card className={cn('gap-0 rounded-sm py-0 shadow-xs', className)} {...props} />;
}

export function PanelHeader({ title, action, description }: { title: string; action?: ReactNode; description?: string }) {
    return (
        <CardHeader className="items-center gap-1 border-b px-3.5 py-2.5 [.border-b]:pb-2.5">
            <CardTitle className="font-display text-lg font-semibold tracking-[0.06em] uppercase">{title}</CardTitle>
            {description && <CardDescription className="text-sm">{description}</CardDescription>}
            {action && <CardAction className="self-center">{action}</CardAction>}
        </CardHeader>
    );
}

const tones = ['bg-secondary text-secondary-foreground', 'bg-primary text-primary-foreground', 'bg-good text-card'];

export function Members({ names }: { names: string[] }) {
    return (
        <div className="flex">
            {names.slice(0, 4).map((name, i) => (
                <Hint key={`${name}-${i}`} label={name}>
                    <Avatar className={cn('border-card size-6 border-2', i > 0 && '-ml-1.5')}>
                        <AvatarFallback className={cn('text-[0.7rem] font-semibold', tones[i % tones.length])}>
                            {name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                </Hint>
            ))}
        </div>
    );
}

export function Meter({ value, label, tone = 'good' }: { value: number; label: string; tone?: 'good' | 'warn' | 'primary' }) {
    const color = { good: '[&>[data-slot=progress-indicator]]:bg-good', warn: '[&>[data-slot=progress-indicator]]:bg-warn', primary: '' }[tone];

    return <Progress value={Math.min(value, 100)} aria-label={label} className={cn('bg-muted h-2 rounded-[1px] border', color)} />;
}

export function RolePill({ children }: { children: ReactNode }) {
    return (
        <Badge variant="outline" className="border-secondary/40 bg-secondary/10 text-secondary rounded-full capitalize">
            {children}
        </Badge>
    );
}

export function Crumbs({ items }: { items: [string, string?][] }) {
    return (
        <nav className="text-muted-foreground mb-2 flex flex-wrap gap-1.5 text-sm" aria-label="Breadcrumb">
            {items.map(([label, href], i) => (
                <span key={label} className="flex gap-1.5">
                    {i > 0 && <span aria-hidden>/</span>}
                    {href ? (
                        <Link href={href} className="hover:text-foreground hover:underline">
                            {label}
                        </Link>
                    ) : (
                        <span aria-current="page">{label}</span>
                    )}
                </span>
            ))}
        </nav>
    );
}
