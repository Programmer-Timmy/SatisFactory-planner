import { Crumbs, Num, Panel } from '@/components/panel';
import { CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { fmt, iconUrl } from '@/lib/format';
import { Head, Link } from '@inertiajs/react';

interface Line {
    name: string;
    class_name: string;
    slug: string | null;
    rate: number;
}

interface Recipe {
    name: string;
    building: string;
    power_used: number;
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

function Lines({ lines, current }: { lines: Line[]; current: string }) {
    return (
        <ul className="grid gap-1">
            {lines.map((line) => (
                <li key={line.name} className="flex items-center gap-2">
                    <img src={iconUrl(line.class_name)} alt="" width={24} height={24} loading="lazy" className="size-6" />
                    <Num value={fmt(line.rate, 2)} unit="/min" />
                    {line.slug && line.slug !== current ? (
                        <Link href={route('items.show', line.slug)} className="underline underline-offset-4">
                            {line.name}
                        </Link>
                    ) : (
                        <span>{line.name}</span>
                    )}
                </li>
            ))}
        </ul>
    );
}

function RecipeList({ title, recipes, current }: { title: string; recipes: Recipe[]; current: string }) {
    return (
        <section className="grid gap-3">
            <h2 className="font-display text-xl font-semibold">{title}</h2>
            {recipes.length === 0 && <p className="text-muted-foreground">No recipe.</p>}
            {recipes.map((recipe) => (
                <Panel key={recipe.name}>
                    <CardContent className="grid gap-3 p-3.5">
                        <h3 className="font-semibold">{recipe.name}</h3>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-1">
                                <span className="text-muted-foreground text-sm">Needs</span>
                                <Lines lines={recipe.ingredients} current={current} />
                            </div>
                            <div className="grid gap-1">
                                <span className="text-muted-foreground text-sm">Makes</span>
                                <Lines lines={recipe.products} current={current} />
                            </div>
                        </div>
                        <p className="text-muted-foreground text-sm">
                            Made in a {recipe.building} at 100% clock speed, using <Num value={fmt(recipe.power_used, 1)} unit="MW" />.
                        </p>
                    </CardContent>
                </Panel>
            ))}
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

export default function ItemShow({ item, madeBy, usedIn }: { item: Item; madeBy: Recipe[]; usedIn: Recipe[] }) {
    return (
        <AppLayout>
            <Head title={`${item.name}: recipes and rates`} />
            <section className="mx-auto grid w-full max-w-[860px] gap-6 px-4 pt-6 pb-12">
                <Crumbs items={[['Items', route('items.index')], [item.name]]} />
                <ItemDetails item={item} />
                <p className="text-muted-foreground">
                    {madeBy.length} {madeBy.length === 1 ? 'recipe makes' : 'recipes make'} {item.name} and {usedIn.length}{' '}
                    {usedIn.length === 1 ? 'uses' : 'use'} it. Rates are per minute for one machine at 100% clock speed.{' '}
                    <Link href={route('demo')} className="text-foreground underline underline-offset-4">
                        Plan a whole production line
                    </Link>{' '}
                    to see how many machines you need.
                </p>
                <RecipeList title={`Recipes that make ${item.name}`} recipes={madeBy} current={item.slug} />
                <RecipeList title={`Recipes that use ${item.name}`} recipes={usedIn} current={item.slug} />
            </section>
        </AppLayout>
    );
}
