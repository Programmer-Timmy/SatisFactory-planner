import { Checkbox } from '@/components/ui/checkbox';
import type { StepRow } from '@/types/models';

export function TrackBoxes({ step, onChange }: { step: StepRow; onChange: (patch: Partial<StepRow>) => void }) {
    return (
        <span className="bg-muted flex shrink-0 items-center gap-3 rounded-sm border px-2.5 py-1.5 text-sm">
            <label className="flex items-center gap-1.5">
                <Checkbox checked={step.is_built} onCheckedChange={(checked) => onChange({ is_built: checked === true })} />
                Built
            </label>
            <label className="flex items-center gap-1.5">
                <Checkbox checked={step.is_tested} onCheckedChange={(checked) => onChange({ is_tested: checked === true })} />
                Tested
            </label>
        </span>
    );
}
