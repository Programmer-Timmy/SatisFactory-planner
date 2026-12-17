import { Crumbs, Num, Panel } from '@/components/panel';
import { CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import { Head, Link } from '@inertiajs/react';

interface Line {
    name: string;
    class_name: string;
    slug: string | null;
    rate: number;
}

interface Mined {
    building: string;
    building_class: string;
    rate: number;
    power_used: number;
}

interface Recipe {
    name: string;
    building: string;
    building_class: string;
    power_used: number;
    mined?: Mined[];
    ingredients: Line[];
    products: Line[];
}

interface Item {
    name: string;
    class_name: string;
    slug: string;
    form: string;
    description: string | null;
    stack_size: number;
    sink_points: number;
    energy: string;
}

const minedRecipes = (item: Item, mined: Mined[]): Recipe[] => {
    const miners = mined.filter((m) => m.building.startsWith('Miner Mk.'));
    const groups = [...(miners.length ? [miners] : []), ...mined.filter((m) => !miners.includes(m)).map((m) => [m])];

    return groups.map((group) => ({
        name: group.length > 1 || group[0].building.startsWith('Miner Mk.') ? 'Mined from a resource node' : `Extracted with a ${group[0].building}`,
        building: group[0].building,
        building_class: group[0].building_class,
        power_used: group[0].power_used,
        mined: group,
        ingredients: [],
        products: [{ name: item.name, class_name: item.class_name, slug: item.slug, rate: group[0].rate }],
    }));
};

function Inline({ lines, current }: { lines: Line[]; current: string }) {
    return (
        <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            {lines.map((line) => (
                <span key={line.name} className="inline-flex items-center gap-1.5">
                    <img src={iconUrl(line.class_name)} alt="" width={20} height={20} loading="lazy" className="size-5" />
                    <Num value={fmt(line.rate, 2)} />
                    {line.slug && line.slug !== current ? (
                        <Link href={route('items.show', line.slug)} className="underline underline-offset-4">
                            {line.name}
                        </Link>
                    ) : (
                        <span>{line.name}</span>
                    )}
                </span>
            ))}
        </span>
    );
}

const Arrow = () => <span className="text-muted-foreground">→</span>;

function Building({ recipe }: { recipe: Recipe }) {
    const group = recipe.mined ?? [];
    const name = group.length > 1 ? `${group[0].building} to ${group.at(-1)?.building.replace('Miner ', '')}` : recipe.building;

    return (
        <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
            <img src={buildingIconUrl(recipe.building_class)} alt="" width={32} height={32} loading="lazy" className="size-8 shrink-0" />
            {name}
        </span>
    );
}

function Flow({ recipe, current }: { recipe: Recipe; current: string }) {
    const product = recipe.products[0];

    return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {recipe.mined ? <span className="text-muted-foreground">Resource node</span> : <Inline lines={recipe.ingredients} current={current} />}
            <Arrow />
            <Building recipe={recipe} />
            <Arrow />
            {recipe.mined ? (
                <span className="inline-flex items-center gap-1.5">
                    <img src={iconUrl(product.class_name)} alt="" width={20} height={20} className="size-5" />
                    <Num value={recipe.mined.map((m) => fmt(m.rate, 2)).join(' · ')} />
                    <span>{product.name}</span>
                </span>
            ) : (
                <Inline lines={recipe.products} current={current} />
            )}
        </span>
    );
}

function Power({ recipe }: { recipe: Recipe }) {
    const group = recipe.mined ?? [];
    if (group.length > 1) {
        return (
            <Num
                value={`${fmt(group[0].power_used, 1)} to ${fmt(group.at(-1)?.power_used ?? 0, 1)}`}
                unit="MW"
                className="text-muted-foreground text-sm"
            />
        );
    }
    return recipe.power_used > 0 ? <Num value={fmt(recipe.power_used, 1)} unit="MW" className="text-muted-foreground text-sm" /> : null;
}

function RecipeList({ title, recipes, current }: { title: string; recipes: Recipe[]; current: string }) {
    return (
        <section className="grid gap-3">
            <h2 className="font-display text-xl font-semibold">{title}</h2>
            {recipes.length === 0 && <p className="text-muted-foreground">No recipe.</p>}
            <Panel>
                <ul className="divide-y">
                    {recipes.map((recipe) => (
                        <li key={recipe.name} className="grid gap-1 px-3.5 py-2.5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-4">
                            <div className="grid gap-1">
                                <span className="font-semibold">{recipe.name}</span>
                                <Flow recipe={recipe} current={current} />
                            </div>
                            <Power recipe={recipe} />
                        </li>
                    ))}
                </ul>
            </Panel>
        </section>
    );
}

const forms: Record<string, string> = { RF_SOLID: 'Solid', RF_LIQUID: 'Liquid', RF_GAS: 'Gas' };

function ItemDetails({ item }: { item: Item }) {
    const fluid = item.form === 'RF_LIQUID' || item.form === 'RF_GAS';
    const energy = Number(item.energy);
    const facts = [
        ['Form', forms[item.form] ?? 'Unknown'],
        energy > 0 && ['Energy', `${fmt(energy)} MJ${fluid ? '/m³' : ''}`],
        item.stack_size > 0 && ['Stack size', fluid ? `${fmt(item.stack_size / 1000)} m³` : fmt(item.stack_size, 0)],
        ['Sink points', fluid || item.sink_points === 0 ? 'Not sinkable' : fmt(item.sink_points, 0)],
    ].filter((fact) => fact !== false);

    return (
        <Panel>
            <CardContent className="grid grid-cols-[4rem_1fr] items-center gap-4 p-3.5 sm:grid-cols-[5rem_1fr_16rem]">
                <img src={iconUrl(item.class_name)} alt="" width={80} height={80} className="size-16 sm:size-20" />
                <div>
                    <h1 className="font-display text-3xl font-semibold">{item.name}</h1>
                    {item.description && <p className="mt-1">{item.description}</p>}
                </div>
                <dl className="col-span-2 grid gap-1 text-sm sm:col-span-1">
                    {facts.map(([label, value]) => (
                        <div key={label} className="flex justify-between border-b py-1 last:border-0">
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className="font-mono">{value}</dd>
                        </div>
                    ))}
                </dl>
            </CardContent>
        </Panel>
    );
}

export default function ItemShow({ item, madeBy, usedIn, mined }: { item: Item; madeBy: Recipe[]; usedIn: Recipe[]; mined: Mined[] }) {
    const made = [...minedRecipes(item, mined), ...madeBy];

    return (
        <AppLayout>
            <Head title={`${item.name}: recipes and rates`} />
            <section className="mx-auto grid w-full max-w-[860px] gap-6 px-4 pt-6 pb-12">
                <Crumbs items={[['Items', route('items.index')], [item.name]]} />
                <ItemDetails item={item} />
                <p className="text-muted-foreground">
                    {made.length} {made.length === 1 ? 'recipe makes' : 'recipes make'} {item.name} and {usedIn.length}{' '}
                    {usedIn.length === 1 ? 'uses' : 'use'} it. Rates are per minute for one machine at 100% clock speed.{' '}
                    <Link href={route('demo')} className="text-foreground underline underline-offset-4">
                        Plan a whole production line
                    </Link>{' '}
                    to see how many machines you need.
                </p>
                <RecipeList title={`Recipes that make ${item.name}`} recipes={made} current={item.slug} />
                <RecipeList title={`Recipes that use ${item.name}`} recipes={usedIn} current={item.slug} />
            </section>
        </AppLayout>
    );
}
