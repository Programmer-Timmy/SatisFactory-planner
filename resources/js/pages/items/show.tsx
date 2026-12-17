import { Crumbs, Num, Panel } from '@/components/panel';
import { Badge } from '@/components/ui/badge';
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
    is_alternate: boolean;
    building: string;
    power_used: number;
    ingredients: Line[];
    products: Line[];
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
                        <h3 className="flex flex-wrap items-center gap-2 font-semibold">
                            {recipe.name}
                            {recipe.is_alternate && <Badge variant="outline">Alternate</Badge>}
                        </h3>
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

export default function ItemShow({
    item,
    madeBy,
    usedIn,
}: {
    item: { name: string; class_name: string; slug: string };
    madeBy: Recipe[];
    usedIn: Recipe[];
}) {
    return (
        <AppLayout>
            <Head title={`${item.name}: recipes and rates`} />
            <section className="mx-auto grid w-full max-w-[860px] gap-6 px-4 pt-6 pb-12">
                <div>
                    <Crumbs items={[['Items', route('items.index')], [item.name]]} />
                    <h1 className="font-display flex items-center gap-3 text-3xl font-semibold">
                        <img src={iconUrl(item.class_name)} alt="" width={40} height={40} className="size-10" />
                        {item.name}
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        {madeBy.length} recipes make {item.name} and {usedIn.length} use it. Rates are per minute for one machine at 100% clock speed.{' '}
                        <Link href={route('demo')} className="text-foreground underline underline-offset-4">
                            Plan a whole production line
                        </Link>{' '}
                        to see how many machines you need.
                    </p>
                </div>
                <RecipeList title={`Recipes that make ${item.name}`} recipes={madeBy} current={item.slug} />
                <RecipeList title={`Recipes that use ${item.name}`} recipes={usedIn} current={item.slug} />
            </section>
        </AppLayout>
    );
}
