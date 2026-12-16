import { Label, Num } from '@/components/panel';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { GameLookup } from '@/hooks/use-game-data';
import type { LineSummary } from '@/lib/factory-summary';
import { fmt } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { BuiltMeter, BuiltPercent } from './built-meter';
import { LineName } from './line-name';
import { Outputs } from './outputs';

export function LineTable({ game, factoryId, summaries }: { game: GameLookup; factoryId: number; summaries: LineSummary[] }) {
    return (
        <Table>
            <TableCaption className="sr-only">Production lines with their output, power and build progress</TableCaption>
            <TableHeader>
                <TableRow>
                    <TableHead scope="col" className="px-3.5">
                        <Label>Line</Label>
                    </TableHead>
                    <TableHead scope="col" className="px-3.5">
                        <Label>Produces</Label>
                    </TableHead>
                    <TableHead scope="col" className="px-3.5 text-right">
                        <Label>Power</Label>
                    </TableHead>
                    <TableHead scope="col" className="px-3.5">
                        <Label>Built</Label>
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {summaries.map((summary) => (
                    <TableRow key={summary.line.id} className={cn(!summary.line.is_active && 'text-muted-foreground')}>
                        <TableCell className="px-3.5 py-2.5">
                            <Link
                                href={`/factories/${factoryId}/lines/${summary.line.id}`}
                                className="hover:text-ink flex items-center gap-2.5 font-semibold"
                            >
                                <LineName name={summary.line.name} active={summary.line.is_active} className="flex-none" />
                            </Link>
                        </TableCell>
                        <TableCell className="px-3.5">
                            <Outputs game={game} outputs={summary.outputs} limit={6} className="size-5" />
                        </TableCell>
                        <TableCell className="px-3.5 text-right">
                            <Num value={fmt(summary.power)} unit="MW" />
                        </TableCell>
                        <TableCell className="px-3.5">
                            <div className="flex min-w-[120px] items-center gap-2">
                                <div className="flex-1">
                                    <BuiltMeter summary={summary} />
                                </div>
                                <BuiltPercent summary={summary} />
                            </div>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}
