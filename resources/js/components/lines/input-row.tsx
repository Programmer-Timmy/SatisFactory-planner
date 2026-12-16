import { extractorsFor } from '@/calc';
import { ExtractorDialog } from '@/components/game/extractor-dialog';
import { ImportDialog } from '@/components/game/import-dialog';
import { ItemIcon } from '@/components/game/item-icon';
import { RecipeSelect } from '@/components/game/recipe-select';
import { InputBadges } from '@/components/lines/input-badges';
import { Num } from '@/components/panel';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import { producersOf, type Keyed } from '@/lib/lines';
import { cn } from '@/lib/utils';
import type { ExtractorRow, ImportRow, LineData } from '@/types/models';
import { Check, ChevronDown, Link2, Pickaxe, Plus, TriangleAlert } from 'lucide-react';

type Props = {
    game: GameLookup;
    need: { itemId: number; rate: number };
    open: boolean;
    shortfall: number;
    over: boolean;
    shown: boolean;
    canEdit: boolean;
    otherLines: LineData[];
    available: Map<string, number>;
    imports: ImportRow[];
    mined: Keyed<ExtractorRow>[];
    onToggle: () => void;
    onImportsChange: (next: ImportRow[]) => void;
    onExtractorsChange: (next: Keyed<ExtractorRow>[]) => void;
    onProduce: (recipeId: number, rate: number) => void;
};

export function InputRow({
    game,
    need,
    open,
    shortfall,
    over,
    shown,
    canEdit,
    otherLines,
    available,
    imports,
    mined,
    onToggle,
    onImportsChange,
    onExtractorsChange,
    onProduce,
}: Props) {
    const itemName = game.item.get(need.itemId)?.name ?? '';
    const producers = producersOf(game.data, need.itemId);
    const free = (lineId: number) => available.get(`${lineId}:${need.itemId}`) ?? 0;
    const sources = otherLines.filter((other) => free(other.id) > 0 || imports.some((row) => row.exporting_line_id === other.id));

    return (
        <li className={cn('grid gap-1.5 border-b px-3.5 py-2.5 last:border-b-0', !shown && 'text-muted-foreground py-1.5')}>
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                {open ? <TriangleAlert className="text-warn size-4" /> : <Check className="text-good size-4" />}
                <span className="sr-only">{open ? 'Open:' : 'Covered:'}</span>
                <ItemIcon game={game} itemId={need.itemId} className={open ? 'size-7' : 'size-5'} />
                <span className={cn('flex-1 font-semibold', shown && 'min-w-28')}>{itemName}</span>
                <Num value={fmt(need.rate)} unit="/min" />
                {!open && (
                    <Button variant="ghost" size="icon-sm" aria-label={`Details of ${itemName}`} aria-expanded={shown} onClick={onToggle}>
                        <ChevronDown className={cn('transition-transform', shown && 'rotate-180')} />
                    </Button>
                )}
                {canEdit && shown && (
                    <span className="flex gap-2.5">
                        {sources.length > 0 && (
                            <ImportDialog
                                itemId={need.itemId}
                                itemName={itemName}
                                need={need.rate}
                                sources={sources.map((other) => ({ id: other.id, name: other.name, free: free(other.id) }))}
                                rows={imports}
                                onChange={onImportsChange}
                            >
                                <Button variant="outline" size="icon-sm" aria-label={`Take ${itemName} from other lines`}>
                                    <Link2 />
                                </Button>
                            </ImportDialog>
                        )}
                        {producers.length > 0 && need.rate > 0 && (
                            <RecipeSelect
                                game={game}
                                recipes={producers}
                                need={{ ...need, rate: shortfall || need.rate }}
                                heading={`Makes ${itemName}`}
                                onSelect={(recipeId) => onProduce(recipeId, shortfall || need.rate)}
                            >
                                <Button variant="outline" size="icon-sm" aria-label={`Produce ${itemName} in this line`}>
                                    <Plus />
                                </Button>
                            </RecipeSelect>
                        )}
                        {extractorsFor(game.data, need.itemId).length > 0 && (
                            <ExtractorDialog game={game} itemId={need.itemId} need={need.rate} rows={mined} onChange={onExtractorsChange}>
                                <Button variant="outline" size="icon-sm" aria-label={`Mine ${itemName}`}>
                                    <Pickaxe />
                                </Button>
                            </ExtractorDialog>
                        )}
                    </span>
                )}
            </span>
            {shown && (imports.length > 0 || mined.length > 0) && (
                <InputBadges game={game} otherLines={otherLines} imports={imports} mined={mined} shortfall={shortfall} over={over} />
            )}
        </li>
    );
}
