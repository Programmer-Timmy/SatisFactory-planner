import { Label } from '@/components/panel';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useEffect, useState, type ReactNode } from 'react';

export function NumberField({
    value,
    onChange,
    suffix,
    label,
    disabled,
    min = 0,
    max = Infinity,
}: {
    value: number;
    onChange: (value: number) => void;
    suffix: string;
    label: string;
    disabled?: boolean;
    min?: number;
    max?: number;
}) {
    const [text, setText] = useState(String(value));

    useEffect(() => {
        setText((current) => (Number(current.replace(',', '.')) === value ? current : String(value)));
    }, [value]);

    return (
        <div className="bg-card focus-within:border-ring focus-within:ring-ring/30 flex h-9 items-center rounded-sm border focus-within:ring-[3px]">
            <Input
                value={text}
                disabled={disabled}
                inputMode="decimal"
                aria-label={label}
                className="h-full rounded-none border-0 bg-transparent px-2 text-right font-mono shadow-none focus-visible:ring-0 dark:bg-transparent"
                onChange={(event) => {
                    const typed = event.target.value;
                    if (!/^\d*[.,]?\d*$/.test(typed)) return;
                    setText(typed);
                    const parsed = Number(typed.replace(',', '.'));
                    if (typed.trim() !== '' && Number.isFinite(parsed)) onChange(Math.min(Math.max(parsed, min), max));
                }}
                onBlur={() => setText(String(value))}
            />
            <span className="text-muted-foreground pr-2 text-[0.82rem] whitespace-nowrap">{suffix}</span>
        </div>
    );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
    return (
        <div className={cn('grid min-w-0 content-start gap-1', className)}>
            <Label>{label}</Label>
            {children}
        </div>
    );
}
