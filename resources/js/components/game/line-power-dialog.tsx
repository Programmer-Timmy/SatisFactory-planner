import { machinePower } from '@/calc';
import { NumberField } from '@/components/game/number-field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt } from '@/lib/format';
import type { ExtraPowerRow } from '@/types/models';
import { Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';

type Row = ExtraPowerRow & { uid: string };

export function LinePowerDialog({
    game,
    stepRows,
    rows,
    onChange,
    children,
}: {
    game: GameLookup;
    stepRows: { key: string; name: string; building: string; buildingClass: string; count: number; power: number }[];
    rows: Row[];
    onChange: (rows: Row[]) => void;
    children: ReactNode;
}) {
    const consumers = game.data.buildings.filter((building) => building.power_used > 0);
    const rowPower = (row: Row) => row.count * machinePower(game.building.get(row.building_id)?.power_used ?? 0, row.clock_speed);
    const update = (uid: string, patch: Partial<Row>) => onChange(rows.map((row) => (row.uid === uid ? { ...row, ...patch } : row)));
    const stepsPower = stepRows.reduce((sum, row) => sum + row.power, 0);
    const total = stepsPower + rows.reduce((sum, row) => sum + rowPower(row), 0);

    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Power</DialogTitle>
                    <DialogDescription>
                        Production steps are counted automatically. Add other machines of this line here, like storage or a train station.
                    </DialogDescription>
                </DialogHeader>
                <div className="max-h-60 overflow-auto border-b pb-2">
                    <div className="text-muted-foreground mb-1 flex justify-between text-xs tracking-wider uppercase">
                        <span>Production steps</span>
                        <span className="font-mono">{fmt(stepsPower)} MW</span>
                    </div>
                    {stepRows.length === 0 && <p className="text-muted-foreground text-sm">No production steps yet.</p>}
                    {stepRows.map((row) => (
                        <div key={row.key} className="flex items-center justify-between gap-3 py-0.5 text-sm">
                            <span className="flex min-w-0 items-center gap-2">
                                <img loading="lazy" src={buildingIconUrl(row.buildingClass)} alt="" className="size-7 shrink-0" />
                                <span className="truncate">
                                    {row.name}{' '}
                                    <span className="text-muted-foreground">
                                        · {row.count} × {row.building}
                                    </span>
                                </span>
                            </span>
                            <span className="font-mono whitespace-nowrap">{fmt(row.power)} MW</span>
                        </div>
                    ))}
                </div>
                {rows.map((row) => (
                    <div key={row.uid} className="flex flex-wrap items-center gap-2">
                        <img
                            loading="lazy"
                            src={buildingIconUrl(game.building.get(row.building_id)?.class_name ?? '')}
                            alt=""
                            className="size-8 shrink-0"
                        />
                        <select
                            className="bg-card h-9 min-w-44 flex-1 rounded-sm border px-2 text-sm"
                            aria-label="Building"
                            value={row.building_id}
                            onChange={(event) => update(row.uid, { building_id: Number(event.target.value) })}
                        >
                            {consumers.map((building) => (
                                <option key={building.id} value={building.id}>
                                    {building.name}
                                </option>
                            ))}
                        </select>
                        <div className="w-24">
                            <NumberField
                                value={row.count}
                                onChange={(count) => update(row.uid, { count: Math.floor(count) })}
                                min={1}
                                suffix="×"
                                label="Count"
                            />
                        </div>
                        <div className="w-32">
                            <NumberField
                                value={row.clock_speed}
                                onChange={(clock_speed) => update(row.uid, { clock_speed })}
                                min={1}
                                max={250}
                                suffix="% clock"
                                label="Clock speed"
                            />
                        </div>
                        <span className="w-20 text-right font-mono text-sm">{fmt(rowPower(row))} MW</span>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Remove"
                            onClick={() => onChange(rows.filter((other) => other.uid !== row.uid))}
                        >
                            <Trash2 />
                        </Button>
                    </div>
                ))}
                <Button
                    variant="outline"
                    className="border-dashed"
                    onClick={() => onChange([...rows, { uid: `extra-${Date.now()}`, building_id: consumers[0].id, count: 1, clock_speed: 100 }])}
                >
                    <Plus /> Add machines
                </Button>
                <div className="flex justify-between border-t pt-2 font-semibold">
                    <span>Total</span>
                    <span className="font-mono">{fmt(total)} MW</span>
                </div>
            </DialogContent>
        </Dialog>
    );
}
