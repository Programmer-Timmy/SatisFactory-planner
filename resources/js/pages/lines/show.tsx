import { calculateFactory, calculateLine, extractorOutputs, extractorsFor, hasPurity, machinePower, type GameData, type LineResult } from '@/calc';
import { ExtractorDialog } from '@/components/game/extractor-dialog';
import { ImportDialog } from '@/components/game/import-dialog';
import { ItemSelect } from '@/components/game/item-select';
import { LineDiagram } from '@/components/game/line-diagram';
import { LineFileDialog } from '@/components/game/line-file-dialog';
import { LinePowerDialog } from '@/components/game/line-power-dialog';
import { Field, NumberField } from '@/components/game/number-field';
import { RecipeSelect } from '@/components/game/recipe-select';
import { ShortcutsDialog } from '@/components/game/shortcuts-dialog';
import { StepsTable } from '@/components/game/steps-table';
import { TrackBoxes } from '@/components/game/track-boxes';
import { Hint } from '@/components/hint';
import { Crumbs, Label, Num, Panel, PanelHeader } from '@/components/panel';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { useGameData, type GameLookup } from '@/hooks/use-game-data';
import { useHistory } from '@/hooks/use-history';
import { useShortcuts } from '@/hooks/use-shortcuts';
import AppLayout from '@/layouts/app-layout';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import { inputStatus } from '@/lib/inputs';
import { exportLine } from '@/lib/line-file';
import { balanceChain, fillChain, newStep, producersOf, round, stepForItem, toCalcLine, toExtractors, toLineImports } from '@/lib/lines';
import { isFluid, transport } from '@/lib/transport';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import type { ExtraPowerRow, ExtractorRow, GoalRow, ImportRow, LineData, StepRow } from '@/types/models';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Check,
    ChevronDown,
    ChevronsUpDown,
    Download,
    LayoutGrid,
    Link2,
    List,
    Loader2,
    MoreHorizontal,
    Network,
    Pickaxe,
    Plus,
    Redo2,
    Scale,
    Trash2,
    TriangleAlert,
    Undo2,
    Upload,
    Wand2,
    X,
    Zap,
} from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface Props {
    factory: { id: number; name: string };
    role: string;
    line: LineData;
    otherLines: LineData[];
    demo?: boolean;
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

    return item ? (
        <Hint label={item.name}>
            <img loading="lazy" src={iconUrl(item.class_name)} alt={item.name} className={className} />
        </Hint>
    ) : null;
}

function StepCard({
    game,
    step,
    result,
    tracking,
    isGoal,
    canEdit,
    defaultOpen,
    onChange,
    onRemove,
}: {
    game: GameLookup;
    step: StepRow;
    result: LineResult['steps'][number];
    tracking: boolean;
    isGoal: boolean;
    canEdit: boolean;
    defaultOpen: boolean;
    onChange: (patch: Partial<StepRow>) => void;
    onRemove: () => void;
}) {
    const recipe = game.recipe.get(step.recipe_id);
    const building = recipe ? game.building.get(recipe.building_id) : undefined;
    const slots = building?.somersloop_slots ?? 0;
    const product = recipe?.products[0];
    const productItem = product ? game.item.get(product.item_id) : undefined;
    const fluid = product ? isFluid(game, product.item_id) : false;
    const belt = transport(Number(step.rate), fluid);
    const count = result.build.full + (result.build.partialClock !== null ? 1 : 0);
    const clock = fmt(result.build.clock);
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
                    aria-label={`Details of ${recipe?.name ?? 'step'}`}
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                >
                    <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
                </Button>
                <fieldset disabled={!canEdit} className="min-w-[220px] flex-1">
                    <RecipeSelect game={game} recipeId={step.recipe_id} onSelect={(recipe_id) => onChange({ recipe_id })} />
                </fieldset>
                <fieldset disabled={!canEdit} className="ml-auto flex flex-wrap items-center justify-end gap-2">
                    {!open && result.byproduct && (
                        <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-sm">
                            +
                            <ItemIcon game={game} itemId={result.byproduct.itemId} className="size-5" />
                            <span className="font-mono">{fmt(result.byproduct.rate)}</span>/min
                        </span>
                    )}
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
                    {tracking && <TrackBoxes step={step} onChange={onChange} />}
                    <div className="w-28 shrink-0">
                        <NumberField
                            value={Number(step.rate)}
                            onChange={(rate) => onChange({ rate })}
                            suffix="/min"
                            label={`Quantity per minute of ${recipe?.name ?? 'step'}`}
                        />
                    </div>
                    {canEdit && (
                        <Button variant="ghost" size="icon" aria-label={`Remove ${recipe?.name ?? 'step'}`} onClick={onRemove}>
                            <Trash2 />
                        </Button>
                    )}
                </fieldset>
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
                            <Field label="Local usage / min" hint="What other steps in this line consume.">
                                <span className={cn('font-mono', result.used === 0 && 'text-muted-foreground')}>{fmt(result.used)}</span>
                            </Field>
                            <Field label="Left over / min" hint="Output minus local usage. Other lines can take this.">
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
                                    <Field label="Local usage / min" hint="What other steps in this line consume.">
                                        <span className={cn('font-mono', result.byproduct.used === 0 && 'text-muted-foreground')}>
                                            {fmt(result.byproduct.used)}
                                        </span>
                                    </Field>
                                    <Field label="Left over / min" hint="Output minus local usage. Other lines can take this.">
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

                    <fieldset disabled={!canEdit} className="bg-muted flex flex-col justify-between gap-2.5 rounded-sm border p-3">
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
                        <div className={cn('grid gap-2', slots > 0 && 'grid-cols-2')}>
                            <div className="min-w-0">
                                <NumberField
                                    value={Number(step.clock_speed)}
                                    onChange={(clock_speed) => onChange({ clock_speed })}
                                    min={1}
                                    max={250}
                                    suffix="%"
                                    label={`Clock speed of ${recipe?.name ?? 'step'}`}
                                />
                            </div>
                            {slots > 0 && (
                                <div className="min-w-0">
                                    <NumberField
                                        value={Math.min(step.somersloops, slots)}
                                        onChange={(somersloops) => onChange({ somersloops: Math.floor(somersloops) })}
                                        min={0}
                                        max={slots}
                                        suffix={`/${slots} sloops`}
                                        label={`Somersloops of ${recipe?.name ?? 'step'}`}
                                    />
                                </div>
                            )}
                        </div>
                    </fieldset>
                </div>
            )}
        </Panel>
    );
}

export default function Show({ factory, role, line, otherLines, demo = false }: Props) {
    const canEdit = role !== 'factory_worker';
    const { user } = usePage<SharedData>().props.auth;
    const { game, error } = useGameData();
    const [name, setName] = useState(line.name);
    const [isActive, setIsActive] = useState(line.is_active);
    const [goals, setGoals] = useState(() => keyed<GoalRow>(line.goals.map((goal) => ({ ...goal, rate: Number(goal.rate) }))));
    const [steps, setSteps] = useState(() =>
        keyed<StepRow>(line.steps.map((step) => ({ ...step, rate: Number(step.rate), clock_speed: Number(step.clock_speed) }))),
    );
    const [addedSteps, setAddedSteps] = useState<string[]>([]);
    const [extraPower, setExtraPower] = useState(() =>
        keyed<ExtraPowerRow>(line.extra_power.map((row) => ({ ...row, clock_speed: Number(row.clock_speed) }))),
    );
    const [extractors, setExtractors] = useState(() =>
        keyed<ExtractorRow>(line.extractors.map((row) => ({ ...row, clock_speed: Number(row.clock_speed) }))),
    );
    const [imports, setImports] = useState<ImportRow[]>(() => line.imports.map(toImport));
    const [tracking, setTracking] = useState(false);
    const [confirmFill, setConfirmFill] = useState(false);
    const [onlyOpen, setOnlyOpen] = useState(false);
    const [expanded, setExpanded] = useState<number[]>([]);
    const [importOpen, setImportOpen] = useState(false);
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
    const [saveError, setSaveError] = useState<string>();

    const payload = useMemo(
        () => ({
            name,
            is_active: isActive,
            goals: goals.map(stripUid),
            steps: steps.map(stripUid),
            extra_power: extraPower.map(stripUid),
            extractors: extractors.map(stripUid),
            imports,
        }),
        [name, isActive, goals, steps, extraPower, extractors, imports],
    );
    const contentKey = useMemo(
        () =>
            JSON.stringify({
                ...payload,
                goals: payload.goals.map(withoutId),
                steps: payload.steps.map(withoutId),
                extra_power: payload.extra_power.map(withoutId),
                extractors: payload.extractors.map(withoutId),
            }),
        [payload],
    );
    const savedKey = useRef(contentKey);
    const latest = useRef(payload);
    latest.current = payload;

    useEffect(() => {
        const withIds = <T extends { id?: number }>(rows: T[], saved: { id?: number }[]) => {
            const free = saved.map((row) => row.id).filter((id) => !rows.some((row) => row.id === id));

            return rows.map((row) => (row.id ? row : { ...row, id: free.shift() }));
        };
        setGoals((rows) => withIds(rows, line.goals));
        setSteps((rows) => withIds(rows, line.steps));
    }, [line.goals, line.steps]);

    const history = useHistory(
        useMemo(
            () => ({ name, isActive, goals, steps, extraPower, extractors, imports }),
            [name, isActive, goals, steps, extraPower, extractors, imports],
        ),
        contentKey,
        (snapshot) => {
            setName(snapshot.name);
            setIsActive(snapshot.isActive);
            setGoals(snapshot.goals);
            setSteps(snapshot.steps);
            setExtraPower(snapshot.extraPower);
            setExtractors(snapshot.extractors);
            setImports(snapshot.imports);
        },
    );

    const currentKey = useRef(contentKey);
    currentKey.current = contentKey;
    const inFlight = useRef(false);
    const version = useRef(line.updated_at);
    const conflict = useRef(false);

    const save = useCallback(
        (after?: () => void) => {
            if (demo || contentKey === savedKey.current) return after?.();
            if (inFlight.current) return;
            if (conflict.current) return setState('error');
            inFlight.current = true;
            setState('saving');
            setSaveError(undefined);
            router.put(
                `/factories/${factory.id}/lines/${line.id}`,
                { ...latest.current, updated_at: version.current },
                {
                    preserveScroll: true,
                    preserveState: true,
                    onSuccess: (page) => {
                        version.current = (page.props as unknown as { line: { updated_at: string } }).line.updated_at;
                        savedKey.current = contentKey;
                        setState(currentKey.current === contentKey ? 'saved' : 'dirty');
                        after?.();
                    },
                    onError: (errors) => {
                        conflict.current = 'updated_at' in errors;
                        setSaveError(Object.values(errors)[0]);
                        setState('error');
                    },
                    onFinish: () => {
                        inFlight.current = false;
                        setState((current) => (current === 'saving' ? 'error' : current));
                    },
                },
            );
        },
        [contentKey, demo, factory.id, line.id],
    );

    useEffect(() => {
        if (contentKey !== savedKey.current) setState((current) => (current === 'saving' ? current : 'dirty'));
        else setState((current) => (current === 'dirty' || (current === 'error' && !conflict.current) ? 'saved' : current));
    }, [contentKey]);

    useEffect(() => {
        if (state !== 'dirty') return;
        const timer = setTimeout(() => save(), 2500);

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
        if (demo || state === 'saved') return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);

        return () => window.removeEventListener('beforeunload', warn);
    }, [demo, state]);

    useEffect(
        () =>
            router.on('before', (event) => {
                const { method, prefetch } = event.detail.visit;
                const leaving = !demo && method === 'get' && !prefetch && currentKey.current !== savedKey.current;
                if (leaving && !confirm('You have unsaved changes. Leave without saving?')) event.preventDefault();
            }),
        [demo],
    );

    useShortcuts({ f: () => save(() => router.visit(demo ? '/' : `/factories/${factory.id}`)) });

    const download = () => {
        if (!game) return;
        const url = URL.createObjectURL(
            new Blob([exportLine(game.data, name, { goals, steps, extraPower, extractors })], { type: 'application/json' }),
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = `${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'production-line'}.json`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const calcLine = useMemo(
        () => toCalcLine({ id: line.id, steps, extra_power: extraPower, extractors, imports }),
        [line.id, steps, extraPower, extractors, imports],
    );
    const result = useMemo(() => (game ? calculateLine(calcLine, game.data as GameData) : null), [game, calcLine]);

    const available = useMemo(() => {
        const map = new Map<string, number>();
        if (!game) return map;
        const results = calculateFactory(otherLines.map(toCalcLine), toLineImports(otherLines), game.data);
        otherLines
            .filter((other) => other.is_active)
            .forEach((other) => results.get(other.id)!.exports.forEach((item) => map.set(`${other.id}:${item.itemId}`, item.rate)));
        results.forEach((result) =>
            result.allocated.forEach((row) => {
                const key = `${row.exportingLineId}:${row.itemId}`;
                map.set(key, Math.max((map.get(key) ?? 0) - row.rate, 0));
            }),
        );

        return map;
    }, [game, otherLines]);

    const inputOf = (itemId: number, rate: number) =>
        inputStatus(
            rate,
            imports.filter((row) => row.item_id === itemId),
            result?.extracted.find((row) => row.itemId === itemId)?.rate ?? 0,
            (row) => available.get(`${row.exporting_line_id}:${row.item_id}`) ?? 0,
        );

    const updateStep = (uidValue: string, patch: Partial<StepRow>) =>
        setSteps((rows) => rows.map((row) => (row.uid === uidValue ? { ...row, ...patch } : row)));

    const append = (row: StepRow) => {
        const [added] = keyed([row]);
        setAddedSteps((uids) => [...uids, added.uid]);
        setSteps((rows) => [...rows, added]);
    };

    const addStep = (recipeId: number) => append(newStep(recipeId));

    const addProducer = (recipeId: number, itemId: number, rate: number) => {
        const recipe = game?.recipe.get(recipeId);
        if (recipe) append(stepForItem(recipe, itemId, rate));
    };

    const supplied = () => {
        const map = new Map<number, number>();
        const add = (itemId: number, rate: number) => map.set(itemId, (map.get(itemId) ?? 0) + rate);
        imports.forEach((row) => add(row.item_id, Math.min(Number(row.rate), available.get(`${row.exporting_line_id}:${row.item_id}`) ?? 0)));
        if (game) extractorOutputs(toExtractors(extractors), game.building).forEach(({ rate }, index) => add(extractors[index].item_id, rate));

        return map;
    };

    const balance = () => game && setSteps(keyed(balanceChain(game.data, steps, goals, supplied(), extractors)));

    const fillFullChain = () => {
        if (!game) return;
        setSteps(keyed(fillChain(game.data, [], goals, supplied(), [], extractors)));
        setConfirmFill(false);
    };

    const goalItems = new Set(goals.map((goal) => goal.item_id));
    const rawGoals = goals.filter(
        (goal) =>
            game &&
            !producersOf(game.data, goal.item_id).some(
                (recipe) => recipe.products[0].item_id === goal.item_id && !recipe.name.startsWith('Unpackage'),
            ),
    );
    const needs = [
        ...(result?.imports ?? []).map((need) => ({
            ...need,
            rate: need.rate + rawGoals.filter((goal) => goal.item_id === need.itemId).reduce((sum, goal) => sum + Number(goal.rate), 0),
        })),
        ...rawGoals
            .filter((goal) => !result?.imports.some((need) => need.itemId === goal.item_id))
            .map((goal) => ({ itemId: goal.item_id, rate: Number(goal.rate) })),
    ];
    const unused = [...new Set([...extractors, ...imports].map((row) => row.item_id))]
        .filter((itemId) => !needs.some((need) => need.itemId === itemId))
        .map((itemId) => ({ itemId, rate: 0 }));
    const keepShown = (itemId: number) => setExpanded((all) => (all.includes(itemId) ? all : [...all, itemId]));
    const inputs = [...needs, ...unused]
        .map((need) => ({ need, open: inputOf(need.itemId, need.rate).open }))
        .sort((a, b) => Number(b.open) - Number(a.open) || b.need.rate - a.need.rate);
    const openInputs = inputs.filter((input) => input.open);
    const shownInputs = onlyOpen ? inputs.filter((input) => input.open || expanded.includes(input.need.itemId)) : inputs;
    const groupedInputs = !onlyOpen && openInputs.length > 0 && openInputs.length < inputs.length;
    const buildings = result ? result.steps.reduce((sum, step) => sum + step.build.full + (step.build.partialClock !== null ? 1 : 0), 0) : 0;
    const builtCount = steps.filter((step) => step.is_built).length;

    return (
        <AppLayout>
            <Head title={`${name} · ${factory.name}`} />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <Crumbs
                    items={demo ? [['Home', '/'], ['Demo']] : [['Factories', '/factories'], [factory.name, `/factories/${factory.id}`], [name]]}
                />
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1>
                            <input
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                aria-label="Line name"
                                readOnly={!canEdit}
                                className="font-display hover:bg-muted focus:bg-muted field-sizing-content min-w-8 rounded-sm bg-transparent text-3xl font-semibold outline-none"
                            />
                        </h1>
                        {demo && <span className="text-muted-foreground text-sm">Demo, nothing is saved</span>}
                        {canEdit && !demo && (
                            <>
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
                                    {state === 'error' && <span className="text-destructive">{saveError ?? 'Could not save'}</span>}
                                </span>
                            </>
                        )}
                    </div>
                    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                        {canEdit && (
                            <>
                                <Hint label="Undo (Ctrl+Z)">
                                    <Button variant="outline" size="icon" aria-label="Undo" onClick={history.undo} disabled={!history.canUndo}>
                                        <Undo2 />
                                    </Button>
                                </Hint>
                                <Hint label="Redo (Ctrl+Shift+Z)">
                                    <Button variant="outline" size="icon" aria-label="Redo" onClick={history.redo} disabled={!history.canRedo}>
                                        <Redo2 />
                                    </Button>
                                </Hint>
                                {demo ? (
                                    <Button asChild className="flex-1 sm:flex-none">
                                        {user ? (
                                            <Link href={route('factories.index')}>Open your factories</Link>
                                        ) : (
                                            <Link href={route('register')}>Create an account</Link>
                                        )}
                                    </Button>
                                ) : (
                                    <Button onClick={() => save()} disabled={state === 'saved' || state === 'saving'} className="flex-1 sm:flex-none">
                                        Save
                                    </Button>
                                )}
                            </>
                        )}
                        <Button
                            variant={tracking ? 'secondary' : 'outline'}
                            data-shortcut="t"
                            aria-pressed={tracking}
                            onClick={() => setTracking(!tracking)}
                            className="flex-1 sm:flex-none"
                        >
                            <Check />
                            <span>
                                Track<span className="hidden sm:inline"> building</span>
                            </span>
                            <span className="font-mono opacity-70">
                                {builtCount}/{steps.length}
                            </span>
                        </Button>
                        {game && result && (
                            <>
                                <LineDiagram
                                    game={game}
                                    steps={steps}
                                    result={result}
                                    extractors={extractors}
                                    lines={otherLines}
                                    canEdit={canEdit}
                                    onTrack={(recipeId, patch) =>
                                        setSteps((rows) => rows.map((row) => (row.recipe_id === recipeId ? { ...row, ...patch } : row)))
                                    }
                                >
                                    <Button variant="outline" data-shortcut="d" className="flex-1 sm:flex-none">
                                        <Network />
                                        <span className="sr-only sm:not-sr-only">Diagram</span>
                                    </Button>
                                </LineDiagram>
                                <LinePowerDialog
                                    game={game}
                                    stepRows={[
                                        ...steps.map((step, i) => {
                                            const recipe = game.recipe.get(step.recipe_id);

                                            return {
                                                key: step.uid,
                                                name: recipe?.name ?? '',
                                                building: (recipe && game.building.get(recipe.building_id)?.name) ?? '',
                                                buildingClass: (recipe && game.building.get(recipe.building_id)?.class_name) ?? '',
                                                count: result.steps[i].build.full + (result.steps[i].build.partialClock !== null ? 1 : 0),
                                                power: result.steps[i].power,
                                            };
                                        }),
                                        ...extractors.map((row) => {
                                            const building = game.building.get(row.building_id);

                                            return {
                                                key: row.uid,
                                                name: `${game.item.get(row.item_id)?.name}${building && hasPurity(building) ? ` (${row.purity})` : ''}`,
                                                building: building?.name ?? '',
                                                buildingClass: building?.class_name ?? '',
                                                count: row.count,
                                                power: row.count * machinePower(building?.power_used ?? 0, row.clock_speed),
                                            };
                                        }),
                                    ]}
                                    rows={extraPower}
                                    canEdit={canEdit}
                                    onChange={setExtraPower}
                                >
                                    <Button variant="outline" data-shortcut="p" className="flex-1 sm:flex-none">
                                        <Zap />
                                        <span className="sr-only">Power</span>
                                        <span className="font-mono">{fmt(result.power)} MW</span>
                                    </Button>
                                </LinePowerDialog>
                            </>
                        )}
                        <ShortcutsDialog canEdit={canEdit} demo={demo} />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="icon" aria-label="More actions">
                                    <MoreHorizontal />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={download} disabled={!game}>
                                    <Download /> Export line
                                </DropdownMenuItem>
                                {canEdit && (
                                    <>
                                        <DropdownMenuItem onSelect={() => setImportOpen(true)} disabled={!game}>
                                            <Upload /> Import line
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onSelect={() => setIsActive(!isActive)}>
                                            <Zap /> {isActive ? 'Mark as inactive' : 'Mark as active'}
                                        </DropdownMenuItem>
                                        {!demo && (
                                            <>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    className="text-destructive"
                                                    onSelect={() =>
                                                        confirm('Delete this production line?') &&
                                                        router.delete(`/factories/${factory.id}/lines/${line.id}`)
                                                    }
                                                >
                                                    <Trash2 /> Delete production line
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {!canEdit && (
                    <Alert className="mb-4">
                        <AlertDescription>You can only view this production line.</AlertDescription>
                    </Alert>
                )}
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
                                    {canEdit && (
                                        <>
                                            {steps.length > 0 && (
                                                <Hint label="Keep the chosen recipes and recalculate the amounts">
                                                    <Button variant="outline" size="sm" onClick={balance} disabled={goals.length === 0}>
                                                        <Scale />
                                                        <span>Balance</span>
                                                    </Button>
                                                </Hint>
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
                                                <Button variant="ghost" size="sm" aria-label="Add goal" data-shortcut="g">
                                                    <Plus />
                                                    <span className="hidden sm:inline">Add goal</span>
                                                </Button>
                                            </ItemSelect>
                                        </>
                                    )}
                                </div>
                            </div>
                            {goalsOpen && (
                                <fieldset
                                    disabled={!canEdit}
                                    className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-2.5 p-3.5"
                                >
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
                                                    label={`Goal per minute of ${game.item.get(goal.item_id)?.name ?? 'item'}`}
                                                />
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label={`Remove goal ${game.item.get(goal.item_id)?.name ?? ''}`}
                                                className="text-muted-foreground shrink-0"
                                                onClick={() => setGoals((rows) => rows.filter((row) => row.uid !== goal.uid))}
                                            >
                                                <X />
                                            </Button>
                                        </div>
                                    ))}
                                </fieldset>
                            )}
                        </Panel>

                        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
                            <div className="order-last grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:order-none">
                                <Panel>
                                    <PanelHeader
                                        title="Inputs"
                                        action={
                                            <label className="text-muted-foreground flex items-center gap-2 text-sm">
                                                {openInputs.length}/{needs.length} open
                                                <Switch checked={onlyOpen} onCheckedChange={setOnlyOpen} aria-label="Only open inputs" />
                                            </label>
                                        }
                                    />
                                    <ul>
                                        {shownInputs.length === 0 && (
                                            <li className="text-muted-foreground px-3.5 py-2.5">
                                                {needs.length === 0 ? 'Nothing to import.' : 'All inputs are covered.'}
                                            </li>
                                        )}
                                        {shownInputs.map(({ need }, index) => {
                                            const producers = producersOf(game.data, need.itemId);
                                            const rows = imports.filter((row) => row.item_id === need.itemId);
                                            const sources = otherLines.filter(
                                                (other) =>
                                                    (available.get(`${other.id}:${need.itemId}`) ?? 0) > 0 ||
                                                    rows.some((row) => row.exporting_line_id === other.id),
                                            );
                                            const mined = extractors.filter((row) => row.item_id === need.itemId);
                                            const { shortfall, over, open } = inputOf(need.itemId, need.rate);
                                            const shown = open || expanded.includes(need.itemId);

                                            return (
                                                <Fragment key={need.itemId}>
                                                    {groupedInputs && (index === 0 || index === openInputs.length) && (
                                                        <li className="bg-muted text-muted-foreground border-b px-3.5 py-1.5 text-xs tracking-wide uppercase">
                                                            {index === 0
                                                                ? `Open (${openInputs.length})`
                                                                : `Covered (${inputs.length - openInputs.length})`}
                                                        </li>
                                                    )}
                                                    <li
                                                        className={cn(
                                                            'grid gap-1.5 border-b px-3.5 py-2.5 last:border-b-0',
                                                            !shown && 'text-muted-foreground py-1.5',
                                                        )}
                                                    >
                                                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                                            {open ? (
                                                                <TriangleAlert className="text-warn size-4" />
                                                            ) : (
                                                                <Check className="text-good size-4" />
                                                            )}
                                                            <span className="sr-only">{open ? 'Open:' : 'Covered:'}</span>
                                                            <ItemIcon game={game} itemId={need.itemId} className={open ? 'size-7' : 'size-5'} />
                                                            <span className={cn('flex-1 font-semibold', shown && 'min-w-28')}>
                                                                {game.item.get(need.itemId)?.name}
                                                            </span>
                                                            <Num value={fmt(need.rate)} unit="/min" />
                                                            {!open && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon-sm"
                                                                    aria-label={`Details of ${game.item.get(need.itemId)?.name}`}
                                                                    aria-expanded={shown}
                                                                    onClick={() =>
                                                                        setExpanded((all) =>
                                                                            all.includes(need.itemId)
                                                                                ? all.filter((id) => id !== need.itemId)
                                                                                : [...all, need.itemId],
                                                                        )
                                                                    }
                                                                >
                                                                    <ChevronDown className={cn('transition-transform', shown && 'rotate-180')} />
                                                                </Button>
                                                            )}
                                                            {canEdit && shown && (
                                                                <span className="flex gap-2.5">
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
                                                                            onChange={(next) => {
                                                                                keepShown(need.itemId);
                                                                                setImports((all) => [
                                                                                    ...all.filter((row) => row.item_id !== need.itemId),
                                                                                    ...next,
                                                                                ]);
                                                                            }}
                                                                        >
                                                                            <Button
                                                                                variant="outline"
                                                                                size="icon-sm"
                                                                                aria-label="Take from other lines"
                                                                            >
                                                                                <Link2 />
                                                                            </Button>
                                                                        </ImportDialog>
                                                                    )}
                                                                    {producers.length > 0 && need.rate > 0 && (
                                                                        <RecipeSelect
                                                                            game={game}
                                                                            recipes={producers}
                                                                            need={{ ...need, rate: shortfall || need.rate }}
                                                                            heading={`Makes ${game.item.get(need.itemId)?.name}`}
                                                                            onSelect={(recipeId) =>
                                                                                addProducer(recipeId, need.itemId, shortfall || need.rate)
                                                                            }
                                                                        >
                                                                            <Button
                                                                                variant="outline"
                                                                                size="icon-sm"
                                                                                aria-label="Produce in this line"
                                                                            >
                                                                                <Plus />
                                                                            </Button>
                                                                        </RecipeSelect>
                                                                    )}
                                                                    {extractorsFor(game.data, need.itemId).length > 0 && (
                                                                        <ExtractorDialog
                                                                            game={game}
                                                                            itemId={need.itemId}
                                                                            need={need.rate}
                                                                            rows={mined}
                                                                            onChange={(next) => {
                                                                                keepShown(need.itemId);
                                                                                setExtractors((all) => [
                                                                                    ...all.filter((row) => row.item_id !== need.itemId),
                                                                                    ...next,
                                                                                ]);
                                                                            }}
                                                                        >
                                                                            <Button variant="outline" size="icon-sm" aria-label="Mine this item">
                                                                                <Pickaxe />
                                                                            </Button>
                                                                        </ExtractorDialog>
                                                                    )}
                                                                </span>
                                                            )}
                                                        </span>
                                                        {shown && (rows.length > 0 || mined.length > 0) && (
                                                            <span className="flex flex-wrap gap-1.5 text-xs">
                                                                {rows.map((row) => (
                                                                    <Badge key={row.exporting_line_id} variant="secondary">
                                                                        <ArrowDownToLine />
                                                                        {otherLines.find((other) => other.id === row.exporting_line_id)?.name}:{' '}
                                                                        {fmt(Number(row.rate))}
                                                                        /min
                                                                    </Badge>
                                                                ))}
                                                                {mined.map((row) => {
                                                                    const building = game.building.get(row.building_id);

                                                                    return (
                                                                        <Badge key={row.uid} variant="secondary">
                                                                            <img
                                                                                src={buildingIconUrl(building?.class_name ?? '')}
                                                                                alt=""
                                                                                className="size-4"
                                                                            />
                                                                            {building?.name} × {row.count}
                                                                            {building && hasPurity(building) ? ` ${row.purity}` : ''}{' '}
                                                                            {row.clock_speed}%
                                                                        </Badge>
                                                                    );
                                                                })}
                                                                {mined.length > 0 && (
                                                                    <Badge variant="outline" className="border-warn/40 bg-warn-bg text-warn">
                                                                        <Zap />
                                                                        {fmt(
                                                                            mined.reduce(
                                                                                (sum, row) =>
                                                                                    sum +
                                                                                    row.count *
                                                                                        machinePower(
                                                                                            game.building.get(row.building_id)?.power_used ?? 0,
                                                                                            row.clock_speed,
                                                                                        ),
                                                                                0,
                                                                            ),
                                                                        )}{' '}
                                                                        MW
                                                                    </Badge>
                                                                )}
                                                                {shortfall > 0 && (
                                                                    <span className="text-warn">Still external: {fmt(shortfall)}/min</span>
                                                                )}
                                                                {over && <span className="text-destructive">Over source capacity</span>}
                                                            </span>
                                                        )}
                                                    </li>
                                                </Fragment>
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
                                                        {canEdit && !goalItems.has(item.itemId) && (
                                                            <Hint label="Add to goals">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="size-7"
                                                                    aria-label="Add to goals"
                                                                    onClick={() =>
                                                                        setGoals((rows) => [
                                                                            ...rows,
                                                                            ...keyed<GoalRow>([{ item_id: item.itemId, rate: round(item.rate) }]),
                                                                        ])
                                                                    }
                                                                >
                                                                    <Plus />
                                                                </Button>
                                                            </Hint>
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
                                                data-shortcut="e"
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
                                            data-shortcut={compact ? 'v' : undefined}
                                            aria-pressed={!compact}
                                            onClick={() => chooseView(false)}
                                        >
                                            <LayoutGrid />
                                        </Button>
                                        <Button
                                            variant={compact ? 'secondary' : 'ghost'}
                                            size="icon-sm"
                                            aria-label="Show as table"
                                            data-shortcut={compact ? undefined : 'v'}
                                            aria-pressed={compact}
                                            onClick={() => chooseView(true)}
                                        >
                                            <List />
                                        </Button>
                                    </div>
                                </div>
                                {compact && (
                                    <StepsTable
                                        game={game}
                                        steps={steps}
                                        results={result.steps}
                                        tracking={tracking}
                                        canEdit={canEdit}
                                        onChange={(index, patch) => updateStep(steps[index].uid, patch)}
                                    />
                                )}
                                {!compact &&
                                    steps.map((step, index) => (
                                        <StepCard
                                            key={`${step.uid}:${allOpen.version}`}
                                            game={game}
                                            step={step}
                                            result={result.steps[index]}
                                            tracking={tracking}
                                            canEdit={canEdit}
                                            defaultOpen={allOpen.open || addedSteps.includes(step.uid)}
                                            isGoal={
                                                result.steps[index].left > 0 &&
                                                goalItems.has(game.recipe.get(step.recipe_id)?.products[0]?.item_id ?? -1)
                                            }
                                            onChange={(patch) => updateStep(step.uid, patch)}
                                            onRemove={() => setSteps((rows) => rows.filter((row) => row.uid !== step.uid))}
                                        />
                                    ))}
                                {canEdit && (
                                    <>
                                        <RecipeSelect game={game} onSelect={addStep}>
                                            <Button
                                                variant="outline"
                                                data-shortcut="a"
                                                className="text-muted-foreground hover:border-primary hover:text-ink h-11 w-full border-dashed"
                                            >
                                                <Plus />
                                                Add step
                                            </Button>
                                        </RecipeSelect>
                                    </>
                                )}
                                <Panel className="bg-muted flex-row flex-wrap gap-x-7 gap-y-2 px-3.5 py-3">
                                    {(
                                        [
                                            ['Buildings', fmt(buildings)],
                                            ['Power', `${fmt(result.power)} MW`],
                                            ['Inputs', String(needs.length)],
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
                {game && (
                    <LineFileDialog
                        game={game}
                        open={importOpen}
                        onOpenChange={setImportOpen}
                        onImport={(content) => {
                            setGoals(keyed(content.goals));
                            setSteps(keyed(content.steps));
                            setExtraPower(keyed(content.extraPower));
                            setExtractors(keyed(content.extractors));
                        }}
                    />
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
