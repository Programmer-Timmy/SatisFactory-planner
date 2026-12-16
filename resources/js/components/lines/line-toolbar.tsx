import type { LineResult } from '@/calc';
import { LineDiagram } from '@/components/game/line-diagram';
import { ShortcutsDialog } from '@/components/game/shortcuts-dialog';
import { Hint } from '@/components/hint';
import { LineMenu } from '@/components/lines/line-menu';
import { LinePowerButton } from '@/components/lines/line-power-button';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import type { SaveState } from '@/hooks/use-line-save';
import type { Keyed } from '@/lib/lines';
import type { ExtraPowerRow, ExtractorRow, LineData, StepRow } from '@/types/models';
import { Link } from '@inertiajs/react';
import { Check, Network, Redo2, Undo2 } from 'lucide-react';
import type { ComponentProps } from 'react';

type Props = {
    game: GameLookup | null;
    result: LineResult | null;
    steps: Keyed<StepRow>[];
    extractors: Keyed<ExtractorRow>[];
    extraPower: Keyed<ExtraPowerRow>[];
    otherLines: LineData[];
    canEdit: boolean;
    demo: boolean;
    signedIn: boolean;
    state: SaveState;
    history: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
    tracking: boolean;
    isActive: boolean;
    onSave: () => void;
    onTrackingChange: (tracking: boolean) => void;
    onTrack: (recipeId: number, patch: Partial<StepRow>) => void;
    onExtraPowerChange: (rows: Keyed<ExtraPowerRow>[]) => void;
    menu: Pick<ComponentProps<typeof LineMenu>, 'onExport' | 'onImport' | 'onToggleActive' | 'onDelete'>;
};

export function LineToolbar({
    game,
    result,
    steps,
    extractors,
    extraPower,
    otherLines,
    canEdit,
    demo,
    signedIn,
    state,
    history,
    tracking,
    isActive,
    onSave,
    onTrackingChange,
    onTrack,
    onExtraPowerChange,
    menu,
}: Props) {
    const builtCount = steps.filter((step) => step.is_built).length;

    return (
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {canEdit && (
                <>
                    <Hint label="Undo (Ctrl+Z)">
                        <Button variant="outline" size="icon" aria-label="Undo" onClick={history.undo} disabled={!history.canUndo}>
                            <Undo2 />
                        </Button>
                    </Hint>
                    <Hint label="Redo (Ctrl+Shift+Z)">
                        <Button variant="outline" size="icon" aria-label="Redo" onClick={history.redo} disabled={!history.canRedo}>
                            <Redo2 />
                        </Button>
                    </Hint>
                    {demo ? (
                        <Button asChild className="flex-1 sm:flex-none">
                            {signedIn ? (
                                <Link href={route('factories.index')}>Open your factories</Link>
                            ) : (
                                <Link href={route('register')}>Create an account</Link>
                            )}
                        </Button>
                    ) : (
                        <Button onClick={onSave} disabled={state === 'saved' || state === 'saving'} className="flex-1 sm:flex-none">
                            Save
                        </Button>
                    )}
                </>
            )}
            <Button
                variant={tracking ? 'secondary' : 'outline'}
                data-shortcut="t"
                aria-pressed={tracking}
                onClick={() => onTrackingChange(!tracking)}
                className="flex-1 sm:flex-none"
            >
                <Check />
                <span>
                    Track<span className="hidden sm:inline"> building</span>
                </span>
                <span className="font-mono opacity-70">
                    {builtCount}/{steps.length}
                </span>
            </Button>
            {game && result && (
                <>
                    <LineDiagram
                        game={game}
                        steps={steps}
                        result={result}
                        extractors={extractors}
                        lines={otherLines}
                        canEdit={canEdit}
                        onTrack={onTrack}
                    >
                        <Button variant="outline" data-shortcut="d" className="flex-1 sm:flex-none">
                            <Network />
                            <span className="sr-only sm:not-sr-only">Diagram</span>
                        </Button>
                    </LineDiagram>
                    <LinePowerButton
                        game={game}
                        result={result}
                        steps={steps}
                        extractors={extractors}
                        extraPower={extraPower}
                        canEdit={canEdit}
                        onChange={onExtraPowerChange}
                    />
                </>
            )}
            <ShortcutsDialog canEdit={canEdit} demo={demo} />
            <LineMenu ready={!!game} canEdit={canEdit} demo={demo} isActive={isActive} {...menu} />
        </div>
    );
}
