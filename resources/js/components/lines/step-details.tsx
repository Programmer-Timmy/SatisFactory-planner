import type { LineResult } from '@/calc';
import { ItemIcon } from '@/components/game/item-icon';
import { Field } from '@/components/game/number-field';
import { UsageFields } from '@/components/lines/usage-fields';
import { Num } from '@/components/panel';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt, iconUrl } from '@/lib/format';
import { transport } from '@/lib/transport';
import type { StepRow } from '@/types/models';

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr]';

type Props = {
    game: GameLookup;
    step: StepRow;
    result: LineResult['steps'][number];
    productId?: number;
    fluid: boolean;
};

export function StepDetails({ game, step, result, productId, fluid }: Props) {
    const belt = transport(Number(step.rate), fluid);

    return (
        <div className="grid content-start gap-3">
            <div className={GRID}>
                <Field label="Output" className="col-span-2 sm:col-span-1">
                    <span className="flex items-center gap-2 font-semibold">
                        {productId !== undefined && <ItemIcon game={game} itemId={productId} className="size-7" />}
                        {productId !== undefined && game.item.get(productId)?.name}
                    </span>
                </Field>
                <UsageFields used={result.used} left={result.left} />
                {result.byproduct && (
                    <>
                        <Field label="By-product" className="col-span-2 sm:col-span-1">
                            <span className="flex items-center gap-2 font-semibold">
                                <ItemIcon game={game} itemId={result.byproduct.itemId} className="size-7" />
                                {game.item.get(result.byproduct.itemId)?.name}
                                <span className="text-muted-foreground font-mono text-sm font-normal">{fmt(result.byproduct.rate)}/min</span>
                            </span>
                        </Field>
                        <UsageFields used={result.byproduct.used} left={result.byproduct.left} />
                    </>
                )}
            </div>
            <div className={`${GRID} border-t pt-3`}>
                <Field label="Needs / min" className="col-span-2 sm:col-span-1">
                    <span className="grid gap-1">
                        {result.needs.length === 0 && <span className="text-muted-foreground text-sm">Nothing</span>}
                        {result.needs.map((need) => (
                            <span key={need.itemId} className="inline-flex items-center gap-1.5 text-sm">
                                <ItemIcon game={game} itemId={need.itemId} className="size-5" />
                                <span className="font-mono">{fmt(need.rate)}</span> {game.item.get(need.itemId)?.name}
                            </span>
                        ))}
                    </span>
                </Field>
                <Field label="Power">
                    <Num value={fmt(result.power)} unit="MW" />
                </Field>
                <Field label={fluid ? 'Output pipe' : 'Output belt'}>
                    <span className="flex items-center gap-2">
                        <img loading="lazy" src={iconUrl(belt.className)} alt="" className="size-7" />
                        <span className="text-sm leading-tight">
                            <b className="font-semibold">
                                {belt.count > 1 ? `${belt.count} × ` : ''}
                                {belt.name}
                            </b>
                            <span className="text-muted-foreground block">for {fmt(Number(step.rate))}/min</span>
                        </span>
                    </span>
                </Field>
            </div>
        </div>
    );
}
