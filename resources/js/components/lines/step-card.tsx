import type { LineResult } from '@/calc';
import { ItemIcon } from '@/components/game/item-icon';
import { NumberField } from '@/components/game/number-field';
import { RecipeSelect } from '@/components/game/recipe-select';
import { TrackBoxes } from '@/components/game/track-boxes';
import { StepDetails } from '@/components/lines/step-details';
import { StepGroupMenu } from '@/components/lines/step-group-menu';
import { StepMachines } from '@/components/lines/step-machines';
import { Panel } from '@/components/panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import { buildingCount } from '@/lib/lines';
import { isFluid } from '@/lib/transport';
import { cn } from '@/lib/utils';
import type { StepRow } from '@/types/models';
import { ChevronDown, Trash2 } from 'lucide-react';
import { useState } from 'react';

type Props = {
    game: GameLookup;
    step: StepRow;
    result: LineResult['steps'][number];
    tracking: boolean;
    isGoal: boolean;
    canEdit: boolean;
    defaultOpen: boolean;
    onOpenChange: (open: boolean) => void;
    groups: string[];
    onGroup: (group: string | null) => void;
    onNewGroup: () => void;
    onChange: (patch: Partial<StepRow>) => void;
    onRemove: () => void;
};

export function StepCard({
    game,
    step,
    result,
    tracking,
    isGoal,
    canEdit,
    defaultOpen,
    onOpenChange,
    groups,
    onGroup,
    onNewGroup,
    onChange,
    onRemove,
}: Props) {
    const [open, setOpen] = useState(defaultOpen);
    const recipe = game.recipe.get(step.recipe_id);
    const building = recipe ? game.building.get(recipe.building_id) : undefined;
    const product = recipe?.products[0];
    const count = buildingCount(result.build);
    const recipeName = recipe?.name ?? 'step';

    return (
        <Panel>
            <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Details of ${recipeName}`}
                    aria-expanded={open}
                    onClick={() => {
                        setOpen(!open);
                        onOpenChange(!open);
                    }}
                >
                    <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
                </Button>
                <fieldset disabled={!canEdit} className="min-w-[220px] flex-1">
                    <RecipeSelect game={game} recipeId={step.recipe_id} onSelect={(recipe_id) => onChange({ recipe_id })} />
                </fieldset>
                <fieldset disabled={!canEdit} className="ml-auto flex flex-wrap items-center justify-end gap-2">
                    {!open && result.byproduct && (
                        <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-sm">
                            +
                            <ItemIcon game={game} itemId={result.byproduct.itemId} className="size-5" />
                            <span className="font-mono">{fmt(result.byproduct.rate)}</span>/min
                        </span>
                    )}
                    {!open && (
                        <span className="text-muted-foreground shrink-0 text-sm">
                            {count} × {building?.name}
                        </span>
                    )}
                    {isGoal && (
                        <Badge variant="outline" className="border-primary/50 bg-primary/10 text-ink shrink-0 rounded-full">
                            Goal
                        </Badge>
                    )}
                    {tracking && <TrackBoxes step={step} onChange={onChange} />}
                    <div className="w-28 shrink-0">
                        <NumberField
                            value={Number(step.rate)}
                            onChange={(rate) => onChange({ rate })}
                            suffix="/min"
                            label={`Quantity per minute of ${recipeName}`}
                        />
                    </div>
                    {canEdit && (
                        <StepGroupMenu groups={groups} current={step.group_name} label={recipeName} onSelect={onGroup} onCreate={onNewGroup} />
                    )}
                    {canEdit && (
                        <Button variant="ghost" size="icon" aria-label={`Remove ${recipeName}`} onClick={onRemove}>
                            <Trash2 />
                        </Button>
                    )}
                </fieldset>
            </div>

            {open && (
                <div className="grid gap-4 border-t p-3.5 md:grid-cols-[minmax(0,1fr)_220px]">
                    <StepDetails
                        game={game}
                        step={step}
                        result={result}
                        productId={product?.item_id}
                        fluid={product ? isFluid(game, product.item_id) : false}
                    />
                    <StepMachines
                        step={step}
                        build={result.build}
                        count={count}
                        building={building}
                        recipeName={recipeName}
                        canEdit={canEdit}
                        onChange={onChange}
                    />
                </div>
            )}
        </Panel>
    );
}
