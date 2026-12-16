import { ItemIcon } from '@/components/game/item-icon';
import { Label, Meter, Num, Panel, PanelHeader } from '@/components/panel';
import type { GameLookup } from '@/hooks/use-game-data';
import type { LineSummary } from '@/lib/factory-summary';
import { Link } from '@inertiajs/react';

export function BuiltPanel({ game, factoryId, summaries }: { game: GameLookup; factoryId: number; summaries: LineSummary[] }) {
    const running = summaries.filter((summary) => summary.line.is_active);
    const total = running.reduce((sum, summary) => sum + summary.steps, 0);
    const built = running.reduce((sum, summary) => sum + summary.built, 0);
    const tested = running.reduce((sum, summary) => sum + summary.tested, 0);
    const todo = running.filter((summary) => summary.built < summary.steps);
    const percent = (n: number) => (total ? (n / total) * 100 : 0);

    return (
        <Panel>
            <PanelHeader title="Built in game" action={<Num value={`${built}/${total}`} unit="steps" />} />
            <div className="grid gap-3 p-3.5">
                {(
                    [
                        ['Built', built, 'primary'],
                        ['Tested', tested, 'good'],
                    ] as const
                ).map(([label, n, tone]) => (
                    <div key={label} className="grid gap-1">
                        <div className="flex items-center justify-between text-sm">
                            <span>{label}</span>
                            <Num value={`${Math.round(percent(n))}%`} />
                        </div>
                        <Meter value={percent(n)} label={label} tone={tone} />
                    </div>
                ))}
            </div>
            {todo.length > 0 && (
                <div className="border-t">
                    <p className="px-3.5 pt-2.5">
                        <Label>Still to build</Label>
                    </p>
                    <ul className="pb-1">
                        {todo.map((summary) => (
                            <li key={summary.line.id}>
                                <Link
                                    href={`/factories/${factoryId}/lines/${summary.line.id}`}
                                    className="hover:bg-muted flex items-center gap-2.5 px-3.5 py-1.5 text-sm"
                                >
                                    {summary.outputs[0] && <ItemIcon game={game} itemId={summary.outputs[0].itemId} className="size-6" />}
                                    <span className="min-w-0 flex-1 truncate">{summary.line.name}</span>
                                    <span className="text-muted-foreground">
                                        {summary.steps - summary.built} of {summary.steps} steps
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Panel>
    );
}
