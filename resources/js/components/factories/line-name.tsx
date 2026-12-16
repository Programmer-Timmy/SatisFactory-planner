import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function LineName({ name, active, className }: { name: string; active: boolean; className?: string }) {
    return (
        <>
            <span className={cn('size-2 shrink-0 rounded-full', active ? 'bg-good' : 'bg-muted-foreground')} aria-hidden />
            <span className={cn('min-w-0 flex-1 truncate', className)}>{name}</span>
            {!active && (
                <Badge variant="outline" className="rounded-full">
                    Draft
                </Badge>
            )}
        </>
    );
}
