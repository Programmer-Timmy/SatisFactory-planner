import type { GameRecipe } from '@/calc';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import { Check, ChevronDown } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

function RecipeVisual({ game, recipe }: { game: GameLookup; recipe: GameRecipe }) {
    const building = game.building.get(recipe.building_id);
    const part = (itemId: number, rate: number) => {
        const item = game.item.get(itemId);

        return (
            <span key={itemId} className="inline-flex items-center gap-0.5" title={item?.name}>
                {item && <img src={iconUrl(item.class_name)} alt={item.name} className="size-6" />}
                <span className="text-muted-foreground font-mono text-xs">{fmt(rate)}</span>
            </span>
        );
    };

    return (
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
            {recipe.ingredients.map((line) => part(line.item_id, line.rate))}
            <span className="text-muted-foreground text-xs">→</span>
            {building && <img src={buildingIconUrl(building.class_name)} alt={building.name} title={building.name} className="size-6" />}
            <span className="text-muted-foreground text-xs">→</span>
            {recipe.products.map((line) => part(line.item_id, line.rate))}
        </span>
    );
}

export function RecipeSelect({
    game,
    recipeId,
    onSelect,
    children,
}: {
    game: GameLookup;
    recipeId?: number;
    onSelect: (id: number) => void;
    children?: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const current = recipeId ? game.recipe.get(recipeId) : undefined;
    const product = current?.products[0];
    const productItem = product ? game.item.get(product.item_id) : undefined;
    const building = current ? game.building.get(current.building_id) : undefined;

    const searchText = (recipe: GameRecipe) =>
        [
            recipe.name,
            ...recipe.products.map((line) => game.item.get(line.item_id)?.name),
            ...recipe.ingredients.map((line) => game.item.get(line.item_id)?.name),
        ].join(' ');

    const groups = useMemo(() => {
        const all = game.data.recipes;
        const makes = product ? all.filter((recipe) => recipe.products.some((line) => line.item_id === product.item_id)) : [];
        const uses = product ? all.filter((recipe) => recipe.ingredients.some((line) => line.item_id === product.item_id)) : [];
        const shown = new Set([...makes, ...uses].map((recipe) => recipe.id));

        return [
            [`Makes ${productItem?.name ?? ''}`, makes],
            [`Uses ${productItem?.name ?? ''}`, uses],
            ['All recipes', all.filter((recipe) => !shown.has(recipe.id))],
        ].filter(([, list]) => (list as GameRecipe[]).length > 0) as [string, GameRecipe[]][];
    }, [game, product, productItem]);

    return (
        <Popover open={open} onOpenChange={setOpen} modal={false}>
            <PopoverTrigger asChild>
                {children ?? (
                    <button className="bg-card hover:border-muted-foreground flex h-9 w-full min-w-0 items-center gap-2 rounded-sm border px-2 text-left">
                        {productItem && <img src={iconUrl(productItem.class_name)} alt="" className="size-6 shrink-0" />}
                        <span className="min-w-0 flex-1 truncate">
                            <b className="font-semibold">{current?.name}</b>
                            <span className="text-muted-foreground text-[0.8rem]">
                                {' '}
                                · {building?.name} · {fmt(product?.rate ?? 0)}/min each
                            </span>
                        </span>
                        <ChevronDown className="text-muted-foreground size-3.5 shrink-0" />
                    </button>
                )}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[min(440px,90vw)] rounded-sm p-0" onOpenAutoFocus={(event) => event.preventDefault()}>
                <Command>
                    <CommandInput placeholder="Search by product, ingredient or recipe" />
                    <CommandList className="max-h-[360px]">
                        <CommandEmpty>No recipe found.</CommandEmpty>
                        {groups.map(([heading, list]) => (
                            <CommandGroup key={heading} heading={heading}>
                                {list.map((recipe) => (
                                    <CommandItem
                                        key={`${heading}-${recipe.id}`}
                                        value={`${searchText(recipe)} ${recipe.id}`}
                                        onSelect={() => {
                                            onSelect(recipe.id);
                                            setOpen(false);
                                        }}
                                        className="items-start gap-2.5 rounded-sm py-2"
                                    >
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-2">
                                                <b className="font-semibold">{recipe.name.replace(' (Alternate)', '')}</b>
                                                {recipe.is_alternate && (
                                                    <span className="border-secondary font-display text-secondary rounded-[1px] border px-1 text-[0.72rem] font-bold tracking-wider uppercase">
                                                        Alt
                                                    </span>
                                                )}
                                            </span>
                                            <RecipeVisual game={game} recipe={recipe} />
                                        </span>
                                        {recipe.id === recipeId && <Check className="text-ink mt-1" />}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        ))}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
