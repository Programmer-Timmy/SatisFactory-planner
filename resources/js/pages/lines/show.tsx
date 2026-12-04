import { calculateLine, type GameData, type LineResult } from '@/calc';
import { ImportDialog } from '@/components/game/import-dialog';
import { ItemSelect } from '@/components/game/item-select';
import { LineDiagram } from '@/components/game/line-diagram';
import { LinePowerDialog } from '@/components/game/line-power-dialog';
import { Field, NumberField } from '@/components/game/number-field';
import { RecipeSelect } from '@/components/game/recipe-select';
import { StepsTable } from '@/components/game/steps-table';
import { Crumbs, Label, Num, Panel, PanelHeader } from '@/components/panel';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { useGameData, type GameLookup } from '@/hooks/use-game-data';
import { useHistory } from '@/hooks/use-history';
import AppLayout from '@/layouts/app-layout';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import { balanceChain, fillChain, newStep, producersOf, round, stepForItem, toCalcLine } from '@/lib/lines';
import { isFluid, transport } from '@/lib/transport';
import { cn } from '@/lib/utils';
import type { ExtraPowerRow, GoalRow, ImportRow, LineData, StepRow } from '@/types/models';
import { Head, router } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Check,
    ChevronDown,
    ChevronsUpDown,
    LayoutGrid,
    Link2,
    List,
    Loader2,
    MoreHorizontal,
    Network,
    Plus,
    Redo2,
    Scale,
    Trash2,
    Undo2,
    Wand2,
    X,
    Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface Props {
    factory: { id: number; name: string };
    line: LineData;
    otherLines: LineData[];
}

type Keyed<T> = T & { uid: string };
type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

let counter = 0;
const uid = () => `row-${++counter}`;
const keyed = <T,>(rows: T[]): Keyed<T>[] => rows.map((row) => ({ ...row, uid: uid() }));
const toImport = (row: LineData['imports'][number]): ImportRow => ({
    exporting_line_id: row.exporting_line_id,
    item_id: row.item_id,
    rate: Number(row.rate),
});
const omit = <T extends object, K extends keyof T>(row: T, key: K): Omit<T, K> => {
    const copy = { ...row };
    delete copy[key];

    return copy;
};
const stripUid = <T extends { uid: string }>(row: T) => omit(row, 'uid');
const withoutId = <T extends { id?: number }>(row: T) => omit(row, 'id');

function ItemIcon({ game, itemId, className }: { game: GameLookup; itemId: number; className?: string }) {
    const item = game.item.get(itemId);

    return item ? <img loading="lazy" src={iconUrl(item.class_name)} alt={item.name} title={item.name} className={className} /> : null;
}

function StepCard({
    game,
    step,
    result,
    tracking,
    isGoal,
    defaultOpen,
    onChange,
    onRemove,
}: {
    game: GameLookup;
    step: StepRow;
    result: LineResult['steps'][number];
    tracking: boolean;
    isGoal: boolean;
    defaultOpen: boolean;
    onChange: (patch: Partial<StepRow>) => void;
    onRemove: () => void;
}) {
    const recipe = game.recipe.get(step.recipe_id);
    const building = recipe ? game.building.get(recipe.building_id) : undefined;
    const product = recipe?.products[0];
    const productItem = product ? game.item.get(product.item_id) : undefined;
    const fluid = product ? isFluid(game, product.item_id) : false;
    const belt = transport(Number(step.rate), fluid);
    const count = result.build.full + (result.build.partialClock !== null ? 1 : 0);
    const clock = fmt(Number(step.clock_speed));
    const partial = result.build.partialClock !== null ? `1 at ${fmt(result.build.partialClock)}%` : null;
    const hint = partial ? (result.build.full > 0 ? `${result.build.full} at ${clock}% + ${partial}` : partial) : `at ${clock}% clock`;
    const byproductItem = result.byproduct ? game.item.get(result.byproduct.itemId) : undefined;
    const [open, setOpen] = useState(defaultOpen);

    return (
        <Panel>
            <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={open ? 'Hide details' : 'Show details'}
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                >
                    <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
                </Button>
                <div className="min-w-[220px] flex-1">
                    <RecipeSelect game={game} recipeId={step.recipe_id} onSelect={(recipe_id) => onChange({ recipe_id })} />
                </div>
                <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                    {!open && (
                        <span className="text-muted-foreground shrink-0 text-sm">
                            {count} × {building?.name}
                        </span>
                    )}
                    {isGoal && (
                        <Badge variant="outline" className="border-primary/50 bg-primary/10 text-ink shrink-0 rounded-full">
                            Goal
                        </Badge>
                    )}
                    {tracking && (
                        <span className="bg-muted flex shrink-0 items-center gap-3 rounded-sm border px-2.5 py-1.5 text-sm">
                            <label className="flex items-center gap-1.5">
                                <Checkbox checked={step.is_built} onCheckedChange={(checked) => onChange({ is_built: checked === true })} />
                                Built
                            </label>
                            <label className="flex items-center gap-1.5">
                                <Checkbox checked={step.is_tested} onCheckedChange={(checked) => onChange({ is_tested: checked === true })} />
                                Tested
                            </label>
                        </span>
                    )}
                    <div className="w-28 shrink-0">
                        <NumberField value={Number(step.rate)} onChange={(rate) => onChange({ rate })} suffix="/min" label="Quantity per minute" />
                    </div>
                    <Button variant="ghost" size="icon" aria-label="Remove step" onClick={onRemove}>
                        <Trash2 />
                    </Button>
                </div>
            </div>

            {open && (
                <div className="grid gap-4 border-t p-3.5 md:grid-cols-[minmax(0,1fr)_220px]">
                    <div className="grid content-start gap-3">
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr]">
                            <Field label="Output" className="col-span-2 sm:col-span-1">
                                <span className="flex items-center gap-2 font-semibold">
                                    {product && <ItemIcon game={game} itemId={product.item_id} className="size-7" />}
                                    {productItem?.name}
                                </span>
                            </Field>
                            <Field label="Local usage / min">
                                <span className={cn('font-mono', result.used === 0 && 'text-muted-foreground')}>{fmt(result.used)}</span>
                            </Field>
                            <Field label="Left over / min">
                                <span className={cn('font-mono font-semibold', result.left > 0 ? 'text-ink' : 'text-muted-foreground')}>
                                    {fmt(result.left)}
                                </span>
                            </Field>
                            {result.byproduct && (
                                <>
                                    <Field label="By-product" className="col-span-2 sm:col-span-1">
                                        <span className="flex items-center gap-2 font-semibold">
                                            <ItemIcon game={game} itemId={result.byproduct.itemId} className="size-7" />
                                            {byproductItem?.name}
                                            <span className="text-muted-foreground font-mono text-sm font-normal">
                                                {fmt(result.byproduct.rate)}/min
                                            </span>
                                        </span>
                                    </Field>
                                    <Field label="Local usage / min">
                                        <span className={cn('font-mono', result.byproduct.used === 0 && 'text-muted-foreground')}>
                                            {fmt(result.byproduct.used)}
                                        </span>
                                    </Field>
                                    <Field label="Left over / min">
                                        <span
                                            className={cn(
                                                'font-mono font-semibold',
                                                result.byproduct.left > 0 ? 'text-ink' : 'text-muted-foreground',
                                            )}
                                        >
                                            {fmt(result.byproduct.left)}
                                        </span>
                                    </Field>
                                </>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-3 border-t pt-3 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr]">
                            <Field label="Needs / min" className="col-span-2 sm:col-span-1">
                                <span className="grid gap-1">
                                    {result.needs.length === 0 && <span className="text-muted-foreground text-sm">Nothing</span>}
                                    {result.needs.map((need) => (
                                        <span key={need.itemId} className="inline-flex items-center gap-1.5 text-sm">
                                            <ItemIcon game={game} itemId={need.itemId} className="size-5" />
                                            <span className="font-mono">{fmt(need.rate)}</span> {game.item.get(need.itemId)?.name}
                                        </span>
                                    ))}
                                </span>
                            </Field>
                            <Field label="Power">
                                <Num value={fmt(result.power)} unit="MW" />
                            </Field>
                            <Field label={fluid ? 'Output pipe' : 'Output belt'}>
                                <span className="flex items-center gap-2">
                                    <img loading="lazy" src={iconUrl(belt.className)} alt="" className="size-7" />
                                    <span className="text-sm leading-tight">
                                        <b className="font-semibold">
                                            {belt.count > 1 ? `${belt.count} × ` : ''}
                                            {belt.name}
                                        </b>
                                        <span className="text-muted-foreground block">for {fmt(Number(step.rate))}/min</span>
                                    </span>
                                </span>
                            </Field>
                        </div>
                    </div>

                    <div className="bg-muted flex flex-col justify-between gap-2.5 rounded-sm border p-3">
                        <Label>Machines</Label>
                        <div className="flex items-center gap-2.5">
                            {building && <img loading="lazy" src={buildingIconUrl(building.class_name)} alt="" className="size-11 shrink-0" />}
                            <span className="min-w-0 leading-tight">
                                <span className="block">
                                    <b className="font-mono text-xl font-medium">{count}</b> <span className="text-sm">× {building?.name}</span>
                                </span>
                                <small className="text-muted-foreground block text-[0.8rem]">{hint}</small>
                            </span>
                        </div>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                            <NumberField
                                value={Number(step.clock_speed)}
                                onChange={(clock_speed) => onChange({ clock_speed })}
                                min={1}
                                max={250}
                                suffix="% clock"
                                label="Clock speed"
                            />
                            <label className="flex items-center gap-1.5 text-sm">
                                <Switch
                                    checked={step.use_somersloop}
                                    onCheckedChange={(use_somersloop) => onChange({ use_somersloop })}
                                    className="data-[state=checked]:bg-secondary"
                                />
                                Sloop
                            </label>
                        </div>
                    </div>
                </div>
            )}
        </Panel>
    );
}

export default function Show({ factory, line, otherLines }: Props) {
    const { game, error } = useGameData();
    const [name, setName] = useState(line.name);
    const [isActive, setIsActive] = useState(line.is_active);
    const [goals, setGoals] = useState(() => keyed<GoalRow>(line.goals.map((goal) => ({ ...goal, rate: Number(goal.rate) }))));
    const [steps, setSteps] = useState(() =>
        keyed<StepRow>(line.steps.map((step) => ({ ...step, rate: Number(step.rate), clock_speed: Number(step.clock_speed) }))),
    );
    const [extraPower, setExtraPower] = useState(() =>
        keyed<ExtraPowerRow>(line.extra_power.map((row) => ({ ...row, clock_speed: Number(row.clock_speed) }))),
    );
    const [imports, setImports] = useState<ImportRow[]>(() => line.imports.map(toImport));
    const [tracking, setTracking] = useState(false);
    const [confirmFill, setConfirmFill] = useState(false);
    const [compact, setCompact] = useState(() => {
        try {
            return localStorage.getItem('line-view') === 'table';
        } catch {
            return false;
        }
    });
    const chooseView = (table: boolean) => {
        setCompact(table);
        try {
            localStorage.setItem('line-view', table ? 'table' : 'cards');
        } catch {
            /* the choice just is not remembered */
        }
    };
    const [allOpen, setAllOpen] = useState({ open: line.steps.length <= 5, version: 0 });
    const [goalsOpen, setGoalsOpen] = useState(line.goals.length <= 3);
    const [state, setState] = useState<SaveState>('saved');

    const payload = useMemo(
        () => ({ name, is_active: isActive, goals: goals.map(stripUid), steps: steps.map(stripUid), extra_power: extraPower.map(stripUid), imports }),
        [name, isActive, goals, steps, extraPower, imports],
    );
    const contentKey = useMemo(
        () =>
            JSON.stringify({
                ...payload,
                goals: payload.goals.map(withoutId),
                steps: payload.steps.map(withoutId),
                extra_power: payload.extra_power.map(withoutId),
            }),
        [payload],
    );
    const savedKey = useRef(contentKey);
    const latest = useRef(payload);
    latest.current = payload;

    useEffect(() => {
        setGoals((rows) => rows.map((row, i) => (row.id ? row : { ...row, id: line.goals[i]?.id })));
        setSteps((rows) => rows.map((row, i) => (row.id ? row : { ...row, id: line.steps[i]?.id })));
    }, [line.goals, line.steps]);

    const history = useHistory(
        useMemo(() => ({ name, isActive, goals, steps, extraPower, imports }), [name, isActive, goals, steps, extraPower, imports]),
        contentKey,
        (snapshot) => {
            setName(snapshot.name);
            setIsActive(snapshot.isActive);
            setGoals(snapshot.goals);
            setSteps(snapshot.steps);
            setExtraPower(snapshot.extraPower);
            setImports(snapshot.imports);
        },
    );

    const currentKey = useRef(contentKey);
    currentKey.current = contentKey;

    const save = useCallback(() => {
        if (contentKey === savedKey.current) return;
        setState('saving');
        router.put(`/factories/${factory.id}/lines/${line.id}`, latest.current, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                savedKey.current = contentKey;
                setState(currentKey.current === contentKey ? 'saved' : 'dirty');
            },
            onError: () => setState('error'),
        });
    }, [contentKey, factory.id, line.id]);

    useEffect(() => {
        if (contentKey !== savedKey.current) setState((current) => (current === 'saving' ? current : 'dirty'));
    }, [contentKey]);

    useEffect(() => {
        if (state !== 'dirty') return;
        const timer = setTimeout(save, 2500);

        return () => clearTimeout(timer);
    }, [state, contentKey, save]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                event.preventDefault();
                save();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [save]);

    useEffect(() => {
        if (state === 'saved') return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);

        return () => window.removeEventListener('beforeunload', warn);
    }, [state]);

    const calcLine = useMemo(() => toCalcLine({ id: line.id, steps, extra_power: extraPower }), [line.id, steps, extraPower]);
    const result = useMemo(() => (game ? calculateLine(calcLine, game.data as GameData) : null), [game, calcLine]);

    const available = useMemo(() => {
        const map = new Map<string, number>();
        if (!game) return map;
        otherLines.forEach((other) =>
            calculateLine(toCalcLine(other), game.data).exports.forEach((item) => {
                const takenByOthers = otherLines
                    .flatMap((importer) => importer.imports)
                    .filter((row) => row.exporting_line_id === other.id && row.item_id === item.itemId)
                    .reduce((sum, row) => sum + Number(row.rate), 0);
                map.set(`${other.id}:${item.itemId}`, Math.max(item.rate - takenByOthers, 0));
            }),
        );

        return map;
    }, [game, otherLines]);

    const updateStep = (uidValue: string, patch: Partial<StepRow>) =>
        setSteps((rows) => rows.map((row) => (row.uid === uidValue ? { ...row, ...patch } : row)));

    const addStep = (recipeId: number) => setSteps((rows) => [...rows, ...keyed([newStep(recipeId)])]);

    const addProducer = (recipeId: number, itemId: number, rate: number) => {
        const recipe = game?.recipe.get(recipeId);
        if (recipe) setSteps((rows) => [...rows, ...keyed([stepForItem(recipe, itemId, rate)])]);
    };

    const balance = () => game && setSteps(keyed(balanceChain(game.data, steps, goals, new Set(imports.map((row) => row.item_id)))));

    const fillFullChain = () => {
        if (!game) return;
        setSteps(keyed(fillChain(game.data, [], goals, new Set(imports.map((row) => row.item_id)))));
        setConfirmFill(false);
    };

    const goalItems = new Set(goals.map((goal) => goal.item_id));
    const buildings = result ? result.steps.reduce((sum, step) => sum + step.build.full + (step.build.partialClock !== null ? 1 : 0), 0) : 0;
    const builtCount = steps.filter((step) => step.is_built).length;

    return (
        <AppLayout>
            <Head title={`${name} · ${factory.name}`} />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <Crumbs items={[['Factories', '/factories'], [factory.name, `/factories/${factory.id}`], [name]]} />
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            aria-label="Line name"
                            className="font-display hover:bg-muted focus:bg-muted field-sizing-content min-w-8 rounded-sm bg-transparent text-3xl font-semibold outline-none"
                        />
                        <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
                            {state === 'saved' && (
                                <>
                                    <Check className="text-good size-3.5" strokeWidth={3} />
                                    All changes saved
                                </>
                            )}
                            {state === 'dirty' && 'Unsaved changes'}
                            {state === 'saving' && (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    Saving
                                </>
                            )}
                            {state === 'error' && <span className="text-destructive">Could not save, check the values</span>}
                        </span>
                    </div>
                    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Undo"
                            title="Undo (Ctrl+Z)"
                            onClick={history.undo}
                            disabled={!history.canUndo}
                        >
                            <Undo2 />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Redo"
                            title="Redo (Ctrl+Shift+Z)"
                            onClick={history.redo}
                            disabled={!history.canRedo}
                        >
                            <Redo2 />
                        </Button>
                        <Button onClick={save} disabled={state === 'saved' || state === 'saving'} className="flex-1 sm:flex-none">
                            Save
                        </Button>
                        <Button
                            variant={tracking ? 'secondary' : 'outline'}
                            aria-pressed={tracking}
                            onClick={() => setTracking(!tracking)}
                            className="flex-1 sm:flex-none"
                        >
                            <Check />
                            <span>
                                Track<span className="hidden sm:inline"> building</span>
                            </span>
                            <span className="text-muted-foreground font-mono">
                                {builtCount}/{steps.length}
                            </span>
                        </Button>
                        {game && result && (
                            <>
                                <LineDiagram game={game} steps={steps} result={result}>
                                    <Button variant="outline" className="flex-1 sm:flex-none">
                                        <Network />
                                        <span className="hidden sm:inline">Diagram</span>
                                    </Button>
                                </LineDiagram>
                                <LinePowerDialog
                                    game={game}
                                    stepRows={steps.map((step, i) => {
                                        const recipe = game.recipe.get(step.recipe_id);

                                        return {
                                            key: step.uid,
                                            name: recipe?.name ?? '',
                                            building: (recipe && game.building.get(recipe.building_id)?.name) ?? '',
                                            buildingClass: (recipe && game.building.get(recipe.building_id)?.class_name) ?? '',
                                            count: result.steps[i].build.full + (result.steps[i].build.partialClock !== null ? 1 : 0),
                                            power: result.steps[i].power,
                                        };
                                    })}
                                    rows={extraPower}
                                    onChange={setExtraPower}
                                >
                                    <Button variant="outline" aria-label="Power" className="flex-1 sm:flex-none">
                                        <Zap />
                                        <span className="font-mono">{fmt(result.power)} MW</span>
                                    </Button>
                                </LinePowerDialog>
                            </>
                        )}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="icon" aria-label="More actions">
                                    <MoreHorizontal />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => setIsActive(!isActive)}>
                                    <Zap /> {isActive ? 'Mark as inactive' : 'Mark as active'}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    className="text-destructive"
                                    onSelect={() =>
                                        confirm('Delete this production line?') && router.delete(`/factories/${factory.id}/lines/${line.id}`)
                                    }
                                >
                                    <Trash2 /> Delete production line
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {game && result && (
                    <>
                        <Panel className="mb-4">
                            <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5', goalsOpen && 'border-b')}>
                                <button
                                    type="button"
                                    onClick={() => setGoalsOpen(!goalsOpen)}
                                    aria-expanded={goalsOpen}
                                    className="flex items-center gap-2"
                                >
                                    <ChevronDown className={cn('text-muted-foreground size-4 transition-transform', goalsOpen && 'rotate-180')} />
                                    <span className="font-display text-lg font-semibold tracking-[0.06em] uppercase">
                                        {goals.length === 1 ? 'Goal' : 'Goals'}
                                    </span>
                                    <span className="text-muted-foreground text-sm">({goals.length})</span>
                                </button>
                                {!goalsOpen && (
                                    <span className="order-last flex min-w-0 basis-full flex-wrap items-center gap-x-4 gap-y-1 sm:order-none sm:flex-1 sm:basis-0">
                                        {goals.map((goal) => (
                                            <span key={goal.uid} className="inline-flex items-center gap-1.5 text-sm">
                                                <ItemIcon game={game} itemId={goal.item_id} className="size-6" />
                                                <Num value={fmt(goal.rate)} unit="/min" />
                                            </span>
                                        ))}
                                    </span>
                                )}
                                <div className="ml-auto flex items-center gap-2">
                                    {steps.length > 0 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={balance}
                                            disabled={goals.length === 0}
                                            title="Keep the chosen recipes and recalculate the amounts"
                                        >
                                            <Scale />
                                            <span>Balance</span>
                                        </Button>
                                    )}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => (steps.length > 0 ? setConfirmFill(true) : fillFullChain())}
                                        disabled={goals.length === 0}
                                    >
                                        <Wand2 />
                                        <span>
                                            Fill<span className="hidden sm:inline"> in the</span> full chain
                                        </span>
                                    </Button>
                                    <ItemSelect
                                        game={game}
                                        onSelect={(item_id) => setGoals((rows) => [...rows, ...keyed<GoalRow>([{ item_id, rate: 0 }])])}
                                    >
                                        <Button variant="ghost" size="sm" aria-label="Add goal">
                                            <Plus />
                                            <span className="hidden sm:inline">Add goal</span>
                                        </Button>
                                    </ItemSelect>
                                </div>
                            </div>
                            {goalsOpen && (
                                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-2.5 p-3.5">
                                    {goals.length === 0 && <p className="text-muted-foreground">Add what this line should produce.</p>}
                                    {goals.map((goal) => (
                                        <div key={goal.uid} className="bg-muted flex items-center gap-2.5 rounded-sm border py-2 pr-1.5 pl-2.5">
                                            <ItemIcon game={game} itemId={goal.item_id} className="size-8 shrink-0" />
                                            <span className="min-w-0 flex-1 truncate font-semibold">{game.item.get(goal.item_id)?.name}</span>
                                            <div className="w-[112px] shrink-0">
                                                <NumberField
                                                    value={goal.rate}
                                                    onChange={(rate) =>
                                                        setGoals((rows) => rows.map((row) => (row.uid === goal.uid ? { ...row, rate } : row)))
                                                    }
                                                    suffix="/min"
                                                    label="Goal per minute"
                                                />
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label="Remove goal"
                                                className="text-muted-foreground shrink-0"
                                                onClick={() => setGoals((rows) => rows.filter((row) => row.uid !== goal.uid))}
                                            >
                                                <X />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Panel>

                        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
                            <div className="order-last grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:order-none">
                                <Panel>
                                    <PanelHeader title="Inputs" action={<span className="text-muted-foreground text-sm">calculated</span>} />
                                    <ul>
                                        {result.imports.length === 0 && <li className="text-muted-foreground px-3.5 py-2.5">Nothing to import.</li>}
                                        {result.imports.map((need) => {
                                            const sources = otherLines.filter((other) => (available.get(`${other.id}:${need.itemId}`) ?? 0) > 0);
                                            const producers = producersOf(game.data, need.itemId);
                                            const rows = imports.filter((row) => row.item_id === need.itemId);
                                            const shortfall = need.rate - rows.reduce((sum, row) => sum + Number(row.rate), 0);
                                            const over = rows.some(
                                                (row) => Number(row.rate) > (available.get(`${row.exporting_line_id}:${row.item_id}`) ?? 0) + 1e-6,
                                            );

                                            return (
                                                <li key={need.itemId} className="grid gap-1.5 border-b px-3.5 py-2.5 last:border-b-0">
                                                    <span className="flex items-center gap-2.5">
                                                        <ItemIcon game={game} itemId={need.itemId} className="size-7" />
                                                        <span className="flex-1 font-semibold">{game.item.get(need.itemId)?.name}</span>
                                                        <Num value={fmt(need.rate)} unit="/min" />
                                                        {sources.length > 0 && (
                                                            <ImportDialog
                                                                itemId={need.itemId}
                                                                itemName={game.item.get(need.itemId)?.name ?? ''}
                                                                need={need.rate}
                                                                sources={sources.map((other) => ({
                                                                    id: other.id,
                                                                    name: other.name,
                                                                    free: available.get(`${other.id}:${need.itemId}`) ?? 0,
                                                                }))}
                                                                rows={rows}
                                                                onChange={(next) =>
                                                                    setImports((all) => [
                                                                        ...all.filter((row) => row.item_id !== need.itemId),
                                                                        ...next,
                                                                    ])
                                                                }
                                                            >
                                                                <Button variant="outline" size="icon-sm" aria-label="Take from other lines">
                                                                    <Link2 />
                                                                </Button>
                                                            </ImportDialog>
                                                        )}
                                                        {producers.length > 0 && (
                                                            <RecipeSelect
                                                                game={game}
                                                                recipes={producers}
                                                                heading={`Makes ${game.item.get(need.itemId)?.name}`}
                                                                onSelect={(recipeId) => addProducer(recipeId, need.itemId, need.rate)}
                                                            >
                                                                <Button variant="outline" size="icon-sm" aria-label="Produce in this line">
                                                                    <Plus />
                                                                </Button>
                                                            </RecipeSelect>
                                                        )}
                                                    </span>
                                                    {(rows.length > 0 || shortfall > 0) && (
                                                        <span className="flex flex-wrap gap-1.5 text-xs">
                                                            {rows.map((row) => (
                                                                <Badge key={row.exporting_line_id} variant="secondary">
                                                                    <ArrowDownToLine />
                                                                    {otherLines.find((other) => other.id === row.exporting_line_id)?.name}:{' '}
                                                                    {fmt(Number(row.rate))}
                                                                    /min
                                                                </Badge>
                                                            ))}
                                                            {shortfall > 0 && <span className="text-warn">Still external: {fmt(shortfall)}/min</span>}
                                                            {over && <span className="text-destructive">Over source capacity</span>}
                                                        </span>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </Panel>
                                <Panel>
                                    <PanelHeader title="Left over" />
                                    <ul>
                                        {result.exports.length === 0 && (
                                            <li className="text-muted-foreground px-3.5 py-2.5">Everything is used locally.</li>
                                        )}
                                        {result.exports.map((item) => {
                                            const takers = otherLines.flatMap((other) =>
                                                other.imports
                                                    .filter((row) => row.exporting_line_id === line.id && row.item_id === item.itemId)
                                                    .map((row) => ({ id: other.id, name: other.name, rate: Number(row.rate) })),
                                            );

                                            return (
                                                <li key={item.itemId} className="grid gap-1.5 border-b px-3.5 py-2 last:border-b-0">
                                                    <span className="flex items-center gap-2.5">
                                                        <ItemIcon game={game} itemId={item.itemId} className="size-7" />
                                                        <span className="flex-1">{game.item.get(item.itemId)?.name}</span>
                                                        <Num value={fmt(item.rate)} unit="/min" />
                                                        {!goalItems.has(item.itemId) && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-7"
                                                                aria-label="Add to goals"
                                                                title="Add to goals"
                                                                onClick={() =>
                                                                    setGoals((rows) => [
                                                                        ...rows,
                                                                        ...keyed<GoalRow>([{ item_id: item.itemId, rate: round(item.rate) }]),
                                                                    ])
                                                                }
                                                            >
                                                                <Plus />
                                                            </Button>
                                                        )}
                                                    </span>
                                                    {takers.length > 0 && (
                                                        <span className="flex flex-wrap gap-1.5 text-xs">
                                                            {takers.map((taker) => (
                                                                <Badge key={taker.id} variant="secondary">
                                                                    <ArrowUpFromLine />
                                                                    {taker.name}: {fmt(taker.rate)}/min
                                                                </Badge>
                                                            ))}
                                                        </span>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </Panel>
                            </div>

                            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="font-display text-lg font-semibold tracking-[0.06em] uppercase">
                                        Production steps{' '}
                                        <span className="text-muted-foreground font-sans text-sm font-normal tracking-normal normal-case">
                                            ({steps.length})
                                        </span>
                                    </h2>
                                    <div className="flex items-center gap-1">
                                        {!compact && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setAllOpen((all) => ({ open: !all.open, version: all.version + 1 }))}
                                            >
                                                <ChevronsUpDown />
                                                {allOpen.open ? 'Collapse all' : 'Expand all'}
                                            </Button>
                                        )}
                                        <Button
                                            variant={compact ? 'ghost' : 'secondary'}
                                            size="icon-sm"
                                            aria-label="Show as cards"
                                            aria-pressed={!compact}
                                            onClick={() => chooseView(false)}
                                        >
                                            <LayoutGrid />
                                        </Button>
                                        <Button
                                            variant={compact ? 'secondary' : 'ghost'}
                                            size="icon-sm"
                                            aria-label="Show as table"
                                            aria-pressed={compact}
                                            onClick={() => chooseView(true)}
                                        >
                                            <List />
                                        </Button>
                                    </div>
                                </div>
                                {compact && <StepsTable game={game} steps={steps} results={result.steps} />}
                                {!compact &&
                                    steps.map((step, index) => (
                                        <StepCard
                                            key={`${step.uid}:${allOpen.version}`}
                                            game={game}
                                            step={step}
                                            result={result.steps[index]}
                                            tracking={tracking}
                                            defaultOpen={allOpen.open}
                                            isGoal={
                                                result.steps[index].left > 0 &&
                                                goalItems.has(game.recipe.get(step.recipe_id)?.products[0]?.item_id ?? -1)
                                            }
                                            onChange={(patch) => updateStep(step.uid, patch)}
                                            onRemove={() => setSteps((rows) => rows.filter((row) => row.uid !== step.uid))}
                                        />
                                    ))}
                                <RecipeSelect game={game} onSelect={addStep}>
                                    <Button
                                        variant="outline"
                                        className="text-muted-foreground hover:border-primary hover:text-ink h-11 w-full border-dashed"
                                    >
                                        <Plus />
                                        Add step
                                    </Button>
                                </RecipeSelect>
                                <Panel className="bg-muted flex-row flex-wrap gap-x-7 gap-y-2 px-3.5 py-3">
                                    {(
                                        [
                                            ['Buildings', fmt(buildings)],
                                            ['Power', `${fmt(result.power)} MW`],
                                            ['Inputs', String(result.imports.length)],
                                            ['Left over', String(result.exports.length)],
                                        ] as const
                                    ).map(([key, value]) => (
                                        <div key={key} className="grid gap-0.5">
                                            <Label>{key}</Label>
                                            <b className="font-mono font-medium">{value}</b>
                                        </div>
                                    ))}
                                </Panel>
                            </div>
                        </div>
                    </>
                )}
                <Dialog open={confirmFill} onOpenChange={setConfirmFill}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Replace all production steps?</DialogTitle>
                            <DialogDescription>
                                This line already has {steps.length} {steps.length === 1 ? 'step' : 'steps'}. Filling the full chain starts over and
                                replaces them, including their clock speeds, Somersloops and built and tested marks.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setConfirmFill(false)}>
                                Cancel
                            </Button>
                            <Button onClick={fillFullChain}>Replace steps</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </section>
        </AppLayout>
    );
}
