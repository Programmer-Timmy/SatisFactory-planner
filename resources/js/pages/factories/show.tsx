import { calculateFactory, powerProduction } from '@/calc';
import { PowerPlantsEditor } from '@/components/game/power-plants-editor';
import { Hint } from '@/components/hint';
import { Crumbs, Label, Members, Meter, Num, Panel, PanelHeader, RolePill } from '@/components/panel';
import { RoleGuide } from '@/components/role-guide';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useGameData, type GameLookup } from '@/hooks/use-game-data';
import AppLayout from '@/layouts/app-layout';
import { buildingIconUrl, fmt, iconUrl, roleLabel } from '@/lib/format';
import { toCalcLine, toLineImports, toPowerPlants } from '@/lib/lines';
import { roles } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import type { LineData, PlantRow } from '@/types/models';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Eye, EyeOff, LayoutGrid, List, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';

interface Props {
    factory: { id: number; name: string; hidden: boolean };
    role: string;
    members: { id: number; name: string; role: string; accepted: boolean }[];
    powerPlants: PlantRow[];
    lines: LineData[];
}

interface LineSummary {
    line: LineData;
    power: number;
    steps: number;
    built: number;
    tested: number;
    outputs: { itemId: number; rate: number }[];
}

const SERIES = 8;

function ItemIcon({ game, itemId, className }: { game: GameLookup; itemId: number; className?: string }) {
    const item = game.item.get(itemId);

    return item ? (
        <Hint label={item.name}>
            <img loading="lazy" src={iconUrl(item.class_name)} alt={item.name} className={className} />
        </Hint>
    ) : null;
}

function Outputs({ game, outputs, limit, className }: { game: GameLookup; outputs: LineSummary['outputs']; limit: number; className: string }) {
    const hidden = outputs.slice(limit);

    return (
        <div className="flex flex-wrap items-center gap-2.5">
            {outputs.slice(0, limit).map((output) => (
                <span key={output.itemId} className="inline-flex items-center gap-1">
                    <ItemIcon game={game} itemId={output.itemId} className={className} />
                    <Num value={fmt(output.rate)} unit="/min" />
                </span>
            ))}
            {hidden.length > 0 && (
                <Hint label={hidden.map((output) => game.item.get(output.itemId)?.name).join(', ')}>
                    <span className="text-muted-foreground text-sm">+{hidden.length} more</span>
                </Hint>
            )}
        </div>
    );
}

function PowerPanel({
    game,
    summaries,
    plants,
    used,
    capacity,
}: {
    game: GameLookup;
    summaries: LineSummary[];
    plants: PlantRow[];
    used: number;
    capacity: number;
}) {
    const running = summaries.filter((summary) => summary.line.is_active && summary.power > 0);
    const largest = new Set(
        [...running]
            .sort((a, b) => b.power - a.power)
            .slice(0, running.length > SERIES ? SERIES - 1 : SERIES)
            .map((summary) => summary.line.id),
    );
    const rest = running.filter((summary) => !largest.has(summary.line.id));
    const slices = [
        ...running
            .filter((summary) => largest.has(summary.line.id))
            .map((summary, i) => ({
                key: String(summary.line.id),
                name: summary.line.name,
                power: summary.power,
                color: `var(--series-${i + 1})`,
            })),
        ...(rest.length
            ? [
                  {
                      key: 'other',
                      name: `Other (${rest.length})`,
                      power: rest.reduce((sum, summary) => sum + summary.power, 0),
                      color: 'var(--muted-foreground)',
                  },
              ]
            : []),
    ];
    const free = Math.max(capacity - used, 0);
    const scale = Math.max(capacity, used) || 1;
    const over = used > capacity + 1e-6;

    const otherList = (
        <span className="grid min-w-52 gap-1">
            {rest.map((summary) => (
                <span key={summary.line.id} className="flex justify-between gap-4">
                    <span>{summary.line.name}</span>
                    <span className="font-mono">{fmt(summary.power)} MW</span>
                </span>
            ))}
        </span>
    );

    return (
        <Panel>
            <PanelHeader
                title="Power"
                action={<Num value={fmt(used)} unit={` / ${fmt(capacity)} MW`} className={over ? 'text-destructive' : undefined} />}
            />
            <div className="grid gap-3 p-3.5">
                {over && (
                    <p
                        role="alert"
                        className="border-destructive/40 bg-destructive/10 text-destructive flex items-center gap-2 rounded-sm border px-2.5 py-1.5 text-sm"
                    >
                        <TriangleAlert className="size-4 shrink-0" />
                        Using {fmt(used - capacity)} MW more than the power plants make.
                    </p>
                )}
                <div className="flex h-7 gap-0.5" role="img" aria-label={`Power used per line. ${fmt(free)} MW free.`}>
                    {slices.map((slice) => (
                        <Hint key={slice.key} label={slice.key === 'other' ? otherList : `${slice.name}: ${fmt(slice.power)} MW`}>
                            <div className="rounded-[4px]" style={{ width: `${(slice.power / scale) * 100}%`, background: slice.color }} />
                        </Hint>
                    ))}
                    <Hint label={`Free: ${fmt(free)} MW`}>
                        <div className="bg-muted flex-1 rounded-[4px]" />
                    </Hint>
                </div>
                <ul className="grid gap-1.5 text-sm">
                    {slices.map((slice) => (
                        <Hint key={slice.key} label={slice.key === 'other' ? otherList : undefined} side="left">
                            <li className="flex items-center gap-2">
                                <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: slice.color }} />
                                <span className={cn('min-w-0 flex-1 truncate', slice.key === 'other' && 'cursor-help underline decoration-dotted')}>
                                    {slice.name}
                                </span>
                                <Num value={fmt(slice.power)} unit="MW" />
                            </li>
                        </Hint>
                    ))}
                    <li className="text-muted-foreground flex items-center gap-2">
                        <span className="bg-muted size-2.5 shrink-0 rounded-[2px] border" />
                        <span className="flex-1">Free</span>
                        <Num value={fmt(free)} unit="MW" />
                    </li>
                </ul>
                {[...Map.groupBy(plants, (plant) => plant.building_id)].map(([buildingId, group]) => {
                    const building = game.building.get(buildingId);
                    const count = group.reduce((sum, plant) => sum + plant.count, 0);
                    const power =
                        group.reduce((sum, plant) => sum + plant.count * (Number(plant.clock_speed) / 100), 0) * (building?.power_generation ?? 0);

                    return building ? (
                        <div key={buildingId} className="flex items-center gap-2.5 border-t pt-3 text-sm">
                            <img loading="lazy" src={buildingIconUrl(building.class_name)} alt="" className="size-7" />
                            <span className="flex-1">
                                {count} × {building.name}
                            </span>
                            <Num value={fmt(power)} unit="MW" />
                        </div>
                    ) : null;
                })}
            </div>
        </Panel>
    );
}

function BuiltPanel({ game, factoryId, summaries }: { game: GameLookup; factoryId: number; summaries: LineSummary[] }) {
    const running = summaries.filter((summary) => summary.line.is_active);
    const total = running.reduce((sum, summary) => sum + summary.steps, 0);
    const built = running.reduce((sum, summary) => sum + summary.built, 0);
    const tested = running.reduce((sum, summary) => sum + summary.tested, 0);
    const todo = running.filter((summary) => summary.built < summary.steps);
    const percent = (n: number) => (total ? (n / total) * 100 : 0);

    return (
        <Panel>
            <PanelHeader title="Built in game" action={<Num value={`${built}/${total}`} unit="steps" />} />
            <div className="grid gap-3 p-3.5">
                {(
                    [
                        ['Built', built, 'primary'],
                        ['Tested', tested, 'good'],
                    ] as const
                ).map(([label, n, tone]) => (
                    <div key={label} className="grid gap-1">
                        <div className="flex items-center justify-between text-sm">
                            <span>{label}</span>
                            <Num value={`${Math.round(percent(n))}%`} />
                        </div>
                        <Meter value={percent(n)} label={label} tone={tone} />
                    </div>
                ))}
            </div>
            {todo.length > 0 && (
                <div className="border-t">
                    <p className="px-3.5 pt-2.5">
                        <Label>Still to build</Label>
                    </p>
                    <ul className="pb-1">
                        {todo.map((summary) => (
                            <li key={summary.line.id}>
                                <Link
                                    href={`/factories/${factoryId}/lines/${summary.line.id}`}
                                    className="hover:bg-muted flex items-center gap-2.5 px-3.5 py-1.5 text-sm"
                                >
                                    {summary.outputs[0] && <ItemIcon game={game} itemId={summary.outputs[0].itemId} className="size-6" />}
                                    <span className="min-w-0 flex-1 truncate">{summary.line.name}</span>
                                    <span className="text-muted-foreground">
                                        {summary.steps - summary.built} of {summary.steps} steps
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Panel>
    );
}

function RoleSelect({ label, value, onChange }: { label: string; value: string; onChange: (role: string) => void }) {
    return (
        <Select value={value} onValueChange={onChange}>
            <SelectTrigger aria-label={label} title={roles.find((role) => role.value === value)?.short} className="w-auto min-w-36">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="engineer">Engineer</SelectItem>
                <SelectItem value="supervisor">Supervisor</SelectItem>
                <SelectItem value="factory_worker">Factory worker</SelectItem>
            </SelectContent>
        </Select>
    );
}

function MembersDialog({ factoryId, role, members }: { factoryId: number; role: string; members: Props['members'] }) {
    const form = useForm({ email: '', role: 'supervisor' });
    const canInvite = role === 'owner' || role === 'engineer';
    const me = usePage<SharedData>().props.auth.user.id;

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline">Members</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Members</DialogTitle>
                    <DialogDescription>Everyone with access to this factory.</DialogDescription>
                </DialogHeader>
                <ul className="grid gap-2">
                    {members.map((member) => (
                        <li key={member.id} className="flex items-center gap-2">
                            <span className="flex-1">{member.name}</span>
                            {canInvite && member.role !== 'owner' && member.id !== me ? (
                                <RoleSelect
                                    label={`Role of ${member.name}`}
                                    value={member.role}
                                    onChange={(role) =>
                                        router.patch(`/factories/${factoryId}/members/${member.id}`, { role }, { preserveScroll: true })
                                    }
                                />
                            ) : (
                                <RolePill>{roleLabel(member.role)}</RolePill>
                            )}
                            {!member.accepted && <Badge variant="outline">Invited</Badge>}
                            {(canInvite || member.id === me) && member.role !== 'owner' && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label={member.id === me ? 'Leave this factory' : `Remove ${member.name}`}
                                    onClick={() =>
                                        confirm(member.id === me ? 'Leave this factory?' : `Remove ${member.name} from this factory?`) &&
                                        router.delete(`/factories/${factoryId}/members/${member.id}`, { preserveScroll: true })
                                    }
                                >
                                    {member.id === me ? 'Leave' : 'Remove'}
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
                <RoleGuide />
                {canInvite && (
                    <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post(`/factories/${factoryId}/members`, { preserveScroll: true, onSuccess: () => form.reset('email') });
                        }}
                    >
                        <Input
                            className="min-w-48 flex-1"
                            type="email"
                            placeholder="Email of an existing user"
                            value={form.data.email}
                            onChange={(event) => form.setData('email', event.target.value)}
                            aria-label="Email"
                        />
                        <RoleSelect label="Role" value={form.data.role} onChange={(role) => form.setData('role', role)} />
                        <Button type="submit" disabled={form.processing || !form.data.email}>
                            Invite
                        </Button>
                        {(form.errors.email || form.errors.role) && (
                            <p className="text-destructive w-full text-sm">{form.errors.email ?? form.errors.role}</p>
                        )}
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

function NewLineDialog({ factoryId }: { factoryId: number }) {
    const form = useForm({ name: '' });

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <Plus />
                    New production line
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New production line</DialogTitle>
                </DialogHeader>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(`/factories/${factoryId}/lines`);
                    }}
                >
                    <Input
                        autoFocus
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                        placeholder="Name"
                        aria-label="Line name"
                    />
                    <Button type="submit" disabled={form.processing || !form.data.name}>
                        Create
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function Show({ factory, role, members, powerPlants, lines }: Props) {
    const { game, error } = useGameData();
    const [layout, setLayout] = useState<'table' | 'cards'>('cards');
    const canEdit = role !== 'factory_worker';

    const results = useMemo(() => {
        if (!game) return null;

        return calculateFactory(lines.map(toCalcLine), toLineImports(lines), game.data);
    }, [game, lines]);

    const summaries: LineSummary[] = lines.map((line) => ({
        line,
        power: results?.get(line.id)?.power ?? 0,
        steps: line.steps.length,
        built: line.steps.filter((step) => step.is_built).length,
        tested: line.steps.filter((step) => step.is_tested).length,
        outputs: line.goals.map((goal) => ({ itemId: goal.item_id, rate: Number(goal.rate) })),
    }));

    const used = summaries.filter((summary) => summary.line.is_active).reduce((sum, summary) => sum + summary.power, 0);
    const capacity = game ? powerProduction(toPowerPlants(powerPlants), game.data) : 0;

    const leftovers = useMemo(() => {
        if (!results) return [];
        const taken = new Map<string, number>();
        results.forEach((result) =>
            result.allocated.forEach((row) =>
                taken.set(`${row.exportingLineId}:${row.itemId}`, (taken.get(`${row.exportingLineId}:${row.itemId}`) ?? 0) + row.rate),
            ),
        );

        return lines
            .filter((line) => line.is_active)
            .flatMap((line) =>
                (results.get(line.id)?.exports ?? [])
                    .map((item) => ({ line, itemId: item.itemId, rate: item.rate - (taken.get(`${line.id}:${item.itemId}`) ?? 0) }))
                    .filter((row) => row.rate > 1e-6),
            );
    }, [results, lines]);

    const builtPercent = (summary: LineSummary) => (summary.steps ? (summary.built / summary.steps) * 100 : 0);

    return (
        <AppLayout>
            <Head title={factory.name} />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <Crumbs items={[['Factories', '/factories'], [factory.name]]} />
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        {canEdit ? (
                            <h1>
                                <input
                                    key={factory.name}
                                    defaultValue={factory.name}
                                    maxLength={100}
                                    aria-label="Factory name"
                                    onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                                    onBlur={(event) => {
                                        const name = event.target.value.trim();
                                        if (name && name !== factory.name) router.put(`/factories/${factory.id}`, { name }, { preserveScroll: true });
                                        else event.target.value = factory.name;
                                    }}
                                    className="font-display hover:bg-muted focus:bg-muted focus-visible:ring-ring/50 field-sizing-content min-w-8 rounded-sm bg-transparent text-3xl font-semibold outline-none focus-visible:ring-[3px]"
                                />
                            </h1>
                        ) : (
                            <h1 className="font-display text-3xl font-semibold">{factory.name}</h1>
                        )}
                        <Members names={members.filter((member) => member.accepted).map((member) => member.name)} />
                    </div>
                    <div className="flex w-full flex-wrap gap-2 *:flex-1 sm:w-auto sm:*:flex-none">
                        <MembersDialog factoryId={factory.id} role={role} members={members} />
                        <Button variant="outline" onClick={() => router.patch(`/factories/${factory.id}/visibility`, { hidden: !factory.hidden })}>
                            {factory.hidden ? <Eye /> : <EyeOff />}
                            {factory.hidden ? 'Unhide' : 'Hide'}
                        </Button>
                        {role === 'owner' && (
                            <Button
                                variant="outline"
                                onClick={() => confirm(`Delete ${factory.name} and all its lines?`) && router.delete(`/factories/${factory.id}`)}
                            >
                                <Trash2 />
                                Delete
                            </Button>
                        )}
                        {game && (
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="outline">Power plants</Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-2xl">
                                    <DialogHeader>
                                        <DialogTitle>Power plants</DialogTitle>
                                        <DialogDescription>The generators that supply this factory.</DialogDescription>
                                    </DialogHeader>
                                    <PowerPlantsEditor
                                        key={JSON.stringify(powerPlants)}
                                        game={game}
                                        factoryId={factory.id}
                                        plants={powerPlants}
                                        canEdit={canEdit}
                                    />
                                </DialogContent>
                            </Dialog>
                        )}
                        {canEdit && <NewLineDialog factoryId={factory.id} />}
                    </div>
                </div>

                {error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {game && (
                    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
                        <Panel>
                            <PanelHeader
                                title="Production lines"
                                action={
                                    <div className="flex items-center gap-1">
                                        <Button
                                            variant={layout === 'cards' ? 'secondary' : 'ghost'}
                                            size="icon-sm"
                                            aria-label="Show as cards"
                                            aria-pressed={layout === 'cards'}
                                            onClick={() => setLayout('cards')}
                                        >
                                            <LayoutGrid />
                                        </Button>
                                        <Button
                                            variant={layout === 'table' ? 'secondary' : 'ghost'}
                                            size="icon-sm"
                                            aria-label="Show as table"
                                            aria-pressed={layout === 'table'}
                                            onClick={() => setLayout('table')}
                                        >
                                            <List />
                                        </Button>
                                    </div>
                                }
                            />
                            {summaries.length === 0 && <p className="text-muted-foreground p-3.5">No production lines yet.</p>}
                            {layout === 'cards' ? (
                                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3 p-3.5">
                                    {summaries.map((summary) => (
                                        <Link key={summary.line.id} href={`/factories/${factory.id}/lines/${summary.line.id}`} className="group">
                                            <div
                                                className={cn(
                                                    'bg-card group-hover:border-primary grid h-full gap-3 rounded-sm border p-3 transition-colors',
                                                    !summary.line.is_active && 'text-muted-foreground',
                                                )}
                                            >
                                                <div className="flex items-center gap-2 font-semibold">
                                                    <span
                                                        className={cn(
                                                            'size-2 shrink-0 rounded-full',
                                                            summary.line.is_active ? 'bg-good' : 'bg-muted-foreground',
                                                        )}
                                                    />
                                                    <span className="min-w-0 flex-1 truncate">{summary.line.name}</span>
                                                    {!summary.line.is_active && (
                                                        <Badge variant="outline" className="rounded-full">
                                                            Draft
                                                        </Badge>
                                                    )}
                                                </div>
                                                <Outputs
                                                    game={game}
                                                    outputs={summary.outputs}
                                                    limit={4}
                                                    className={cn('size-7', !summary.line.is_active && 'opacity-50')}
                                                />
                                                <div className="flex items-center justify-between text-sm">
                                                    <Label>Power</Label>
                                                    <Num value={fmt(summary.power)} unit="MW" />
                                                </div>
                                                <div className="grid gap-1">
                                                    <div className="flex items-center justify-between text-sm">
                                                        <Label>Built</Label>
                                                        <Num value={`${Math.round(builtPercent(summary))}%`} />
                                                    </div>
                                                    <Meter
                                                        value={builtPercent(summary)}
                                                        label={`Built in ${summary.line.name}`}
                                                        tone={builtPercent(summary) === 100 ? 'good' : 'primary'}
                                                    />
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="px-3.5">
                                                <Label>Line</Label>
                                            </TableHead>
                                            <TableHead className="px-3.5">
                                                <Label>Produces</Label>
                                            </TableHead>
                                            <TableHead className="px-3.5 text-right">
                                                <Label>Power</Label>
                                            </TableHead>
                                            <TableHead className="px-3.5">
                                                <Label>Built</Label>
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {summaries.map((summary) => (
                                            <TableRow key={summary.line.id} className={cn(!summary.line.is_active && 'text-muted-foreground')}>
                                                <TableCell className="px-3.5 py-2.5">
                                                    <Link
                                                        href={`/factories/${factory.id}/lines/${summary.line.id}`}
                                                        className="hover:text-ink flex items-center gap-2.5 font-semibold"
                                                    >
                                                        <span
                                                            className={cn(
                                                                'size-2 rounded-full',
                                                                summary.line.is_active ? 'bg-good' : 'bg-muted-foreground',
                                                            )}
                                                        />
                                                        {summary.line.name}
                                                        {!summary.line.is_active && (
                                                            <Badge variant="outline" className="rounded-full">
                                                                Draft
                                                            </Badge>
                                                        )}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="px-3.5">
                                                    <Outputs game={game} outputs={summary.outputs} limit={6} className="size-5" />
                                                </TableCell>
                                                <TableCell className="px-3.5 text-right">
                                                    <Num value={fmt(summary.power)} unit="MW" />
                                                </TableCell>
                                                <TableCell className="px-3.5">
                                                    <div className="flex min-w-[120px] items-center gap-2">
                                                        <div className="flex-1">
                                                            <Meter
                                                                value={builtPercent(summary)}
                                                                label={`Built in ${summary.line.name}`}
                                                                tone={builtPercent(summary) === 100 ? 'good' : 'primary'}
                                                            />
                                                        </div>
                                                        <Num value={`${Math.round(builtPercent(summary))}%`} />
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </Panel>

                        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
                            <PowerPanel game={game} summaries={summaries} plants={powerPlants} used={used} capacity={capacity} />
                            <BuiltPanel game={game} factoryId={factory.id} summaries={summaries} />
                            <Panel>
                                <PanelHeader title="Left over" description="Output that no other line uses yet. Other lines can import it." />
                                <ul>
                                    {leftovers.length === 0 && <li className="text-muted-foreground px-3.5 py-2">Nothing left over.</li>}
                                    {[...Map.groupBy(leftovers, (row) => row.itemId)].map(([itemId, rows]) => (
                                        <li
                                            key={itemId}
                                            className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5 border-b px-3.5 py-2 last:border-b-0"
                                        >
                                            <ItemIcon game={game} itemId={itemId} className="size-7" />
                                            <span>{game.item.get(itemId)?.name}</span>
                                            <Num value={fmt(rows.reduce((sum, row) => sum + row.rate, 0))} unit="/min" />
                                            {rows.map((row) => (
                                                <small
                                                    key={row.line.id}
                                                    className="text-muted-foreground col-start-2 col-end-4 flex justify-between gap-2 text-[0.82rem]"
                                                >
                                                    <span className="truncate">{row.line.name}</span>
                                                    <span className="font-mono">{fmt(row.rate)}</span>
                                                </small>
                                            ))}
                                        </li>
                                    ))}
                                </ul>
                            </Panel>
                        </div>
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
