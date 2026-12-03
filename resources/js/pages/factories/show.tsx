import { calculateFactory, powerProduction, type Line } from '@/calc';
import { ItemChip } from '@/components/game/item-chip';
import { PowerPlantsCard } from '@/components/game/power-plants-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useGameData } from '@/hooks/use-game-data';
import AppLayout from '@/layouts/app-layout';
import { toMw } from '@/lib/format';
import type { LineData, PlantRow } from '@/types/models';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useMemo } from 'react';

interface Props {
    factory: { id: number; name: string };
    role: string;
    members: { id: number; name: string; role: string; accepted: boolean }[];
    powerPlants: PlantRow[];
    lines: LineData[];
}

const toLine = (line: LineData): Line => ({
    id: line.id,
    steps: line.steps.map((step) => ({
        recipeId: step.recipe_id,
        rate: Number(step.rate),
        clockSpeed: Number(step.clock_speed),
        useSomersloop: step.use_somersloop,
    })),
    extraPower: line.extra_power.map((row) => ({ buildingId: row.building_id, count: row.count, clockSpeed: Number(row.clock_speed) })),
});

export default function Show({ factory, role, members, powerPlants, lines }: Props) {
    const game = useGameData();
    const lineForm = useForm({ name: '' });
    const inviteForm = useForm({ email: '', role: 'supervisor' });
    const canEdit = role !== 'factory_worker';
    const canInvite = role === 'owner' || role === 'engineer';

    const results = useMemo(() => {
        if (!game) return null;
        const imports = lines.flatMap((line) =>
            line.imports.map((row) => ({
                importingLineId: row.importing_line_id,
                exportingLineId: row.exporting_line_id,
                itemId: row.item_id,
                rate: Number(row.rate),
            })),
        );

        return calculateFactory(lines.map(toLine), imports, game.data);
    }, [game, lines]);

    const production = game
        ? powerProduction(
              powerPlants.map((plant) => ({ buildingId: plant.building_id, count: plant.count, clockSpeed: Number(plant.clock_speed) })),
              game.data,
          )
        : 0;
    const consumption = results ? [...results.values()].reduce((sum, result, index) => sum + (lines[index].is_active ? result.power : 0), 0) : 0;

    return (
        <AppLayout>
            <Head title={factory.name} />
            <div className="mx-auto w-full max-w-5xl space-y-6 p-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <Link href="/factories" className="text-muted-foreground text-sm hover:underline">
                            Factories
                        </Link>
                        <h1 className="font-display text-3xl font-semibold">{factory.name}</h1>
                    </div>
                    <div className="text-right font-mono text-sm">
                        <div>Uses {toMw(consumption)}</div>
                        <div className={production < consumption ? 'text-destructive' : 'text-good'}>Produces {toMw(production)}</div>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    {lines.map((line) => {
                        const result = results?.get(line.id);

                        return (
                            <Link key={line.id} href={`/factories/${factory.id}/lines/${line.id}`}>
                                <Card className="hover:border-primary h-full transition-colors">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="font-display flex items-center justify-between text-xl">
                                            {line.name}
                                            {!line.is_active && <Badge variant="outline">Inactive</Badge>}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-1 text-sm">
                                        {game &&
                                            line.goals.map((goal) => (
                                                <div key={goal.id}>
                                                    <ItemChip game={game} itemId={goal.item_id} rate={Number(goal.rate)} />
                                                </div>
                                            ))}
                                        {result && (
                                            <div className="text-muted-foreground pt-2 font-mono">
                                                {toMw(result.power)} · {result.steps.length} steps
                                                {result.missing.length > 0 && <span className="text-warn"> · {result.missing.length} imports</span>}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </Link>
                        );
                    })}

                    {canEdit && (
                        <Card className="border-dashed">
                            <CardContent className="py-5">
                                <form
                                    className="space-y-3"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        lineForm.post(`/factories/${factory.id}/lines`);
                                    }}
                                >
                                    <label htmlFor="line-name" className="font-medium">
                                        New production line
                                    </label>
                                    <Input
                                        id="line-name"
                                        value={lineForm.data.name}
                                        onChange={(event) => lineForm.setData('name', event.target.value)}
                                        placeholder="Name"
                                    />
                                    <Button type="submit" disabled={lineForm.processing || !lineForm.data.name}>
                                        Create
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {game && (
                    <PowerPlantsCard key={JSON.stringify(powerPlants)} game={game} factoryId={factory.id} plants={powerPlants} canEdit={canEdit} />
                )}

                <Card>
                    <CardHeader>
                        <CardTitle className="font-display text-xl">Members</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <ul className="space-y-1">
                            {members.map((member) => (
                                <li key={member.id} className="flex items-center gap-2">
                                    {member.name}
                                    <Badge variant="secondary" className="capitalize">
                                        {member.role.replace('_', ' ')}
                                    </Badge>
                                    {!member.accepted && <Badge variant="outline">Invited</Badge>}
                                    {canInvite && member.role !== 'owner' && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => router.delete(`/factories/${factory.id}/members/${member.id}`)}
                                        >
                                            Remove
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {canInvite && (
                            <form
                                className="flex flex-wrap gap-2"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    inviteForm.post(`/factories/${factory.id}/members`, { onSuccess: () => inviteForm.reset('email') });
                                }}
                            >
                                <Input
                                    className="w-64"
                                    type="email"
                                    placeholder="Email of an existing user"
                                    value={inviteForm.data.email}
                                    onChange={(event) => inviteForm.setData('email', event.target.value)}
                                />
                                <select
                                    className="bg-background rounded-md border px-2"
                                    value={inviteForm.data.role}
                                    onChange={(event) => inviteForm.setData('role', event.target.value)}
                                >
                                    <option value="engineer">Engineer</option>
                                    <option value="supervisor">Supervisor</option>
                                    <option value="factory_worker">Factory worker</option>
                                </select>
                                <Button type="submit" disabled={inviteForm.processing}>
                                    Invite
                                </Button>
                                {(inviteForm.errors.email || inviteForm.errors.role) && (
                                    <p className="text-destructive w-full text-sm">{inviteForm.errors.email ?? inviteForm.errors.role}</p>
                                )}
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
