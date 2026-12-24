import { ItemIcon } from '@/components/game/item-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

const COLORS = [
    'border-sky-500/70 bg-sky-500/5',
    'border-violet-500/70 bg-violet-500/5',
    'border-emerald-500/70 bg-emerald-500/5',
    'border-rose-500/70 bg-rose-500/5',
    'border-teal-500/70 bg-teal-500/5',
    'border-fuchsia-500/70 bg-fuchsia-500/5',
];

const colorOf = (name: string) => COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

type Props = {
    game: GameLookup;
    name: string;
    itemIds: number[];
    machines: number;
    power: number;
    open: boolean;
    canEdit: boolean;
    onToggle: () => void;
    onRename: (name: string) => boolean;
    children: ReactNode;
};

export function StepGroup({ game, name, itemIds, machines, power, open, canEdit, onToggle, onRename, children }: Props) {
    return (
        <div className={cn('grid gap-2 rounded-sm border-2 p-2', colorOf(name))}>
            <div className="flex flex-wrap items-center gap-2">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${open ? 'Collapse' : 'Expand'} group ${name}`}
                    aria-expanded={open}
                    onClick={onToggle}
                >
                    <ChevronDown className={cn('transition-transform', !open && '-rotate-90')} />
                </Button>
                <Input
                    key={name}
                    defaultValue={name}
                    maxLength={50}
                    disabled={!canEdit}
                    aria-label="Group name"
                    className="font-display h-8 w-48 text-base font-semibold tracking-[0.04em]"
                    onBlur={(event) => {
                        const next = event.target.value.trim();
                        if (!next || !onRename(next)) event.target.value = name;
                    }}
                    onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                />
                <div className="flex items-center gap-1">
                    {itemIds.map((itemId) => (
                        <ItemIcon key={itemId} game={game} itemId={itemId} className="size-5" />
                    ))}
                </div>
                <span className="text-muted-foreground ml-auto text-sm">
                    <span className="font-mono">{fmt(machines)}</span> machines · <span className="font-mono">{fmt(power)}</span> MW
                </span>
            </div>
            {open && <div className="grid gap-2">{children}</div>}
        </div>
    );
}
