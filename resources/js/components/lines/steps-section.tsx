import type { LineResult } from '@/calc';
import { RecipeSelect } from '@/components/game/recipe-select';
import { StepsTable } from '@/components/game/steps-table';
import { StepCard } from '@/components/lines/step-card';
import { StepGroup } from '@/components/lines/step-group';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingCount, type Keyed } from '@/lib/lines';
import type { StepRow } from '@/types/models';
import { ChevronsUpDown, LayoutGrid, List, Plus } from 'lucide-react';
import { useRef, useState } from 'react';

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
    const [closedGroups, setClosedGroups] = useState<string[]>([]);
    const openSteps = useRef(new Map<string, boolean>());

    const groups = [...new Set(steps.flatMap((step) => (step.group_name ? [step.group_name] : [])))];
    const sections = steps.reduce<{ name: string | null; indexes: number[] }[]>((list, step, index) => {
        const section = step.group_name ? list.find((item) => item.name === step.group_name) : undefined;
        if (section) section.indexes.push(index);
        else list.push({ name: step.group_name ?? null, indexes: [index] });

        return list;
    }, []);

    const newGroup = (uid: string) => {
        let number = groups.length + 1;
        while (groups.includes(`Group ${number}`)) number++;
        onUpdate(uid, { group_name: `Group ${number}` });
    };

    const renameGroup = (name: string, next: string, indexes: number[]) => {
        const merges = next !== name && groups.includes(next);
        if (merges && !confirm(`Merge ${name} into ${next}?`)) return false;
        if (!merges) setClosedGroups((closed) => closed.map((item) => (item === name ? next : item)));
        indexes.forEach((i) => onUpdate(steps[i].uid, { group_name: next }));

        return true;
    };

    const card = (index: number) => {
        const step = steps[index];

        return (
            <StepCard
                key={`${step.uid}:${allOpen.version}`}
                game={game}
                step={step}
                result={results[index]}
                tracking={tracking}
                canEdit={canEdit}
                defaultOpen={openSteps.current.get(step.uid) ?? (allOpen.open || addedSteps.includes(step.uid))}
                onOpenChange={(open) => openSteps.current.set(step.uid, open)}
                isGoal={results[index].left > 0 && goalItems.has(game.recipe.get(step.recipe_id)?.products[0]?.item_id ?? -1)}
                groups={groups}
                onGroup={(group_name) => onUpdate(step.uid, { group_name })}
                onNewGroup={() => newGroup(step.uid)}
                onChange={(patch) => onUpdate(step.uid, patch)}
                onRemove={() => onRemove(step.uid)}
            />
        );
    };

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
                            onClick={() => {
                                openSteps.current.clear();
                                setAllOpen((all) => ({ open: !all.open, version: all.version + 1 }));
                            }}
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
                sections.map(({ name, indexes }) =>
                    name === null ? (
                        card(indexes[0])
                    ) : (
                        <StepGroup
                            key={`group:${name}`}
                            game={game}
                            name={name}
                            itemIds={[...new Set(indexes.flatMap((i) => game.recipe.get(steps[i].recipe_id)?.products[0]?.item_id ?? []))]}
                            machines={indexes.reduce((sum, i) => sum + buildingCount(results[i].build), 0)}
                            power={indexes.reduce((sum, i) => sum + results[i].power, 0)}
                            open={!closedGroups.includes(name)}
                            canEdit={canEdit}
                            onToggle={() =>
                                setClosedGroups((closed) => (closed.includes(name) ? closed.filter((item) => item !== name) : [...closed, name]))
                            }
                            onRename={(next) => renameGroup(name, next, indexes)}
                        >
                            {indexes.map(card)}
                        </StepGroup>
                    ),
                )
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
