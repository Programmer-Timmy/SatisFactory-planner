import { powerProduction } from '@/calc';
import { BuildingSelect } from '@/components/game/building-select';
import { NumberField } from '@/components/game/number-field';
import { Hint } from '@/components/hint';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import { toPowerPlants } from '@/lib/lines';
import type { PlantRow } from '@/types/models';
import { router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

export function PowerPlantsEditor({
    game,
    factoryId,
    plants,
    canEdit,
}: {
    game: GameLookup;
    factoryId: number;
    plants: PlantRow[];
    canEdit: boolean;
}) {
    const generators = game.data.buildings.filter((building) => building.power_generation > 0);
    const [rows, setRows] = useState<PlantRow[]>(plants.map((plant) => ({ ...plant, clock_speed: Number(plant.clock_speed) })));
    const dirty = JSON.stringify(rows) !== JSON.stringify(plants.map((plant) => ({ ...plant, clock_speed: Number(plant.clock_speed) })));
    const update = (index: number, patch: Partial<PlantRow>) => setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
    const total = powerProduction(toPowerPlants(rows), game.data);
    const rowPower = (row: PlantRow) => (game.building.get(row.building_id)?.power_generation ?? 0) * row.count * (Number(row.clock_speed) / 100);
    const sum = rows.reduce((value, row) => value + rowPower(row), 0);

    return (
        <>
            <div className="grid max-h-[60vh] gap-2 overflow-auto">
                {rows.length === 0 && <p className="text-muted-foreground text-sm">No power plants yet.</p>}
                {rows.map((row, index) => (
                    <div key={row.id ?? `new-${index}`} className="flex flex-wrap items-center gap-2">
                        <BuildingSelect
                            disabled={!canEdit}
                            className="min-w-48 flex-1"
                            buildings={generators}
                            label={`Power plant, row ${index + 1}`}
                            value={row.building_id}
                            onChange={(building_id) =>
                                update(index, { building_id, ...(game.building.get(building_id)?.can_overclock === false && { clock_speed: 100 }) })
                            }
                        />
                        <div className="w-24">
                            <NumberField
                                value={row.count}
                                onChange={(count) => update(index, { count: Math.max(1, Math.floor(count)) })}
                                min={1}
                                step={1}
                                suffix="×"
                                label={`Count, row ${index + 1}`}
                                disabled={!canEdit}
                            />
                        </div>
                        {game.building.get(row.building_id)?.class_name === 'Build_AlienPowerBuilding_C' ? (
                            <Hint label="Fueled with Alien Power Matrix: +30% instead of +10%">
                                <label className="flex h-9 w-32 items-center gap-2 text-sm">
                                    <Switch
                                        disabled={!canEdit}
                                        checked={row.fueled ?? false}
                                        onCheckedChange={(fueled) => update(index, { fueled })}
                                    />
                                    Matrix
                                </label>
                            </Hint>
                        ) : (
                            <div className="w-32">
                                {game.building.get(row.building_id)?.can_overclock !== false && (
                                    <NumberField
                                        value={Number(row.clock_speed)}
                                        onChange={(clock_speed) => update(index, { clock_speed })}
                                        min={1}
                                        max={250}
                                        suffix="%"
                                        label={`Clock speed, row ${index + 1}`}
                                        disabled={!canEdit}
                                    />
                                )}
                            </div>
                        )}
                        <span className="w-24 text-right font-mono text-sm">{fmt(rowPower(row))} MW</span>
                        {canEdit && (
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Remove power plant, row ${index + 1}`}
                                onClick={() => setRows(rows.filter((_, i) => i !== index))}
                            >
                                <Trash2 />
                            </Button>
                        )}
                    </div>
                ))}
            </div>
            {canEdit && (
                <Button
                    variant="outline"
                    className="border-dashed"
                    onClick={() => setRows([...rows, { building_id: generators[0].id, count: 1, clock_speed: 100 }])}
                >
                    <Plus /> Add power plant
                </Button>
            )}
            <div className="flex items-center justify-between gap-3 border-t pt-3">
                <span className="font-semibold">
                    Total <span className="font-mono">{fmt(total)} MW</span>
                    {total > sum + 1e-6 && (
                        <small className="text-muted-foreground block font-normal">includes +{fmt((total / sum - 1) * 100)}% from augmenters</small>
                    )}
                </span>
                {canEdit && (
                    <Button
                        disabled={!dirty}
                        onClick={() => router.put(`/factories/${factoryId}/power-plants`, { plants: rows }, { preserveScroll: true })}
                    >
                        Save
                    </Button>
                )}
            </div>
        </>
    );
}
