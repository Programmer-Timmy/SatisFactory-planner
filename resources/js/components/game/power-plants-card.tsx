import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { GameLookup } from '@/hooks/use-game-data';
import type { PlantRow } from '@/types/models';
import { router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

export function PowerPlantsCard({ game, factoryId, plants, canEdit }: { game: GameLookup; factoryId: number; plants: PlantRow[]; canEdit: boolean }) {
    const generators = game.data.buildings.filter((building) => building.power_generation > 0);
    const [rows, setRows] = useState<PlantRow[]>(plants.map((plant) => ({ ...plant, clock_speed: Number(plant.clock_speed) })));
    const dirty = JSON.stringify(rows) !== JSON.stringify(plants.map((plant) => ({ ...plant, clock_speed: Number(plant.clock_speed) })));
    const update = (index: number, patch: Partial<PlantRow>) => setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-display text-xl">Power plants</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                {rows.map((row, index) => (
                    <div key={row.id ?? `new-${index}`} className="flex flex-wrap items-center gap-2">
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
                            onChange={(event) => update(index, { count: Number(event.target.value) })}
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
                            onChange={(event) => update(index, { clock_speed: Number(event.target.value) })}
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
            </CardContent>
        </Card>
    );
}
