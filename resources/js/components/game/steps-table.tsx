import type { LineResult } from '@/calc';
import { Label, Num, Panel } from '@/components/panel';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import { isFluid, transport } from '@/lib/transport';
import { cn } from '@/lib/utils';
import type { StepRow } from '@/types/models';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const grid = 'xl:grid-cols-[minmax(230px,2.4fr)_100px_minmax(170px,1.4fr)_96px_minmax(170px,1.4fr)]';

type Entry = { step: StepRow; result: LineResult['steps'][number]; index: number };

function Belt({ game, itemId, rate }: { game: GameLookup; itemId: number; rate: number }) {
    const belt = transport(rate, isFluid(game, itemId));

    return (
        <span className="flex min-w-0 items-center gap-1.5 text-sm">
            <img loading="lazy" src={iconUrl(belt.className)} alt="" className="size-6 shrink-0" />
            <span className="truncate">
                {belt.count > 1 && <b className="font-mono font-medium">{belt.count} × </b>}
                {belt.name}
            </span>
        </span>
    );
}

function Row({ game, entries, indent }: { game: GameLookup; entries: Entry[]; indent?: boolean }) {
    const [open, setOpen] = useState(false);
    const first = entries[0];
    const recipe = game.recipe.get(first.step.recipe_id);
    const product = recipe?.products[0];
    const item = product && game.item.get(product.item_id);
    const building = recipe && game.building.get(recipe.building_id);
    const grouped = entries.length > 1;
    const rate = entries.reduce((sum, entry) => sum + Number(entry.step.rate), 0);
    const machines = entries.reduce((sum, entry) => sum + entry.result.machines, 0);
    const power = entries.reduce((sum, entry) => sum + entry.result.power, 0);
    const byproduct = first.result.byproduct && game.item.get(first.result.byproduct.itemId);
    const classes = cn(
        'grid w-full grid-cols-2 items-center gap-x-4 gap-y-2 border-b px-3.5 py-2 text-left last:border-b-0 xl:gap-3',
        grid,
        indent && 'bg-muted/60',
        grouped && 'hover:bg-muted',
    );
    const cells = (
        <>
            <span className={cn('col-span-2 flex min-w-0 items-center gap-2.5 xl:col-span-1', indent && 'pl-9')}>
                {!indent && item && <img loading="lazy" src={iconUrl(item.class_name)} alt="" className="size-7 shrink-0" />}
                <span className="min-w-0 leading-tight">
                    <b className={cn('block truncate', indent ? 'text-sm font-medium' : 'font-semibold')}>{indent ? recipe?.name : item?.name}</b>
                    {!indent && (
                        <span className="text-muted-foreground block truncate text-[0.8rem]">
                            {grouped ? `${entries.length} steps` : recipe?.name}
                        </span>
                    )}
                    {!grouped && byproduct && (
                        <span className="text-muted-foreground flex items-center gap-1 text-[0.8rem]">
                            + <img loading="lazy" src={iconUrl(byproduct.class_name)} alt="" className="size-4" />
                            {fmt(first.result.byproduct?.rate ?? 0)}/min {byproduct.name}
                        </span>
                    )}
                </span>
                {grouped && (
                    <ChevronDown className={cn('text-muted-foreground ml-auto size-4 shrink-0 transition-transform', open && 'rotate-180')} />
                )}
            </span>
            <Num className="xl:text-right" value={fmt(rate)} unit="/min" />
            <span className="flex min-w-0 items-center gap-1.5 text-sm">
                {building && <img loading="lazy" src={buildingIconUrl(building.class_name)} alt="" className="size-6 shrink-0" />}
                <span className="leading-tight">
                    <b className="font-mono font-medium">{fmt(machines)}</b> × {building?.name}
                    {!Number.isInteger(Number(machines.toFixed(6))) && (
                        <small className="text-muted-foreground block text-[0.75rem]">{Math.ceil(machines - 1e-6)} buildings</small>
                    )}
                </span>
            </span>
            <Num className="xl:text-right" value={fmt(power)} unit="MW" />
            {product && <Belt game={game} itemId={product.item_id} rate={rate} />}
        </>
    );

    return (
        <>
            {grouped ? (
                <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={classes}>
                    {cells}
                </button>
            ) : (
                <div className={classes}>{cells}</div>
            )}
            {grouped && open && entries.map((entry) => <Row key={entry.index} game={game} entries={[entry]} indent />)}
        </>
    );
}

export function StepsTable({ game, steps, results }: { game: GameLookup; steps: StepRow[]; results: LineResult['steps'] }) {
    const groups = new Map<number, Entry[]>();
    steps.forEach((step, index) => {
        const itemId = game.recipe.get(step.recipe_id)?.products[0]?.item_id ?? 0;
        groups.set(itemId, [...(groups.get(itemId) ?? []), { step, result: results[index], index }]);
    });

    return (
        <Panel>
            <div className={cn('hidden gap-3 border-b px-3.5 py-2 xl:grid', grid)} aria-hidden>
                <Label>Product</Label>
                <Label className="text-right">Output</Label>
                <Label>Machines</Label>
                <Label className="text-right">Power</Label>
                <Label>Belt or pipe</Label>
            </div>
            {[...groups].map(([itemId, entries]) => (
                <Row key={itemId} game={game} entries={entries} />
            ))}
        </Panel>
    );
}
