import { extractionRate, extractorsFor, hasPurity, machinePower, WELL } from '@/calc';
import { BuildingSelect } from '@/components/game/building-select';
import { NumberField } from '@/components/game/number-field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import type { ExtractorRow } from '@/types/models';
import { Plus, X } from 'lucide-react';
import type { ReactNode } from 'react';

type Row = ExtractorRow & { uid: string };

const PURITIES = ['impure', 'normal', 'pure'] as const;

export function ExtractorDialog({
    game,
    itemId,
    need,
    rows,
    onChange,
    children,
}: {
    game: GameLookup;
    itemId: number;
    need: number;
    rows: Row[];
    onChange: (rows: Row[]) => void;
    children: ReactNode;
}) {
    const item = game.item.get(itemId);
    const extractors = extractorsFor(game.data, itemId);
    const fromWell = extractors.some((building) => WELL.test(building.class_name));
    const fallback = extractors.filter((building) => !WELL.test(building.class_name)).at(-1) ?? extractors[0];
    const output = (row: Row) => {
        const building = game.building.get(row.building_id);

        return building ? row.count * extractionRate(building, row.purity, row.clock_speed) : 0;
    };
    const power = (row: Row) => row.count * machinePower(game.building.get(row.building_id)?.power_used ?? 0, row.clock_speed);
    const update = (uid: string, patch: Partial<Row>) => onChange(rows.map((row) => (row.uid === uid ? { ...row, ...patch } : row)));
    const total = rows.reduce((sum, row) => sum + output(row), 0);
    const difference = total - need;

    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Mine {item?.name}</DialogTitle>
                    <DialogDescription>
                        {fmt(need)}/min needed. Every node has one extractor. What the line does not need becomes left over.
                        {fromWell && ' A resource well needs one Pressurizer and an extractor on each of its nodes. Give them the same clock speed.'}
                    </DialogDescription>
                </DialogHeader>
                {rows.length === 0 && <p className="text-muted-foreground text-sm">No nodes yet. Add a group of nodes.</p>}
                {rows.map((row, index) => {
                    const building = game.building.get(row.building_id);
                    const purity = building ? hasPurity(building) : false;
                    const unit = building?.class_name === 'Build_FrackingSmasher_C' ? 'wells' : 'nodes';

                    return (
                        <div
                            key={row.uid}
                            className="grid grid-cols-2 items-end gap-2 border-b pb-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_6rem_7rem_auto]"
                        >
                            {purity && (
                                <Select value={row.purity} onValueChange={(purity) => update(row.uid, { purity: purity as Row['purity'] })}>
                                    <SelectTrigger aria-label={`Purity, group ${index + 1}`} className="h-9 rounded-sm capitalize">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {PURITIES.map((purity) => (
                                            <SelectItem key={purity} value={purity} className="capitalize">
                                                {purity}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                            <BuildingSelect
                                buildings={extractors}
                                value={row.building_id}
                                onChange={(building_id) => update(row.uid, { building_id })}
                                label={`Extractor, group ${index + 1}`}
                                className={purity ? undefined : 'col-span-2 sm:col-span-1 sm:col-start-1 sm:col-end-3'}
                            />
                            <NumberField
                                value={row.count}
                                onChange={(count) => update(row.uid, { count: Math.floor(count) })}
                                min={1}
                                max={100000}
                                suffix={unit}
                                label={`${unit === 'wells' ? 'Wells' : 'Nodes'}, group ${index + 1}`}
                            />
                            <NumberField
                                value={row.clock_speed}
                                onChange={(clock_speed) => update(row.uid, { clock_speed })}
                                min={1}
                                max={250}
                                suffix="%"
                                label={`Clock speed, group ${index + 1}`}
                            />
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Remove group ${index + 1}`}
                                className="text-muted-foreground"
                                onClick={() => onChange(rows.filter((other) => other.uid !== row.uid))}
                            >
                                <X />
                            </Button>
                            <span className="text-muted-foreground col-span-full font-mono text-sm">
                                {fmt(output(row))}/min · {fmt(power(row))} MW
                            </span>
                        </div>
                    );
                })}
                <Button
                    variant="outline"
                    className="border-dashed"
                    disabled={extractors.length === 0}
                    onClick={() =>
                        onChange([
                            ...rows,
                            {
                                uid: `extractor-${Date.now()}`,
                                item_id: itemId,
                                building_id: fallback.id,
                                purity: 'normal',
                                count: 1,
                                clock_speed: 250,
                            },
                        ])
                    }
                >
                    <Plus /> Group of nodes
                </Button>
                <div className="grid gap-1 border-t pt-3 text-sm">
                    <div className="flex justify-between">
                        <span>Output</span>
                        <span className="font-mono">
                            {fmt(total)}/min of {fmt(need)}/min
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span>Power</span>
                        <span className="font-mono">{fmt(rows.reduce((sum, row) => sum + power(row), 0))} MW</span>
                    </div>
                    {rows.length > 0 && (
                        <div className="flex justify-between">
                            <span>Status</span>
                            {difference < -1e-6 ? (
                                <span className="text-warn">Still external: {fmt(-difference)}/min</span>
                            ) : (
                                <span className="text-good">{difference > 1e-6 ? `Left over: ${fmt(difference)}/min` : 'Exactly covered'}</span>
                            )}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
