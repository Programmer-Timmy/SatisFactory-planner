import { NumberField } from '@/components/game/number-field';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { fmt } from '@/lib/format';
import type { ImportRow } from '@/types/models';
import type { ReactNode } from 'react';

export type ImportSource = { id: number; name: string; free: number };

export function ImportDialog({
    itemId,
    itemName,
    need,
    sources,
    rows,
    onChange,
    children,
}: {
    itemId: number;
    itemName: string;
    need: number;
    sources: ImportSource[];
    rows: ImportRow[];
    onChange: (rows: ImportRow[]) => void;
    children: ReactNode;
}) {
    const taken = rows.reduce((sum, row) => sum + Number(row.rate), 0);
    const set = (source: ImportSource, rate: number) => {
        const rest = rows.filter((row) => row.exporting_line_id !== source.id);
        onChange(rate > 0 ? [...rest, { exporting_line_id: source.id, item_id: itemId, rate }] : rest);
    };

    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Take {itemName} from other lines</DialogTitle>
                    <DialogDescription>
                        {fmt(need)}/min needed, {fmt(taken)}/min taken. The free amount is what a line exports minus what other lines already take.
                    </DialogDescription>
                </DialogHeader>
                {sources.map((source) => (
                    <div key={source.id} className="flex items-center gap-3">
                        <span className="min-w-0 flex-1">
                            <b className="block truncate">{source.name}</b>
                            <small className="text-muted-foreground">{fmt(source.free)}/min free</small>
                        </span>
                        <div className="w-32">
                            <NumberField
                                value={Number(rows.find((row) => row.exporting_line_id === source.id)?.rate ?? 0)}
                                onChange={(rate) => set(source, rate)}
                                max={source.free}
                                suffix="/min"
                                label={`Amount from ${source.name}`}
                            />
                        </div>
                    </div>
                ))}
            </DialogContent>
        </Dialog>
    );
}
