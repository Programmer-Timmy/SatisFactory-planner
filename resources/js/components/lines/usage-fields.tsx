import { Field } from '@/components/game/number-field';
import { fmt } from '@/lib/format';
import { cn } from '@/lib/utils';

export function UsageFields({ used, left }: { used: number; left: number }) {
    return (
        <>
            <Field label="Local usage / min" hint="What other steps in this line consume.">
                <span className={cn('font-mono', used === 0 && 'text-muted-foreground')}>{fmt(used)}</span>
            </Field>
            <Field label="Left over / min" hint="Output minus local usage. Other lines can take this.">
                <span className={cn('font-mono font-semibold', left > 0 ? 'text-ink' : 'text-muted-foreground')}>{fmt(left)}</span>
            </Field>
        </>
    );
}
