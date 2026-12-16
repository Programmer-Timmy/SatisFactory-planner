import { ItemIcon } from '@/components/game/item-icon';
import { Hint } from '@/components/hint';
import { Num } from '@/components/panel';
import type { GameLookup } from '@/hooks/use-game-data';
import type { LineSummary } from '@/lib/factory-summary';
import { fmt } from '@/lib/format';

export function Outputs({
    game,
    outputs,
    limit,
    className,
}: {
    game: GameLookup;
    outputs: LineSummary['outputs'];
    limit: number;
    className: string;
}) {
    const hidden = outputs.slice(limit);

    return (
        <div className="flex flex-wrap items-center gap-2.5">
            {outputs.slice(0, limit).map((output) => (
                <span key={output.itemId} className="inline-flex items-center gap-1">
                    <ItemIcon game={game} itemId={output.itemId} className={className} />
                    <Num value={fmt(output.rate)} unit="/min" />
                </span>
            ))}
            {hidden.length > 0 && (
                <Hint label={hidden.map((output) => game.item.get(output.itemId)?.name).join(', ')}>
                    <span className="text-muted-foreground text-sm">+{hidden.length} more</span>
                </Hint>
            )}
        </div>
    );
}
