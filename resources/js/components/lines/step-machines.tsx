import type { GameBuilding, LineResult } from '@/calc';
import { NumberField } from '@/components/game/number-field';
import { Label } from '@/components/panel';
import { buildingIconUrl, fmt } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StepRow } from '@/types/models';

type Props = {
    step: StepRow;
    build: LineResult['steps'][number]['build'];
    count: number;
    building?: GameBuilding;
    recipeName: string;
    canEdit: boolean;
    onChange: (patch: Partial<StepRow>) => void;
};

export function StepMachines({ step, build, count, building, recipeName, canEdit, onChange }: Props) {
    const slots = building?.somersloop_slots ?? 0;
    const clock = fmt(build.clock);
    const partial = build.partialClock !== null ? `1 at ${fmt(build.partialClock)}%` : null;
    const hint = partial ? (build.full > 0 ? `${build.full} at ${clock}% + ${partial}` : partial) : `at ${clock}% clock`;

    return (
        <fieldset disabled={!canEdit} className="bg-muted flex flex-col justify-between gap-2.5 rounded-sm border p-3">
            <Label>Machines</Label>
            <div className="flex items-center gap-2.5">
                {building && <img loading="lazy" src={buildingIconUrl(building.class_name)} alt="" className="size-11 shrink-0" />}
                <span className="min-w-0 leading-tight">
                    <span className="block">
                        <b className="font-mono text-xl font-medium">{count}</b> <span className="text-sm">× {building?.name}</span>
                    </span>
                    <small className="text-muted-foreground block text-[0.8rem]">{hint}</small>
                </span>
            </div>
            <div className={cn('grid gap-2', slots > 0 && 'grid-cols-2')}>
                <div className="min-w-0">
                    <NumberField
                        value={Number(step.clock_speed)}
                        onChange={(clock_speed) => onChange({ clock_speed })}
                        min={1}
                        max={250}
                        suffix="%"
                        label={`Clock speed of ${recipeName}`}
                    />
                </div>
                {slots > 0 && (
                    <div className="min-w-0">
                        <NumberField
                            value={Math.min(step.somersloops, slots)}
                            onChange={(somersloops) => onChange({ somersloops: Math.floor(somersloops) })}
                            min={0}
                            max={slots}
                            suffix={`/${slots} sloops`}
                            label={`Somersloops of ${recipeName}`}
                        />
                    </div>
                )}
            </div>
        </fieldset>
    );
}
