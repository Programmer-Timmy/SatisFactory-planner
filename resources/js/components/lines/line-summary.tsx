import { Label, Panel } from '@/components/panel';

export function LineSummary({ stats }: { stats: [string, string][] }) {
    return (
        <Panel className="bg-muted flex-row flex-wrap gap-x-7 gap-y-2 px-3.5 py-3">
            {stats.map(([key, value]) => (
                <div key={key} className="grid gap-0.5">
                    <Label>{key}</Label>
                    <b className="font-mono font-medium">{value}</b>
                </div>
            ))}
        </Panel>
    );
}
