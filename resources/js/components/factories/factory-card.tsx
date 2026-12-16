import { calculateLine, powerProduction } from '@/calc';
import { ItemIcon } from '@/components/game/item-icon';
import { Label, Members, Meter, Num, Panel, RolePill } from '@/components/panel';
import { Badge } from '@/components/ui/badge';
import { CardContent, CardFooter } from '@/components/ui/card';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt, roleLabel, timeAgo } from '@/lib/format';
import { toCalcLine, toPowerPlants } from '@/lib/lines';
import type { LineData, PlantRow } from '@/types/models';
import { Link } from '@inertiajs/react';

export interface FactorySummary {
    id: number;
    name: string;
    role: string;
    shared_by: string | null;
    edited_at: string;
    members: string[];
    power_plants: PlantRow[];
    lines: LineData[];
}

export function FactoryCard({ factory, game }: { factory: FactorySummary; game: GameLookup | null }) {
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
                            outputs.map((itemId) => (
                                <ItemIcon key={itemId} game={game} itemId={itemId} className="bg-muted size-[34px] border p-[3px]" />
                            ))}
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
