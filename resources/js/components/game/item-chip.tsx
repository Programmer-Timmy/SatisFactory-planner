import type { GameLookup } from '@/hooks/use-game-data';
import { fmt, iconUrl } from '@/lib/format';

export function ItemChip({ game, itemId, rate }: { game: GameLookup; itemId: number; rate?: number }) {
    const item = game.item.get(itemId);
    if (!item) return null;

    return (
        <span className="inline-flex items-center gap-1.5">
            <img loading="lazy" src={iconUrl(item.class_name)} alt="" className="size-5" />
            <span>{item.name}</span>
            {rate !== undefined && <span className="text-muted-foreground font-mono">{fmt(rate)}/min</span>}
        </span>
    );
}
