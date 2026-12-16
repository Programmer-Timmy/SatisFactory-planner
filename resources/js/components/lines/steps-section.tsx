import type { LineResult } from '@/calc';
import { RecipeSelect } from '@/components/game/recipe-select';
import { StepsTable } from '@/components/game/steps-table';
import { StepCard } from '@/components/lines/step-card';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import type { Keyed } from '@/lib/lines';
import type { StepRow } from '@/types/models';
import { ChevronsUpDown, LayoutGrid, List, Plus } from 'lucide-react';
import { useState } from 'react';

type Props = {
    game: GameLookup;
    steps: Keyed<StepRow>[];
    results: LineResult['steps'];
    goalItems: Set<number>;
    addedSteps: string[];
    tracking: boolean;
    canEdit: boolean;
    table: boolean;
    onTableChange: (table: boolean) => void;
    onUpdate: (uid: string, patch: Partial<StepRow>) => void;
    onRemove: (uid: string) => void;
    onAdd: (recipeId: number) => void;
};

export function StepsSection({
    game,
    steps,
    results,
    goalItems,
    addedSteps,
    tracking,
    canEdit,
    table,
    onTableChange,
    onUpdate,
    onRemove,
    onAdd,
}: Props) {
    const [allOpen, setAllOpen] = useState({ open: steps.length <= 5, version: 0 });

    return (
        <>
            <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold tracking-[0.06em] uppercase">
                    Production steps{' '}
                    <span className="text-muted-foreground font-sans text-sm font-normal tracking-normal normal-case">({steps.length})</span>
                </h2>
                <div className="flex items-center gap-1">
                    {!table && (
                        <Button
                            variant="ghost"
                            size="sm"
                            data-shortcut="e"
                            onClick={() => setAllOpen((all) => ({ open: !all.open, version: all.version + 1 }))}
                        >
                            <ChevronsUpDown />
                            {allOpen.open ? 'Collapse all' : 'Expand all'}
                        </Button>
                    )}
                    <Button
                        variant={table ? 'ghost' : 'secondary'}
                        size="icon-sm"
                        aria-label="Show as cards"
                        data-shortcut={table ? 'v' : undefined}
                        aria-pressed={!table}
                        onClick={() => onTableChange(false)}
                    >
                        <LayoutGrid />
                    </Button>
                    <Button
                        variant={table ? 'secondary' : 'ghost'}
                        size="icon-sm"
                        aria-label="Show as table"
                        data-shortcut={table ? undefined : 'v'}
                        aria-pressed={table}
                        onClick={() => onTableChange(true)}
                    >
                        <List />
                    </Button>
                </div>
            </div>
            {table ? (
                <StepsTable
                    game={game}
                    steps={steps}
                    results={results}
                    tracking={tracking}
                    canEdit={canEdit}
                    onChange={(index, patch) => onUpdate(steps[index].uid, patch)}
                />
            ) : (
                steps.map((step, index) => (
                    <StepCard
                        key={`${step.uid}:${allOpen.version}`}
                        game={game}
                        step={step}
                        result={results[index]}
                        tracking={tracking}
                        canEdit={canEdit}
                        defaultOpen={allOpen.open || addedSteps.includes(step.uid)}
                        isGoal={results[index].left > 0 && goalItems.has(game.recipe.get(step.recipe_id)?.products[0]?.item_id ?? -1)}
                        onChange={(patch) => onUpdate(step.uid, patch)}
                        onRemove={() => onRemove(step.uid)}
                    />
                ))
            )}
            {canEdit && (
                <RecipeSelect game={game} onSelect={onAdd}>
                    <Button
                        variant="outline"
                        data-shortcut="a"
                        className="text-muted-foreground hover:border-primary hover:text-ink h-11 w-full border-dashed"
                    >
                        <Plus />
                        Add step
                    </Button>
                </RecipeSelect>
            )}
        </>
    );
}
