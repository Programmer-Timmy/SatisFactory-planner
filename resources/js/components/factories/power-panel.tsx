import { Hint } from '@/components/hint';
import { Num, Panel, PanelHeader } from '@/components/panel';
import type { GameLookup } from '@/hooks/use-game-data';
import { powerSlices, type LineSummary } from '@/lib/factory-summary';
import { buildingIconUrl, fmt } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PlantRow } from '@/types/models';
import { TriangleAlert } from 'lucide-react';

export function PowerPanel({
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
    const { slices, rest } = powerSlices(summaries);
    const free = Math.max(capacity - used, 0);
    const scale = Math.max(capacity, used) || 1;
    const over = used > capacity + 1e-6;
    const summary = [...slices.map((slice) => `${slice.name} ${fmt(slice.power)} MW`), `Free ${fmt(free)} MW`].join(', ');

    const otherList = (
        <span className="grid min-w-52 gap-1">
            {rest.map((item) => (
                <span key={item.line.id} className="flex justify-between gap-4">
                    <span>{item.line.name}</span>
                    <span className="font-mono">{fmt(item.power)} MW</span>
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
                        <TriangleAlert className="size-4 shrink-0" aria-hidden />
                        Using {fmt(used - capacity)} MW more than the power plants make.
                    </p>
                )}
                <div className="flex h-7 gap-0.5" role="img" aria-label={`Power used per line: ${summary}`}>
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
                                <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: slice.color }} aria-hidden />
                                <span className={cn('min-w-0 flex-1 truncate', slice.key === 'other' && 'cursor-help underline decoration-dotted')}>
                                    {slice.name}
                                </span>
                                <Num value={fmt(slice.power)} unit="MW" />
                            </li>
                        </Hint>
                    ))}
                    <li className="text-muted-foreground flex items-center gap-2">
                        <span className="bg-muted size-2.5 shrink-0 rounded-[2px] border" aria-hidden />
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
