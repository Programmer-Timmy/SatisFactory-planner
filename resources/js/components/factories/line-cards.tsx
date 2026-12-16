import { Label, Num } from '@/components/panel';
import type { GameLookup } from '@/hooks/use-game-data';
import type { LineSummary } from '@/lib/factory-summary';
import { fmt } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { BuiltMeter, BuiltPercent } from './built-meter';
import { LineName } from './line-name';
import { Outputs } from './outputs';

export function LineCards({ game, factoryId, summaries }: { game: GameLookup; factoryId: number; summaries: LineSummary[] }) {
    return (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3 p-3.5">
            {summaries.map((summary) => (
                <Link key={summary.line.id} href={`/factories/${factoryId}/lines/${summary.line.id}`} className="group">
                    <div
                        className={cn(
                            'bg-card group-hover:border-primary grid h-full gap-3 rounded-sm border p-3 transition-colors',
                            !summary.line.is_active && 'text-muted-foreground',
                        )}
                    >
                        <div className="flex items-center gap-2 font-semibold">
                            <LineName name={summary.line.name} active={summary.line.is_active} />
                        </div>
                        <Outputs game={game} outputs={summary.outputs} limit={4} className={cn('size-7', !summary.line.is_active && 'opacity-50')} />
                        <div className="flex items-center justify-between text-sm">
                            <Label>Power</Label>
                            <Num value={fmt(summary.power)} unit="MW" />
                        </div>
                        <div className="grid gap-1">
                            <div className="flex items-center justify-between text-sm">
                                <Label>Built</Label>
                                <BuiltPercent summary={summary} />
                            </div>
                            <BuiltMeter summary={summary} />
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    );
}
