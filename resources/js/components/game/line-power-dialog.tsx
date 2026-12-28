import { machinePower } from '@/calc';
import { BuildingSelect } from '@/components/game/building-select';
import { NumberField } from '@/components/game/number-field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt } from '@/lib/format';
import { keyed } from '@/lib/lines';
import type { ExtraPowerRow } from '@/types/models';
import { Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';

type Row = ExtraPowerRow & { uid: string };

export function LinePowerDialog({
    game,
    stepRows,
    rows,
    onChange,
    canEdit,
    children,
}: {
    game: GameLookup;
    stepRows: { key: string; name: string; building: string; buildingClass: string; count: number; power: number }[];
    rows: Row[];
    onChange: (rows: Row[]) => void;
    canEdit: boolean;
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
                <fieldset disabled={!canEdit} className="contents">
                    {rows.map((row, index) => (
                        <div key={row.uid} className="flex flex-wrap items-center gap-2">
                            <BuildingSelect
                                className="min-w-44 flex-1"
                                buildings={consumers}
                                value={row.building_id}
                                onChange={(building_id) =>
                                    update(row.uid, {
                                        building_id,
                                        ...(game.building.get(building_id)?.can_overclock === false && { clock_speed: 100 }),
                                    })
                                }
                                label={`Machine, row ${index + 1}`}
                            />
                            <div className="w-24">
                                <NumberField
                                    value={row.count}
                                    onChange={(count) => update(row.uid, { count: Math.floor(count) })}
                                    min={1}
                                    step={1}
                                    suffix="×"
                                    label={`Count, row ${index + 1}`}
                                />
                            </div>
                            <div className="w-32">
                                {game.building.get(row.building_id)?.can_overclock !== false && (
                                    <NumberField
                                        value={row.clock_speed}
                                        onChange={(clock_speed) => update(row.uid, { clock_speed })}
                                        min={1}
                                        max={250}
                                        suffix="%"
                                        label={`Clock speed, row ${index + 1}`}
                                    />
                                )}
                            </div>
                            <span className="w-20 text-right font-mono text-sm">{fmt(rowPower(row))} MW</span>
                            {canEdit && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Remove row ${index + 1}`}
                                    onClick={() => onChange(rows.filter((other) => other.uid !== row.uid))}
                                >
                                    <Trash2 />
                                </Button>
                            )}
                        </div>
                    ))}
                    {canEdit && (
                        <Button
                            variant="outline"
                            className="border-dashed"
                            onClick={() =>
                                onChange([...rows, ...keyed<ExtraPowerRow>([{ building_id: consumers[0].id, count: 1, clock_speed: 100 }])])
                            }
                        >
                            <Plus /> Add machines
                        </Button>
                    )}
                </fieldset>
                <div className="flex justify-between border-t pt-2 font-semibold">
                    <span>Total</span>
                    <span className="font-mono">{fmt(total)} MW</span>
                </div>
            </DialogContent>
        </Dialog>
    );
}
