import { Meter, Num } from '@/components/panel';
import { builtPercent, type LineSummary } from '@/lib/factory-summary';

export function BuiltMeter({ summary }: { summary: LineSummary }) {
    const percent = builtPercent(summary);

    return <Meter value={percent} label={`Built in ${summary.line.name}`} tone={percent === 100 ? 'good' : 'primary'} />;
}

export function BuiltPercent({ summary }: { summary: LineSummary }) {
    return <Num value={`${Math.round(builtPercent(summary))}%`} />;
}
