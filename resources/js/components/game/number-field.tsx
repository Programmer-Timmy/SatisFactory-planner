import { Hint } from '@/components/hint';
import { Label } from '@/components/panel';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

export function NumberField({
    value,
    onChange,
    suffix,
    label,
    disabled,
    min = 0,
    max = 99999999,
    step,
}: {
    value: number;
    onChange: (value: number) => void;
    suffix: string;
    label: string;
    disabled?: boolean;
    min?: number;
    max?: number;
    step?: number;
}) {
    const [text, setText] = useState(String(value));
    const nudge = (direction: number) => onChange(Math.min(Math.max(value + direction * (step ?? 0), min), max));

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
                onKeyDown={(event) => {
                    if (!step || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
                    event.preventDefault();
                    nudge(event.key === 'ArrowUp' ? 1 : -1);
                }}
            />
            <span className="text-muted-foreground pr-2 text-[0.82rem] whitespace-nowrap">{suffix}</span>
            {step && !disabled && (
                <span className="flex h-full flex-col border-l">
                    {[1, -1].map((direction) => (
                        <button
                            key={direction}
                            type="button"
                            tabIndex={-1}
                            aria-label={`${direction > 0 ? 'Increase' : 'Decrease'} ${label}`}
                            disabled={direction > 0 ? value >= max : value <= min}
                            className="text-muted-foreground hover:bg-muted flex flex-1 items-center justify-center px-1 disabled:opacity-40"
                            onClick={() => nudge(direction)}
                        >
                            {direction > 0 ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                        </button>
                    ))}
                </span>
            )}
        </div>
    );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
    return (
        <div className={cn('grid min-w-0 content-start gap-1', className)}>
            {hint ? (
                <Hint label={hint}>
                    <button type="button" className="w-fit cursor-help text-left underline decoration-dotted underline-offset-4">
                        <Label>{label}</Label>
                    </button>
                </Hint>
            ) : (
                <Label>{label}</Label>
            )}
            {children}
        </div>
    );
}
