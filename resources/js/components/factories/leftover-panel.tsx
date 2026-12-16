import { ItemIcon } from '@/components/game/item-icon';
import { Num, Panel, PanelHeader } from '@/components/panel';
import type { GameLookup } from '@/hooks/use-game-data';
import type { Leftover } from '@/lib/factory-summary';
import { fmt } from '@/lib/format';

export function LeftoverPanel({ game, leftovers }: { game: GameLookup; leftovers: Leftover[] }) {
    return (
        <Panel>
            <PanelHeader title="Left over" description="Output that no other line uses yet. Other lines can import it." />
            <ul>
                {leftovers.length === 0 && <li className="text-muted-foreground px-3.5 py-2">Nothing left over.</li>}
                {[...Map.groupBy(leftovers, (row) => row.itemId)].map(([itemId, rows]) => (
                    <li key={itemId} className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5 border-b px-3.5 py-2 last:border-b-0">
                        <ItemIcon game={game} itemId={itemId} className="size-7" />
                        <span>{game.item.get(itemId)?.name}</span>
                        <Num value={fmt(rows.reduce((sum, row) => sum + row.rate, 0))} unit="/min" />
                        {rows.map((row) => (
                            <small
                                key={row.line.id}
                                className="text-muted-foreground col-start-2 col-end-4 flex justify-between gap-2 text-[0.82rem]"
                            >
                                <span className="truncate">{row.line.name}</span>
                                <span className="font-mono">{fmt(row.rate)}</span>
                            </small>
                        ))}
                    </li>
                ))}
            </ul>
        </Panel>
    );
}
