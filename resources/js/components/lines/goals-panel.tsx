import { ItemIcon } from '@/components/game/item-icon';
import { ItemSelect } from '@/components/game/item-select';
import { Hint } from '@/components/hint';
import { GoalRow } from '@/components/lines/goal-row';
import { Num, Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import type { Keyed } from '@/lib/lines';
import { cn } from '@/lib/utils';
import type { GoalRow as GoalData } from '@/types/models';
import { ChevronDown, Plus, Scale, Wand2 } from 'lucide-react';
import { useState, type Dispatch, type SetStateAction } from 'react';

type Props = {
    game: GameLookup;
    goals: Keyed<GoalData>[];
    setGoals: Dispatch<SetStateAction<Keyed<GoalData>[]>>;
    onAddGoal: (itemId: number) => void;
    hasSteps: boolean;
    canEdit: boolean;
    onBalance: () => void;
    onFill: () => void;
};

export function GoalsPanel({ game, goals, setGoals, onAddGoal, hasSteps, canEdit, onBalance, onFill }: Props) {
    const [open, setOpen] = useState(goals.length <= 3);

    return (
        <Panel className="mb-4">
            <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5', open && 'border-b')}>
                <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-2">
                    <ChevronDown className={cn('text-muted-foreground size-4 transition-transform', open && 'rotate-180')} />
                    <span className="font-display text-lg font-semibold tracking-[0.06em] uppercase">{goals.length === 1 ? 'Goal' : 'Goals'}</span>
                    <span className="text-muted-foreground text-sm">({goals.length})</span>
                </button>
                {!open && (
                    <span className="order-last flex min-w-0 basis-full flex-wrap items-center gap-x-4 gap-y-1 sm:order-none sm:flex-1 sm:basis-0">
                        {goals.map((goal) => (
                            <span key={goal.uid} className="inline-flex items-center gap-1.5 text-sm">
                                <ItemIcon game={game} itemId={goal.item_id} className="size-6" />
                                <Num value={fmt(goal.rate)} unit="/min" />
                            </span>
                        ))}
                    </span>
                )}
                <div className="ml-auto flex items-center gap-2">
                    {canEdit && (
                        <>
                            {hasSteps && (
                                <Hint label="Keep the chosen recipes and recalculate the amounts">
                                    <Button variant="outline" size="sm" onClick={onBalance} disabled={goals.length === 0}>
                                        <Scale />
                                        <span>Balance</span>
                                    </Button>
                                </Hint>
                            )}
                            <Button variant="outline" size="sm" onClick={onFill} disabled={goals.length === 0}>
                                <Wand2 />
                                <span>
                                    Fill<span className="hidden sm:inline"> in the</span> full chain
                                </span>
                            </Button>
                            <ItemSelect game={game} onSelect={onAddGoal}>
                                <Button variant="ghost" size="sm" aria-label="Add goal" data-shortcut="g">
                                    <Plus />
                                    <span className="hidden sm:inline">Add goal</span>
                                </Button>
                            </ItemSelect>
                        </>
                    )}
                </div>
            </div>
            {open && (
                <fieldset disabled={!canEdit} className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-2.5 p-3.5">
                    {goals.length === 0 && <p className="text-muted-foreground">Add what this line should produce.</p>}
                    {goals.map((goal) => (
                        <GoalRow
                            key={goal.uid}
                            game={game}
                            goal={goal}
                            onChange={(rate) => setGoals((rows) => rows.map((row) => (row.uid === goal.uid ? { ...row, rate } : row)))}
                            onRemove={() => setGoals((rows) => rows.filter((row) => row.uid !== goal.uid))}
                        />
                    ))}
                </fieldset>
            )}
        </Panel>
    );
}
