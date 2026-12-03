import { calculateLine, type Line } from '@/calc';
import { ItemChip } from '@/components/game/item-chip';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useGameData, type GameLookup } from '@/hooks/use-game-data';
import AppLayout from '@/layouts/app-layout';
import { fmt, toMw } from '@/lib/format';
import type { GoalRow, ImportRow, LineData, StepRow } from '@/types/models';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface Props {
    factory: { id: number; name: string };
    line: LineData;
    otherLines: LineData[];
}

const toLine = (id: number, steps: StepRow[], extra: LineData['extra_power']): Line => ({
    id,
    steps: steps.map((step) => ({
        recipeId: step.recipe_id,
        rate: Number(step.rate),
        clockSpeed: Number(step.clock_speed),
        useSomersloop: step.use_somersloop,
    })),
    extraPower: extra.map((row) => ({ buildingId: row.building_id, count: row.count, clockSpeed: Number(row.clock_speed) })),
});

const toImport = (row: LineData['imports'][number]): ImportRow => ({
    exporting_line_id: row.exporting_line_id,
    item_id: row.item_id,
    rate: Number(row.rate),
});

const num = (value: string) => (value === '' ? 0 : Number(value));

function NumberInput({
    value,
    onChange,
    suffix,
    className,
}: {
    value: number;
    onChange: (value: number) => void;
    suffix?: string;
    className?: string;
}) {
    return (
        <span className="inline-flex items-center gap-1">
            <Input
                className={className ?? 'w-24'}
                type="number"
                min={0}
                step="any"
                value={value}
                onChange={(event) => onChange(num(event.target.value))}
            />
            {suffix && <span className="text-muted-foreground text-sm whitespace-nowrap">{suffix}</span>}
        </span>
    );
}

export default function Show({ factory, line, otherLines }: Props) {
    const game = useGameData();
    const [name, setName] = useState(line.name);
    const [isActive, setIsActive] = useState(line.is_active);
    const [goals, setGoals] = useState<GoalRow[]>(line.goals.map((goal) => ({ ...goal, rate: Number(goal.rate) })));
    const [steps, setSteps] = useState<StepRow[]>(
        line.steps.map((step) => ({ ...step, rate: Number(step.rate), clock_speed: Number(step.clock_speed) })),
    );
    const [imports, setImports] = useState<ImportRow[]>(line.imports.map(toImport));
    const [saving, setSaving] = useState(false);

    const payload = useMemo(
        () => ({ name, is_active: isActive, goals, steps, extra_power: line.extra_power, imports }),
        [name, isActive, goals, steps, imports, line.extra_power],
    );
    const saved = useMemo(
        () =>
            JSON.stringify({
                name: line.name,
                is_active: line.is_active,
                goals: line.goals.map((g) => ({ ...g, rate: Number(g.rate) })),
                steps: line.steps.map((s) => ({ ...s, rate: Number(s.rate), clock_speed: Number(s.clock_speed) })),
                extra_power: line.extra_power,
                imports: line.imports.map(toImport),
            }),
        [line],
    );
    const dirty = JSON.stringify(payload) !== saved;

    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);

        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    const result = useMemo(() => (game ? calculateLine(toLine(line.id, steps, line.extra_power), game.data) : null), [game, steps, line]);
    const available = useMemo(() => {
        if (!game) return new Map<string, number>();
        const map = new Map<string, number>();
        otherLines.forEach((other) =>
            calculateLine(toLine(other.id, other.steps, other.extra_power), game.data).exports.forEach((item) =>
                map.set(`${other.id}:${item.itemId}`, item.rate),
            ),
        );

        return map;
    }, [game, otherLines]);

    const save = () => {
        setSaving(true);
        router.put(`/factories/${factory.id}/lines/${line.id}`, payload, { preserveScroll: true, onFinish: () => setSaving(false) });
    };

    const updateStep = (index: number, patch: Partial<StepRow>) => setSteps(steps.map((step, i) => (i === index ? { ...step, ...patch } : step)));

    const addStep = () =>
        game &&
        setSteps([
            ...steps,
            { recipe_id: game.data.recipes[0].id, rate: 0, clock_speed: 100, use_somersloop: false, is_built: false, is_tested: false },
        ]);
    const addGoal = () => game && setGoals([...goals, { item_id: game.data.items[0].id, rate: 0 }]);

    const chooseSource = (itemId: number, need: number, exportingLineId: number) => {
        const rest = imports.filter((row) => row.item_id !== itemId);
        setImports(exportingLineId ? [...rest, { exporting_line_id: exportingLineId, item_id: itemId, rate: need }] : rest);
    };

    return (
        <AppLayout>
            <Head title={`${name} · ${factory.name}`} />
            <div className="mx-auto w-full max-w-6xl space-y-4 p-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <Link href={`/factories/${factory.id}`} className="text-muted-foreground text-sm hover:underline">
                            {factory.name}
                        </Link>
                        <Input
                            className="font-display mt-1 h-auto border-0 bg-transparent px-0 text-3xl font-semibold shadow-none"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            aria-label="Line name"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox checked={isActive} onCheckedChange={(checked) => setIsActive(checked === true)} /> Active
                        </label>
                        {result && (
                            <Badge variant="secondary" className="font-mono">
                                {toMw(result.power)}
                            </Badge>
                        )}
                        <Button onClick={save} disabled={!dirty || saving}>
                            {dirty ? 'Save changes' : 'Saved'}
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Delete line"
                            onClick={() => confirm('Delete this production line?') && router.delete(`/factories/${factory.id}/lines/${line.id}`)}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>

                {!game || !result ? (
                    <p className="text-muted-foreground">Loading game data...</p>
                ) : (
                    <>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="font-display text-xl">Goals</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {goals.map((goal, index) => (
                                    <div key={goal.id ?? `new-${index}`} className="flex flex-wrap items-center gap-2">
                                        <select
                                            className="bg-background h-9 min-w-48 rounded-md border px-2"
                                            value={goal.item_id}
                                            onChange={(event) =>
                                                setGoals(goals.map((g, i) => (i === index ? { ...g, item_id: Number(event.target.value) } : g)))
                                            }
                                        >
                                            {game.data.items.map((item) => (
                                                <option key={item.id} value={item.id}>
                                                    {item.name}
                                                </option>
                                            ))}
                                        </select>
                                        <NumberInput
                                            value={goal.rate}
                                            suffix="/min"
                                            onChange={(rate) => setGoals(goals.map((g, i) => (i === index ? { ...g, rate } : g)))}
                                        />
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Remove goal"
                                            onClick={() => setGoals(goals.filter((_, i) => i !== index))}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                ))}
                                <Button variant="outline" size="sm" onClick={addGoal}>
                                    <Plus className="size-4" /> Add goal
                                </Button>
                            </CardContent>
                        </Card>

                        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                            <div className="space-y-3">
                                {steps.map((step, index) => (
                                    <StepCard
                                        key={step.id ?? `new-${index}`}
                                        game={game}
                                        step={step}
                                        result={result.steps[index]}
                                        onChange={(patch) => updateStep(index, patch)}
                                        onRemove={() => setSteps(steps.filter((_, i) => i !== index))}
                                    />
                                ))}
                                <Button variant="outline" onClick={addStep}>
                                    <Plus className="size-4" /> Add step
                                </Button>
                            </div>

                            <div className="space-y-4">
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="font-display text-xl">Inputs</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3 text-sm">
                                        {result.imports.length === 0 && <p className="text-muted-foreground">Nothing to import.</p>}
                                        {result.imports.map((need) => {
                                            const sources = otherLines.filter((other) => (available.get(`${other.id}:${need.itemId}`) ?? 0) > 0);
                                            const chosen = imports.find((row) => row.item_id === need.itemId);

                                            return (
                                                <div key={need.itemId} className="space-y-1">
                                                    <ItemChip game={game} itemId={need.itemId} rate={need.rate} />
                                                    {sources.length > 0 && (
                                                        <select
                                                            className="bg-background h-8 w-full rounded-md border px-2"
                                                            value={chosen?.exporting_line_id ?? 0}
                                                            onChange={(event) => chooseSource(need.itemId, need.rate, Number(event.target.value))}
                                                        >
                                                            <option value={0}>Raw or from elsewhere</option>
                                                            {sources.map((other) => (
                                                                <option key={other.id} value={other.id}>
                                                                    {other.name} ({fmt(available.get(`${other.id}:${need.itemId}`) ?? 0)}/min free)
                                                                </option>
                                                            ))}
                                                        </select>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="font-display text-xl">Left over</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-1 text-sm">
                                        {result.exports.length === 0 && <p className="text-muted-foreground">Everything is used locally.</p>}
                                        {result.exports.map((item) => (
                                            <div key={item.itemId}>
                                                <ItemChip game={game} itemId={item.itemId} rate={item.rate} />
                                            </div>
                                        ))}
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </AppLayout>
    );
}

function StepCard({
    game,
    step,
    result,
    onChange,
    onRemove,
}: {
    game: GameLookup;
    step: StepRow;
    result: ReturnType<typeof calculateLine>['steps'][number];
    onChange: (patch: Partial<StepRow>) => void;
    onRemove: () => void;
}) {
    const recipe = game.recipe.get(step.recipe_id);
    const building = recipe ? game.building.get(recipe.building_id) : undefined;
    const product = recipe?.products[0];

    return (
        <Card>
            <CardContent className="space-y-3 py-4">
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        className="bg-background h-9 min-w-56 flex-1 rounded-md border px-2"
                        value={step.recipe_id}
                        onChange={(event) => onChange({ recipe_id: Number(event.target.value) })}
                    >
                        {game.data.recipes.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.name} ({game.building.get(option.building_id)?.name})
                            </option>
                        ))}
                    </select>
                    <NumberInput value={step.rate} suffix="/min" onChange={(rate) => onChange({ rate })} />
                    <Button variant="ghost" size="icon" aria-label="Remove step" onClick={onRemove}>
                        <Trash2 className="size-4" />
                    </Button>
                </div>

                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
                    <div className="space-y-2 text-sm">
                        {product && (
                            <div className="text-muted-foreground">
                                Makes <ItemChip game={game} itemId={product.item_id} />
                            </div>
                        )}
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                            {result.needs.map((need) => (
                                <ItemChip key={need.itemId} game={game} itemId={need.itemId} rate={need.rate} />
                            ))}
                        </div>
                        <div className="text-muted-foreground font-mono">
                            {fmt(result.used)} used here · {fmt(result.left)} left over
                            {result.byproduct && (
                                <>
                                    {' '}
                                    · by-product {fmt(result.byproduct.rate)} ({fmt(result.byproduct.left)} left)
                                </>
                            )}
                        </div>
                    </div>

                    <div className="bg-muted space-y-2 rounded-sm border p-3 text-sm">
                        <div>
                            <span className="font-display text-xl font-semibold">{fmt(result.machines, 2)}x</span> {building?.name}
                            <div className="text-muted-foreground font-mono">
                                {result.build.full} full{result.build.partialClock !== null && ` + 1 at ${fmt(result.build.partialClock)}%`} ·{' '}
                                {toMw(result.power)}
                            </div>
                        </div>
                        <NumberInput
                            className="w-20"
                            value={step.clock_speed}
                            suffix="% clock"
                            onChange={(clock_speed) => onChange({ clock_speed })}
                        />
                        <label className="flex items-center gap-2">
                            <Checkbox checked={step.use_somersloop} onCheckedChange={(checked) => onChange({ use_somersloop: checked === true })} />{' '}
                            Somersloop
                        </label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2">
                                <Checkbox checked={step.is_built} onCheckedChange={(checked) => onChange({ is_built: checked === true })} /> Built
                            </label>
                            <label className="flex items-center gap-2">
                                <Checkbox checked={step.is_tested} onCheckedChange={(checked) => onChange({ is_tested: checked === true })} /> Tested
                            </label>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
