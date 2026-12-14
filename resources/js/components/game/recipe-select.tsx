import type { GameRecipe } from '@/calc';
import { Hint } from '@/components/hint';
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
            <Hint key={itemId} label={item?.name}>
                <span className="inline-flex items-center gap-0.5">
                    {item && <img loading="lazy" src={iconUrl(item.class_name)} alt={item.name} className="size-6" />}
                    <span className="text-muted-foreground font-mono text-xs">{fmt(rate)}</span>
                </span>
            </Hint>
        );
    };

    return (
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
            {recipe.ingredients.map((line) => part(line.item_id, line.rate))}
            <span className="text-muted-foreground text-xs">→</span>
            {building && (
                <Hint label={building.name}>
                    <img loading="lazy" src={buildingIconUrl(building.class_name)} alt={building.name} className="size-6" />
                </Hint>
            )}
            <span className="text-muted-foreground text-xs">→</span>
            {recipe.products.map((line) => part(line.item_id, line.rate))}
        </span>
    );
}

function Needed({ game, recipe, need }: { game: GameLookup; recipe: GameRecipe; need: { itemId: number; rate: number } }) {
    const made = recipe.products.find((line) => line.item_id === need.itemId);

    return made ? (
        <span className="mt-1 block text-xs">
            <b className="font-mono font-medium">{fmt(need.rate / made.rate)}</b> × {game.building.get(recipe.building_id)?.name} for {fmt(need.rate)}
            /min
        </span>
    ) : null;
}

export function RecipeSelect({
    game,
    recipeId,
    onSelect,
    recipes,
    heading,
    need,
    children,
}: {
    game: GameLookup;
    recipeId?: number;
    onSelect: (id: number) => void;
    recipes?: GameRecipe[];
    heading?: string;
    need?: { itemId: number; rate: number };
    children?: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const current = recipeId ? game.recipe.get(recipeId) : undefined;
    const product = current?.products[0];
    const productItem = product ? game.item.get(product.item_id) : undefined;
    const building = current ? game.building.get(current.building_id) : undefined;

    const groups = useMemo(() => {
        const all = recipes ?? game.data.recipes;
        const q = query.trim().toLowerCase();

        if (!q && recipes) return [[heading ?? 'Recipes', recipes]] as [string, GameRecipe[]][];

        if (!q) {
            const makes = product ? all.filter((recipe) => recipe.products.some((line) => line.item_id === product.item_id)) : [];
            const uses = product ? all.filter((recipe) => recipe.ingredients.some((line) => line.item_id === product.item_id)) : [];
            const shown = new Set([...makes, ...uses].map((recipe) => recipe.id));

            return [
                [`Makes ${productItem?.name ?? ''}`, makes],
                [`Uses ${productItem?.name ?? ''}`, uses],
                ['All recipes', all.filter((recipe) => !shown.has(recipe.id))],
            ].filter(([, list]) => (list as GameRecipe[]).length > 0) as [string, GameRecipe[]][];
        }

        const words = q.split(/\s+/);
        const rank = (text: string) => {
            const t = text.toLowerCase();
            if (t === q) return 0;
            if (t.startsWith(q)) return 1;
            if (t.split(/[\s()-]+/).some((word) => word.startsWith(q))) return 2;
            if (t.includes(q) || words.every((word) => t.includes(word))) return 3;

            return -1;
        };
        const taken = new Set<number>();
        const search = (heading: string, texts: (recipe: GameRecipe) => (string | undefined)[]): [string, GameRecipe[]] => {
            const found = all
                .filter((recipe) => !taken.has(recipe.id))
                .map(
                    (recipe) =>
                        [
                            recipe,
                            Math.min(
                                ...texts(recipe)
                                    .map((text) => rank(text ?? ''))
                                    .map((value) => (value < 0 ? 99 : value)),
                            ),
                        ] as const,
                )
                .filter(([, score]) => score < 99)
                .sort(
                    (a, b) =>
                        a[1] - b[1] ||
                        Number(a[0].is_alternate) - Number(b[0].is_alternate) ||
                        a[0].name.length - b[0].name.length ||
                        a[0].name.localeCompare(b[0].name),
                )
                .map(([recipe]) => recipe);
            found.forEach((recipe) => taken.add(recipe.id));

            return [heading, found];
        };

        return [
            search('Matching name', (recipe) => [recipe.name]),
            search('Output product', (recipe) => recipe.products.map((line) => game.item.get(line.item_id)?.name)),
            search('Input ingredient', (recipe) => recipe.ingredients.map((line) => game.item.get(line.item_id)?.name)),
        ].filter(([, list]) => list.length > 0);
    }, [game, product, productItem, query, recipes, heading]);

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                setQuery('');
            }}
            modal={false}
        >
            <PopoverTrigger asChild>
                {children ?? (
                    <button className="bg-card hover:border-muted-foreground flex h-9 w-full min-w-0 items-center gap-2 rounded-sm border px-2 text-left">
                        {productItem && <img loading="lazy" src={iconUrl(productItem.class_name)} alt="" className="size-6 shrink-0" />}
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
            <PopoverContent
                aria-label={heading ?? 'Choose a recipe'}
                align="start"
                className="w-[min(440px,90vw)] rounded-sm p-0"
                onOpenAutoFocus={(event) => matchMedia('(pointer: coarse)').matches && event.preventDefault()}
            >
                <Command shouldFilter={false}>
                    <CommandInput value={query} onValueChange={setQuery} placeholder="Search by recipe, output or input" />
                    <CommandList className="max-h-[360px]">
                        <CommandEmpty>No recipe found.</CommandEmpty>
                        {groups.map(([heading, list]) => (
                            <CommandGroup key={heading} heading={heading}>
                                {list.map((recipe) => (
                                    <CommandItem
                                        key={`${heading}-${recipe.id}`}
                                        value={String(recipe.id)}
                                        onSelect={() => {
                                            onSelect(recipe.id);
                                            setOpen(false);
                                            setQuery('');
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
                                            {need && <Needed game={game} recipe={recipe} need={need} />}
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
