import { Label, Num, Panel, PanelHeader } from '@/components/panel';
import { CardContent } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { router } from '@inertiajs/react';

type Params = Record<string, string | number | null | undefined>;

const visit = (params: Params) =>
    router.get(
        window.location.pathname,
        Object.fromEntries(Object.entries(params).filter(([, value]) => value !== null && value !== undefined && value !== '' && value !== 'all')),
        {
            preserveScroll: true,
            preserveState: true,
        },
    );

export function Choice({
    label,
    value,
    options,
    params,
    name,
}: {
    label: string;
    value: string;
    options: [string, string][];
    params: Params;
    name: string;
}) {
    return (
        <div className="flex items-center gap-3">
            <Label>{label}</Label>
            <ToggleGroup type="single" variant="outline" value={value} onValueChange={(next) => next && visit({ ...params, [name]: next })}>
                {options.map(([option, text]) => (
                    <ToggleGroupItem key={option} value={option} className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                        {text}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>
        </div>
    );
}

export function PeriodChoice({ days, params }: { days: number; params?: Params }) {
    return (
        <Choice
            label="Period"
            name="days"
            value={String(days)}
            params={{ ...params, days }}
            options={[
                ['7', '7 days'],
                ['30', '30 days'],
                ['90', '90 days'],
            ]}
        />
    );
}

export function Tiles({ tiles }: { tiles: { label: string; value: string | number; unit?: string; tone?: 'warn' }[] }) {
    return (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-4">
            {tiles.map((tile) => (
                <Panel key={tile.label} className={tile.tone === 'warn' ? 'border-warn/50' : undefined}>
                    <CardContent className="grid gap-1 p-3.5">
                        <Label>{tile.label}</Label>
                        <Num value={tile.value} unit={tile.unit} className="text-3xl" />
                    </CardContent>
                </Panel>
            ))}
        </div>
    );
}

export function TopList({
    title,
    description,
    rows,
    empty,
}: {
    title: string;
    description: string;
    rows: { name: string; total: number }[];
    empty: string;
}) {
    const max = Math.max(1, ...rows.map((row) => row.total));

    return (
        <Panel>
            <PanelHeader title={title} description={description} />
            <CardContent className="grid gap-2.5 p-3.5">
                {rows.length === 0 && <p className="text-muted-foreground text-sm">{empty}</p>}
                {rows.map((row) => (
                    <div key={row.name} className="grid min-w-0 gap-1">
                        <div className="flex justify-between gap-3 text-sm">
                            <span className="min-w-0 truncate font-mono" title={row.name}>
                                {row.name}
                            </span>
                            <span className="font-mono">{row.total}</span>
                        </div>
                        <div className="bg-muted h-1.5">
                            <div className="h-full rounded-r-[4px]" style={{ width: `${(row.total / max) * 100}%`, background: 'var(--series-1)' }} />
                        </div>
                    </div>
                ))}
            </CardContent>
        </Panel>
    );
}
