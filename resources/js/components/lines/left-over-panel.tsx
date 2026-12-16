import type { LineResult } from '@/calc';
import { ItemIcon } from '@/components/game/item-icon';
import { Hint } from '@/components/hint';
import { Num, Panel, PanelHeader } from '@/components/panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import type { LineData } from '@/types/models';
import { ArrowUpFromLine, Plus } from 'lucide-react';

type Props = {
    game: GameLookup;
    lineId: number;
    exports: LineResult['exports'];
    otherLines: LineData[];
    goalItems: Set<number>;
    canEdit: boolean;
    onAddGoal: (itemId: number, rate: number) => void;
};

export function LeftOverPanel({ game, lineId, exports, otherLines, goalItems, canEdit, onAddGoal }: Props) {
    return (
        <Panel>
            <PanelHeader title="Left over" />
            <ul>
                {exports.length === 0 && <li className="text-muted-foreground px-3.5 py-2.5">Everything is used locally.</li>}
                {exports.map((item) => {
                    const itemName = game.item.get(item.itemId)?.name;
                    const takers = otherLines.flatMap((other) =>
                        other.imports
                            .filter((row) => row.exporting_line_id === lineId && row.item_id === item.itemId)
                            .map((row) => ({ id: other.id, name: other.name, rate: Number(row.rate) })),
                    );

                    return (
                        <li key={item.itemId} className="grid gap-1.5 border-b px-3.5 py-2 last:border-b-0">
                            <span className="flex items-center gap-2.5">
                                <ItemIcon game={game} itemId={item.itemId} className="size-7" />
                                <span className="flex-1">{itemName}</span>
                                <Num value={fmt(item.rate)} unit="/min" />
                                {canEdit && !goalItems.has(item.itemId) && (
                                    <Hint label="Add to goals">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-7"
                                            aria-label={`Add ${itemName} to goals`}
                                            onClick={() => onAddGoal(item.itemId, item.rate)}
                                        >
                                            <Plus />
                                        </Button>
                                    </Hint>
                                )}
                            </span>
                            {takers.length > 0 && (
                                <span className="flex flex-wrap gap-1.5 text-xs">
                                    {takers.map((taker) => (
                                        <Badge key={taker.id} variant="secondary">
                                            <ArrowUpFromLine />
                                            {taker.name}: {fmt(taker.rate)}/min
                                        </Badge>
                                    ))}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>
        </Panel>
    );
}
