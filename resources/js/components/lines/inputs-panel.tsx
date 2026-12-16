import { InputRow } from '@/components/lines/input-row';
import { Panel, PanelHeader } from '@/components/panel';
import { Switch } from '@/components/ui/switch';
import type { GameLookup } from '@/hooks/use-game-data';
import type { Keyed } from '@/lib/lines';
import type { ExtractorRow, ImportRow, LineData } from '@/types/models';
import { Fragment, useState } from 'react';

type Input = { need: { itemId: number; rate: number }; open: boolean; shortfall: number; over: boolean };

type Props = {
    game: GameLookup;
    inputs: Input[];
    needCount: number;
    canEdit: boolean;
    otherLines: LineData[];
    available: Map<string, number>;
    imports: ImportRow[];
    extractors: Keyed<ExtractorRow>[];
    onImportsChange: (itemId: number, next: ImportRow[]) => void;
    onExtractorsChange: (itemId: number, next: Keyed<ExtractorRow>[]) => void;
    onProduce: (recipeId: number, itemId: number, rate: number) => void;
};

export function InputsPanel({
    game,
    inputs,
    needCount,
    canEdit,
    otherLines,
    available,
    imports,
    extractors,
    onImportsChange,
    onExtractorsChange,
    onProduce,
}: Props) {
    const [onlyOpen, setOnlyOpen] = useState(false);
    const [expanded, setExpanded] = useState<number[]>([]);

    const keepShown = (itemId: number) => setExpanded((all) => (all.includes(itemId) ? all : [...all, itemId]));
    const toggle = (itemId: number) => setExpanded((all) => (all.includes(itemId) ? all.filter((id) => id !== itemId) : [...all, itemId]));
    const openCount = inputs.filter((input) => input.open).length;
    const shownInputs = onlyOpen ? inputs.filter((input) => input.open || expanded.includes(input.need.itemId)) : inputs;
    const grouped = !onlyOpen && openCount > 0 && openCount < inputs.length;

    return (
        <Panel>
            <PanelHeader
                title="Inputs"
                action={
                    <label className="text-muted-foreground flex items-center gap-2 text-sm">
                        {openCount}/{needCount} open
                        <Switch checked={onlyOpen} onCheckedChange={setOnlyOpen} aria-label="Only open inputs" />
                    </label>
                }
            />
            <ul>
                {shownInputs.length === 0 && (
                    <li className="text-muted-foreground px-3.5 py-2.5">{needCount === 0 ? 'Nothing to import.' : 'All inputs are covered.'}</li>
                )}
                {shownInputs.map((input, index) => {
                    const { need } = input;

                    return (
                        <Fragment key={need.itemId}>
                            {grouped && (index === 0 || index === openCount) && (
                                <li className="bg-muted text-muted-foreground border-b px-3.5 py-1.5 text-xs tracking-wide uppercase">
                                    {index === 0 ? `Open (${openCount})` : `Covered (${inputs.length - openCount})`}
                                </li>
                            )}
                            <InputRow
                                game={game}
                                need={need}
                                open={input.open}
                                shortfall={input.shortfall}
                                over={input.over}
                                shown={input.open || expanded.includes(need.itemId)}
                                canEdit={canEdit}
                                otherLines={otherLines}
                                available={available}
                                imports={imports.filter((row) => row.item_id === need.itemId)}
                                mined={extractors.filter((row) => row.item_id === need.itemId)}
                                onToggle={() => toggle(need.itemId)}
                                onImportsChange={(next) => {
                                    keepShown(need.itemId);
                                    onImportsChange(need.itemId, next);
                                }}
                                onExtractorsChange={(next) => {
                                    keepShown(need.itemId);
                                    onExtractorsChange(need.itemId, next);
                                }}
                                onProduce={(recipeId, rate) => onProduce(recipeId, need.itemId, rate)}
                            />
                        </Fragment>
                    );
                })}
            </ul>
        </Panel>
    );
}
