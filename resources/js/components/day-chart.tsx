import { Hint } from '@/components/hint';
import { Panel, PanelHeader } from '@/components/panel';
import { CardContent } from '@/components/ui/card';

export interface Day {
    date: string;
    values: number[];
}

interface Series {
    name: string;
    color: string;
}

const niceMax = (max: number) => {
    const step = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
    return Math.max(4, [2, 3, 4, 6, 8, 10].map((n) => n * step).find((n) => n >= max)!);
};

const label = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00`).toLocaleDateString('en', options);

export function DayChart({ title, description, series, days }: { title: string; description: string; series: Series[]; days: Day[] }) {
    const total = (day: Day) => day.values.reduce((sum, value) => sum + value, 0);
    const top = niceMax(Math.max(0, ...days.map(total)));
    const sum = series.map((_, i) => days.reduce((count, day) => count + day.values[i], 0));

    return (
        <Panel>
            <PanelHeader title={title} description={description} />
            <CardContent className="grid gap-3 p-3.5">
                {series.length > 1 && (
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {series.map((item, i) => (
                            <li key={item.name} className="flex items-center gap-1.5">
                                <span className="size-2.5 rounded-[2px]" style={{ background: item.color }} />
                                {item.name} <span className="text-muted-foreground font-mono">{sum[i].toLocaleString('en')}</span>
                            </li>
                        ))}
                    </ul>
                )}
                {series.length === 1 && <p className="text-sm">{sum[0].toLocaleString('en')} in this period</p>}
                <div
                    className="grid grid-cols-[2.5rem_1fr] gap-x-2"
                    role="img"
                    aria-label={`${title} per day. ${series.map((item, i) => `${sum[i]} ${item.name}`).join(', ')}.`}
                >
                    <div className="text-muted-foreground relative h-40 font-mono text-xs">
                        {[0, 0.5, 1].map((part) => (
                            <span key={part} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - part) * 100}%` }}>
                                {top * part}
                            </span>
                        ))}
                    </div>
                    <div className="relative h-40">
                        {[0, 0.5, 1].map((part) => (
                            <div key={part} className="border-border absolute inset-x-0 border-t" style={{ top: `${(1 - part) * 100}%` }} />
                        ))}
                        <div className="absolute inset-0 flex">
                            {days.map((day) => {
                                const last = day.values.findLastIndex((value) => value > 0);

                                return (
                                    <Hint
                                        key={day.date}
                                        label={
                                            <div>
                                                <div className="font-semibold">{label(day.date, { day: 'numeric', month: 'short' })}</div>
                                                {series.map((item, i) => (
                                                    <div key={item.name}>
                                                        {item.name}: {day.values[i]}
                                                    </div>
                                                ))}
                                            </div>
                                        }
                                    >
                                        <div className="flex h-full min-w-0 flex-1 flex-col-reverse items-center gap-0.5 px-px">
                                            {day.values.map(
                                                (value, i) =>
                                                    value > 0 && (
                                                        <div
                                                            key={series[i].name}
                                                            className={`w-full max-w-6 ${i === last ? 'rounded-t-[4px]' : ''}`}
                                                            style={{ height: `${(value / top) * 100}%`, background: series[i].color }}
                                                        />
                                                    ),
                                            )}
                                        </div>
                                    </Hint>
                                );
                            })}
                        </div>
                    </div>
                    <span />
                    <div className="text-muted-foreground mt-1 flex justify-between text-xs">
                        <span>{label(days[0].date, { day: 'numeric', month: 'short' })}</span>
                        <span>{label(days[days.length - 1].date, { day: 'numeric', month: 'short' })}</span>
                    </div>
                </div>
                <table className="sr-only">
                    <caption>{title} per day</caption>
                    <thead>
                        <tr>
                            <th>Date</th>
                            {series.map((item) => (
                                <th key={item.name}>{item.name}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {days.map((day) => (
                            <tr key={day.date}>
                                <td>{day.date}</td>
                                {day.values.map((value, i) => (
                                    <td key={i}>{value}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </CardContent>
        </Panel>
    );
}
