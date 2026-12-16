import { ItemIcon } from '@/components/game/item-icon';
import { NumberField } from '@/components/game/number-field';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import type { GoalRow as GoalData } from '@/types/models';
import { X } from 'lucide-react';

type Props = {
    game: GameLookup;
    goal: GoalData;
    onChange: (rate: number) => void;
    onRemove: () => void;
};

export function GoalRow({ game, goal, onChange, onRemove }: Props) {
    const name = game.item.get(goal.item_id)?.name;

    return (
        <div className="bg-muted flex items-center gap-2.5 rounded-sm border py-2 pr-1.5 pl-2.5">
            <ItemIcon game={game} itemId={goal.item_id} className="size-8 shrink-0" />
            <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
            <div className="w-[112px] shrink-0">
                <NumberField value={goal.rate} onChange={onChange} suffix="/min" label={`Goal per minute of ${name ?? 'item'}`} />
            </div>
            <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove goal ${name ?? ''}`}
                className="text-muted-foreground shrink-0"
                onClick={onRemove}
            >
                <X />
            </Button>
        </div>
    );
}
