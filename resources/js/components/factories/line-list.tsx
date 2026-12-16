import { Panel, PanelHeader } from '@/components/panel';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import type { LineSummary } from '@/lib/factory-summary';
import { LayoutGrid, List } from 'lucide-react';
import { useState } from 'react';
import { LineCards } from './line-cards';
import { LineTable } from './line-table';

type Layout = 'table' | 'cards';

const layouts = [
    ['cards', 'Show as cards', LayoutGrid],
    ['table', 'Show as table', List],
] as const;

export function LineList({ game, factoryId, summaries }: { game: GameLookup; factoryId: number; summaries: LineSummary[] }) {
    const [layout, setLayout] = useState<Layout>('cards');
    const View = layout === 'cards' ? LineCards : LineTable;

    return (
        <Panel>
            <PanelHeader
                title="Production lines"
                action={
                    <div className="flex items-center gap-1">
                        {layouts.map(([value, label, Icon]) => (
                            <Button
                                key={value}
                                variant={layout === value ? 'secondary' : 'ghost'}
                                size="icon-sm"
                                aria-label={label}
                                aria-pressed={layout === value}
                                onClick={() => setLayout(value)}
                            >
                                <Icon />
                            </Button>
                        ))}
                    </div>
                }
            />
            {summaries.length === 0 && <p className="text-muted-foreground p-3.5">No production lines yet.</p>}
            <View game={game} factoryId={factoryId} summaries={summaries} />
        </Panel>
    );
}
