import type { GameLookup } from '@/hooks/use-game-data';
import { balanceChain, fillChain, keyed, newStep, stepForItem, type Keyed } from '@/lib/lines';
import type { ExtractorRow, GoalRow, StepRow } from '@/types/models';
import { useState, type Dispatch, type SetStateAction } from 'react';

type Options = {
    game: GameLookup | null;
    steps: Keyed<StepRow>[];
    setSteps: Dispatch<SetStateAction<Keyed<StepRow>[]>>;
    goals: GoalRow[];
    extractors: ExtractorRow[];
    supplied: () => Map<number, number>;
};

export function useLineSteps({ game, steps, setSteps, goals, extractors, supplied }: Options) {
    const [addedSteps, setAddedSteps] = useState<string[]>([]);

    const patchWhere = (matches: (row: Keyed<StepRow>) => boolean, patch: Partial<StepRow>) =>
        setSteps((rows) => rows.map((row) => (matches(row) ? { ...row, ...patch } : row)));

    const updateStep = (uid: string, patch: Partial<StepRow>) => patchWhere((row) => row.uid === uid, patch);
    const trackRecipe = (recipeId: number, patch: Partial<StepRow>) => patchWhere((row) => row.recipe_id === recipeId, patch);
    const removeStep = (uid: string) => setSteps((rows) => rows.filter((row) => row.uid !== uid));

    const append = (row: StepRow) => {
        const [added] = keyed([row]);
        setAddedSteps((uids) => [...uids, added.uid]);
        setSteps((rows) => [...rows, added]);
    };

    const addStep = (recipeId: number) => append(newStep(recipeId));

    const addProducer = (recipeId: number, itemId: number, rate: number) => {
        const recipe = game?.recipe.get(recipeId);
        if (recipe) append(stepForItem(recipe, itemId, rate));
    };

    const balance = () => game && setSteps(keyed(balanceChain(game.data, steps, goals, supplied(), extractors)));

    const fillFullChain = () => game && setSteps(keyed(fillChain(game.data, [], goals, supplied(), [], extractors)));

    return { addedSteps, updateStep, trackRecipe, removeStep, addStep, addProducer, balance, fillFullChain };
}
