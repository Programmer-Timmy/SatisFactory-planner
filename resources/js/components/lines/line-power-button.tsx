import { hasPurity, machinePower, type LineResult } from '@/calc';
import { LinePowerDialog } from '@/components/game/line-power-dialog';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt } from '@/lib/format';
import { buildingCount, type Keyed } from '@/lib/lines';
import type { ExtraPowerRow, ExtractorRow, StepRow } from '@/types/models';
import { Zap } from 'lucide-react';

type Props = {
    game: GameLookup;
    result: LineResult;
    steps: Keyed<StepRow>[];
    extractors: Keyed<ExtractorRow>[];
    extraPower: Keyed<ExtraPowerRow>[];
    canEdit: boolean;
    onChange: (rows: Keyed<ExtraPowerRow>[]) => void;
};

export function LinePowerButton({ game, result, steps, extractors, extraPower, canEdit, onChange }: Props) {
    const stepRows = steps.map((step, i) => {
        const recipe = game.recipe.get(step.recipe_id);
        const building = recipe && game.building.get(recipe.building_id);

        return {
            key: step.uid,
            name: recipe?.name ?? '',
            building: building?.name ?? '',
            buildingClass: building?.class_name ?? '',
            count: buildingCount(result.steps[i].build),
            power: result.steps[i].power,
        };
    });
    const extractorRows = extractors.map((row) => {
        const building = game.building.get(row.building_id);

        return {
            key: `mined:${row.uid}`,
            name: `${game.item.get(row.item_id)?.name}${building && hasPurity(building) ? ` (${row.purity})` : ''}`,
            building: building?.name ?? '',
            buildingClass: building?.class_name ?? '',
            count: row.count,
            power: row.count * machinePower(building?.power_used ?? 0, row.clock_speed),
        };
    });

    return (
        <LinePowerDialog game={game} stepRows={[...stepRows, ...extractorRows]} rows={extraPower} canEdit={canEdit} onChange={onChange}>
            <Button variant="outline" data-shortcut="p" className="flex-1 sm:flex-none">
                <Zap />
                <span className="sr-only">Power</span>
                <span className="font-mono">{fmt(result.power)} MW</span>
            </Button>
        </LinePowerDialog>
    );
}
