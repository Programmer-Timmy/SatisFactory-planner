import { Hint } from '@/components/hint';
import type { GameLookup } from '@/hooks/use-game-data';
import { iconUrl } from '@/lib/format';

export function ItemIcon({ game, itemId, className }: { game: GameLookup; itemId: number; className?: string }) {
    const item = game.item.get(itemId);

    return item ? (
        <Hint label={item.name}>
            <img loading="lazy" src={iconUrl(item.class_name)} alt={item.name} className={className} />
        </Hint>
    ) : null;
}
