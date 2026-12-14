import { calculateLine } from '@/calc';
import AppLogo from '@/components/app-logo';
import { ItemChip } from '@/components/game/item-chip';
import { ItemSelect } from '@/components/game/item-select';
import { LineDiagram } from '@/components/game/line-diagram';
import { NumberField } from '@/components/game/number-field';
import { StepsTable } from '@/components/game/steps-table';
import { Label, Num, Panel, PanelHeader } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { useGameData } from '@/hooks/use-game-data';
import { fmt, iconUrl, toMw } from '@/lib/format';
import { fillChain, toCalcLine } from '@/lib/lines';
import { type SharedData } from '@/types';
import type { StepRow } from '@/types/models';
import { Head, Link, usePage } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const features: [string, string][] = [
    [
        'Whole factories',
        'Split a factory into production lines. A line can take what another line has left over, and the planner keeps track of who takes how much.',
    ],
    ['Power', 'Every machine counts with its clock speed and Somersloops. Add your generators and see right away when you use more than you make.'],
    ['Mining', 'Mine the inputs of a line with groups of nodes. Pick the purity, the miner and the clock, and the surplus becomes left over.'],
    ['Build tracking', 'Tick off what you built and what you tested, in the table or in the diagram, so you know where you left off last session.'],
    ['Play together', 'Invite friends to a factory as owner, engineer, supervisor or factory worker. Everyone sees the same numbers.'],
    [
        'Change your mind',
        'Swap a recipe and press Balance to recalculate every rate. Undo, redo, and export a line to a file to use it somewhere else.',
    ],
];

function Demo() {
    const { game, error } = useGameData();
    const [itemId, setItemId] = useState<number | null>(null);
    const [rate, setRate] = useState(10);
    const [steps, setSteps] = useState<StepRow[]>([]);

    useEffect(() => {
        if (game && itemId === null)
            setItemId(game.data.items.find((item) => item.class_name === 'Desc_IronPlateReinforced_C')?.id ?? game.data.items[0].id);
    }, [game, itemId]);

    useEffect(() => {
        if (game && itemId !== null) setSteps(fillChain(game.data, [], [{ item_id: itemId, rate }], new Set()));
    }, [game, itemId, rate]);

    const result = useMemo(() => game && calculateLine(toCalcLine({ id: 0, steps, extra_power: [] }), game.data), [game, steps]);

    if (error) return <p className="text-destructive p-4">{error}</p>;
    if (!game || !result || itemId === null) return <p className="text-muted-foreground p-4">Loading game data…</p>;

    const item = game.item.get(itemId);
    const machines = result.steps.reduce((sum, step) => sum + step.build.full + (step.build.partialClock !== null ? 1 : 0), 0);

    return (
        <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <span>I want to make</span>
                <div className="w-32">
                    <NumberField value={rate} onChange={setRate} suffix="/min" label="Rate" min={0.1} />
                </div>
                <ItemSelect game={game} onSelect={setItemId}>
                    <Button variant="outline">
                        {item && <img src={iconUrl(item.class_name)} alt="" className="size-5" />}
                        {item?.name}
                        <ChevronDown />
                    </Button>
                </ItemSelect>
            </div>
            {steps.length === 0 ? (
                <p className="text-muted-foreground">Nothing makes this item. It has to be mined or found.</p>
            ) : (
                <>
                    <StepsTable game={game} steps={steps} results={result.steps} tracking={false} canEdit={false} onChange={() => {}} />
                    <Panel className="grid gap-4 p-3.5 sm:grid-cols-[1fr_auto_auto] sm:items-start">
                        <div className="grid gap-1.5">
                            <Label>Raw inputs</Label>
                            <div className="flex flex-wrap gap-x-4 gap-y-1">
                                {result.imports.map((need) => (
                                    <ItemChip key={need.itemId} game={game} itemId={need.itemId} rate={need.rate} />
                                ))}
                            </div>
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Machines</Label>
                            <Num value={fmt(machines, 0)} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Power</Label>
                            <Num value={toMw(result.power)} />
                        </div>
                    </Panel>
                    <LineDiagram
                        game={game}
                        steps={steps}
                        result={result}
                        extractors={[]}
                        lines={[]}
                        canEdit
                        onTrack={(recipeId, patch) =>
                            setSteps((rows) => rows.map((row) => (row.recipe_id === recipeId ? { ...row, ...patch } : row)))
                        }
                    >
                        <Button variant="outline" className="justify-self-start">
                            Open the diagram
                        </Button>
                    </LineDiagram>
                </>
            )}
        </div>
    );
}

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;
    const start = auth.user ? (
        <Button asChild>
            <Link href={route('factories.index')}>Open your factories</Link>
        </Button>
    ) : (
        <Button asChild>
            <Link href={route('register')}>Create a free account</Link>
        </Button>
    );

    return (
        <>
            <Head title="Plan your factories" />
            <header className="border-b">
                <div className="mx-auto flex max-w-[1280px] items-center gap-3 px-4 py-3">
                    <Link href={route('home')} className="flex items-center">
                        <AppLogo />
                    </Link>
                    <div className="ml-auto flex gap-2">
                        {auth.user ? (
                            <Button asChild>
                                <Link href={route('factories.index')}>Your factories</Link>
                            </Button>
                        ) : (
                            <>
                                <Button variant="ghost" asChild>
                                    <Link href={route('login')}>Log in</Link>
                                </Button>
                                <Button asChild>
                                    <Link href={route('register')}>Register</Link>
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto grid w-full max-w-[1280px] gap-14 px-4 pt-10 pb-16">
                <section className="grid gap-5">
                    <div className="grid max-w-2xl gap-3">
                        <h1 className="font-display text-4xl leading-tight font-semibold sm:text-5xl">Work out the numbers before you build.</h1>
                        <p className="text-muted-foreground text-lg">
                            Satisfactory Planner turns what you want to make into the recipes, machines, belts and power you need. Try it below, no
                            account needed.
                        </p>
                    </div>
                    <Panel>
                        <PanelHeader title="Try it" description="Pick an item and a rate. The full chain is filled in with the standard recipes." />
                        <div className="p-3.5">
                            <Demo />
                        </div>
                    </Panel>
                </section>

                <section className="grid gap-5">
                    <h2 className="font-display text-3xl font-semibold">With an account you can also</h2>
                    <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                        {features.map(([title, text]) => (
                            <div key={title} className="border-primary grid gap-1 border-l-2 pl-3">
                                <dt className="font-display text-xl font-semibold">{title}</dt>
                                <dd className="text-muted-foreground">{text}</dd>
                            </div>
                        ))}
                    </dl>
                    <div>{start}</div>
                </section>
            </main>

            <footer className="border-t">
                <div className="text-muted-foreground mx-auto flex max-w-[1280px] flex-wrap gap-x-6 gap-y-2 px-4 py-5 text-sm">
                    <span>Made by Programmer Timmy, a fan project not affiliated with Coffee Stain Studios.</span>
                    <a href="https://github.com/Programmer-Timmy/SatisFactory-planner" className="hover:text-foreground underline">
                        Source on GitHub
                    </a>
                    <a href="https://forms.gle/fAd5LrGRATYwFHzr7" className="hover:text-foreground underline">
                        Leave feedback
                    </a>
                </div>
            </footer>
        </>
    );
}
