import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl } from '@/lib/format';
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

    return (
        <div className="space-y-2">
            {rows.map((row, index) => (
                <div key={row.id ?? `new-${index}`} className="flex flex-wrap items-center gap-2">
                    <img
                        loading="lazy"
                        src={buildingIconUrl(game.building.get(row.building_id)?.class_name ?? '')}
                        alt=""
                        className="size-8 shrink-0"
                    />
                    <select
                        disabled={!canEdit}
                        className="bg-background h-9 min-w-48 rounded-md border px-2"
                        value={row.building_id}
                        onChange={(event) => update(index, { building_id: Number(event.target.value) })}
                    >
                        {generators.map((building) => (
                            <option key={building.id} value={building.id}>
                                {building.name}
                            </option>
                        ))}
                    </select>
                    <Input
                        disabled={!canEdit}
                        className="w-20"
                        type="number"
                        min={1}
                        value={row.count}
                        onChange={(event) => update(index, { count: Math.max(1, Math.floor(Number(event.target.value))) })}
                    />
                    <span className="text-muted-foreground text-sm">x</span>
                    <Input
                        disabled={!canEdit}
                        className="w-20"
                        type="number"
                        min={1}
                        max={250}
                        step="any"
                        value={row.clock_speed}
                        onChange={(event) => update(index, { clock_speed: Math.min(Math.max(Number(event.target.value), 1), 250) })}
                    />
                    <span className="text-muted-foreground text-sm">% clock</span>
                    {canEdit && (
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Remove power plant"
                            onClick={() => setRows(rows.filter((_, i) => i !== index))}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    )}
                </div>
            ))}
            {canEdit && (
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRows([...rows, { building_id: generators[0].id, count: 1, clock_speed: 100 }])}
                    >
                        <Plus className="size-4" /> Add power plant
                    </Button>
                    <Button
                        size="sm"
                        disabled={!dirty}
                        onClick={() => router.put(`/factories/${factoryId}/power-plants`, { plants: rows }, { preserveScroll: true })}
                    >
                        Save
                    </Button>
                </div>
            )}
        </div>
    );
}
