import { calculateLine, powerProduction } from '@/calc';
import { Label, Members, Meter, Num, Panel, RolePill } from '@/components/panel';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useGameData, type GameLookup } from '@/hooks/use-game-data';
import AppLayout from '@/layouts/app-layout';
import { fmt, iconUrl, roleLabel, timeAgo } from '@/lib/format';
import { toCalcLine, toPowerPlants } from '@/lib/lines';
import type { LineData, PlantRow } from '@/types/models';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';

interface FactorySummary {
    id: number;
    name: string;
    role: string;
    shared_by: string | null;
    edited_at: string;
    members: string[];
    power_plants: PlantRow[];
    lines: LineData[];
}

interface Props {
    factories: FactorySummary[];
    hidden: { id: number; name: string }[];
    invites: { id: number; name: string; role: string; invited_by: string | null }[];
}

function FactoryCard({ factory, game }: { factory: FactorySummary; game: GameLookup | null }) {
    const running = factory.lines.filter((line) => line.is_active);
    const used = game ? running.reduce((sum, line) => sum + calculateLine(toCalcLine(line), game.data).power, 0) : 0;
    const max = game ? powerProduction(toPowerPlants(factory.power_plants), game.data) : 0;
    const percent = max > 0 ? (used / max) * 100 : used > 0 ? 100 : 0;
    const warn = percent >= 90;
    const outputs = [...new Set(running.flatMap((line) => line.goals.map((goal) => goal.item_id)))].slice(0, 6);
    const sub = `${factory.lines.length} production lines, ${running.length} running${factory.shared_by && factory.role !== 'owner' ? `, shared by ${factory.shared_by}` : ''}`;

    return (
        <Link href={`/factories/${factory.id}`} className="group">
            <Panel className="group-hover:border-primary h-full transition-colors">
                <CardContent className="grid gap-3.5 p-3.5">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h2 className="font-display text-[1.35rem] leading-tight font-semibold">{factory.name}</h2>
                            <p className="text-muted-foreground">{sub}</p>
                        </div>
                        <RolePill>{roleLabel(factory.role)}</RolePill>
                    </div>
                    <div className="flex min-h-[34px] gap-1.5">
                        {game &&
                            outputs.flatMap((itemId) => {
                                const item = game.item.get(itemId);

                                return item ? (
                                    <img
                                        loading="lazy"
                                        key={itemId}
                                        src={iconUrl(item.class_name)}
                                        alt={item.name}
                                        className="bg-muted size-[34px] border p-[3px]"
                                    />
                                ) : (
                                    []
                                );
                            })}
                    </div>
                    <div className="grid gap-1">
                        <div className="flex items-center justify-between text-sm">
                            <Label>Power</Label>
                            <span className="flex items-center gap-2">
                                {warn && (
                                    <Badge variant="outline" className="border-warn/40 bg-warn/10 text-warn rounded-full">
                                        {Math.round(percent)}% used
                                    </Badge>
                                )}
                                <Num value={fmt(used)} unit={`/ ${fmt(max)} MW`} />
                            </span>
                        </div>
                        <Meter value={percent} label={`Power used in ${factory.name}`} tone={warn ? 'warn' : 'good'} />
                    </div>
                </CardContent>
                <CardFooter className="text-muted-foreground justify-between border-t px-3.5 py-2.5 text-sm [.border-t]:pt-2.5">
                    <Members names={factory.members} />
                    <span>Edited {timeAgo(factory.edited_at)}</span>
                </CardFooter>
            </Panel>
        </Link>
    );
}

function NewFactory({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ name: '' });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New factory</DialogTitle>
                </DialogHeader>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post('/factories');
                    }}
                >
                    <Input
                        autoFocus
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                        placeholder="Name"
                        aria-label="Factory name"
                    />
                    {form.errors.name && <p className="text-destructive text-sm">{form.errors.name}</p>}
                    <Button type="submit" disabled={form.processing || !form.data.name}>
                        Create
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function Index({ factories, hidden, invites }: Props) {
    const { game, error } = useGameData();
    const [busy, setBusy] = useState(false);
    const once = { onStart: () => setBusy(true), onFinish: () => setBusy(false) };

    return (
        <AppLayout>
            <Head title="Factories" />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">Factories</h1>
                        <p className="text-muted-foreground">Each factory holds the production lines and power plants of one playthrough.</p>
                    </div>
                    <NewFactory>
                        <Button>
                            <Plus />
                            New factory
                        </Button>
                    </NewFactory>
                </div>

                {error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {invites.map((invite) => (
                    <Panel key={invite.id} className="border-l-secondary mb-4 flex-row flex-wrap items-center gap-3 border-l-[3px] px-3.5 py-2.5">
                        <Avatar className="size-[30px]">
                            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                                {(invite.invited_by ?? '?').charAt(0).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <p className="min-w-[200px] flex-1">
                            <b>{invite.invited_by ?? 'Someone'}</b> invited you to <b>{invite.name}</b> as{' '}
                            <RolePill>{roleLabel(invite.role)}</RolePill>
                        </p>
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                disabled={busy}
                                aria-label={`Accept invite to ${invite.name}`}
                                onClick={() => router.post(`/invites/${invite.id}`, {}, once)}
                            >
                                Accept
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                aria-label={`Decline invite to ${invite.name}`}
                                onClick={() => router.delete(`/invites/${invite.id}`, once)}
                            >
                                Decline
                            </Button>
                        </div>
                    </Panel>
                ))}

                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-4">
                    {factories.map((factory) => (
                        <FactoryCard key={factory.id} factory={factory} game={game} />
                    ))}
                    <NewFactory>
                        <button className="text-muted-foreground hover:border-primary hover:text-ink grid min-h-[120px] cursor-pointer place-content-center justify-items-center gap-1.5 rounded-sm border border-dashed font-semibold sm:min-h-[200px]">
                            <Plus className="size-5" />
                            New factory
                        </button>
                    </NewFactory>
                </div>

                {hidden.length > 0 && (
                    <div className="mt-8">
                        <Label>Hidden factories</Label>
                        <ul className="mt-2 grid gap-2">
                            {hidden.map((factory) => (
                                <li key={factory.id} className="flex items-center gap-3">
                                    <Link href={`/factories/${factory.id}`} className="hover:underline">
                                        {factory.name}
                                    </Link>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        aria-label={`Show ${factory.name}`}
                                        onClick={() =>
                                            router.patch(`/factories/${factory.id}/visibility`, { hidden: false }, { preserveScroll: true })
                                        }
                                    >
                                        Show
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
