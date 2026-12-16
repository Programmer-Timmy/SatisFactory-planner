import type { FactoryLineResult } from '@/calc';
import type { LineData } from '@/types/models';

export interface LineSummary {
    line: LineData;
    power: number;
    steps: number;
    built: number;
    tested: number;
    outputs: { itemId: number; rate: number }[];
}

export interface PowerSlice {
    key: string;
    name: string;
    power: number;
    color: string;
}

export interface Leftover {
    line: LineData;
    itemId: number;
    rate: number;
}

export const SERIES = 8;

export function summarizeLines(lines: LineData[], results: Map<number, Pick<FactoryLineResult, 'power'>> | null): LineSummary[] {
    return lines.map((line) => ({
        line,
        power: results?.get(line.id)?.power ?? 0,
        steps: line.steps.length,
        built: line.steps.filter((step) => step.is_built).length,
        tested: line.steps.filter((step) => step.is_tested).length,
        outputs: line.goals.map((goal) => ({ itemId: goal.item_id, rate: Number(goal.rate) })),
    }));
}

export const builtPercent = (summary: LineSummary) => (summary.steps ? (summary.built / summary.steps) * 100 : 0);

export function powerSlices(summaries: LineSummary[]): { slices: PowerSlice[]; rest: LineSummary[] } {
    const running = summaries.filter((summary) => summary.line.is_active && summary.power > 0);
    const largest = new Set(
        [...running]
            .sort((a, b) => b.power - a.power)
            .slice(0, running.length > SERIES ? SERIES - 1 : SERIES)
            .map((summary) => summary.line.id),
    );
    const rest = running.filter((summary) => !largest.has(summary.line.id));
    const slices = running
        .filter((summary) => largest.has(summary.line.id))
        .map((summary, i) => ({ key: String(summary.line.id), name: summary.line.name, power: summary.power, color: `var(--series-${i + 1})` }));

    if (rest.length) {
        slices.push({
            key: 'other',
            name: `Other (${rest.length})`,
            power: rest.reduce((sum, summary) => sum + summary.power, 0),
            color: 'var(--muted-foreground)',
        });
    }

    return { slices, rest };
}

export function leftovers(lines: LineData[], results: Map<number, Pick<FactoryLineResult, 'allocated' | 'exports'>> | null): Leftover[] {
    if (!results) return [];

    const taken = new Map<string, number>();
    results.forEach((result) =>
        result.allocated.forEach((row) => {
            const key = `${row.exportingLineId}:${row.itemId}`;
            taken.set(key, (taken.get(key) ?? 0) + row.rate);
        }),
    );

    return lines
        .filter((line) => line.is_active)
        .flatMap((line) =>
            (results.get(line.id)?.exports ?? [])
                .map((item) => ({ line, itemId: item.itemId, rate: item.rate - (taken.get(`${line.id}:${item.itemId}`) ?? 0) }))
                .filter((row) => row.rate > 1e-6),
        );
}
