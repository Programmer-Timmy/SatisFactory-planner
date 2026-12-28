import { useHistory } from '@/hooks/use-history';
import { keyed, round } from '@/lib/lines';
import type { LinePayload } from '@/services/lines';
import type { ExtraPowerRow, ExtractorRow, GoalRow, ImportRow, LineData, StepRow } from '@/types/models';
import { useMemo, useRef, useState } from 'react';

const toImport = (row: LineData['imports'][number]): ImportRow => ({
    exporting_line_id: row.exporting_line_id,
    item_id: row.item_id,
    rate: Number(row.rate),
});

const fromLine = (line: LineData) => ({
    name: line.name,
    isActive: line.is_active,
    goals: keyed<GoalRow>(line.goals.map((goal) => ({ ...goal, rate: Number(goal.rate) }))),
    steps: keyed<StepRow>(line.steps.map((step) => ({ ...step, rate: Number(step.rate), clock_speed: Number(step.clock_speed) }))),
    extraPower: keyed<ExtraPowerRow>(line.extra_power.map((row) => ({ ...row, clock_speed: Number(row.clock_speed) }))),
    extractors: keyed<ExtractorRow>(line.extractors.map((row) => ({ ...row, clock_speed: Number(row.clock_speed) }))),
    imports: line.imports.map(toImport),
});

type Content = ReturnType<typeof fromLine>;

const toPayload = ({ name, isActive, goals, steps, extraPower, extractors, imports }: Content): LinePayload => ({
    name,
    is_active: isActive,
    goals,
    steps,
    extra_power: extraPower,
    extractors,
    imports,
});

const fromPayload = ({ name, is_active, goals, steps, extra_power, extractors, imports }: LinePayload): Content => ({
    name,
    isActive: is_active,
    goals: keyed(goals),
    steps: keyed(steps),
    extraPower: keyed(extra_power),
    extractors: keyed(extractors),
    imports,
});

export const payloadOf = (line: LineData) => toPayload(fromLine(line));

export function useLineState(line: LineData) {
    const [initial] = useState(() => fromLine(line));
    const [name, setName] = useState(initial.name);
    const [isActive, setIsActive] = useState(initial.isActive);
    const [goals, setGoals] = useState(initial.goals);
    const [steps, setSteps] = useState(initial.steps);
    const [extraPower, setExtraPower] = useState(initial.extraPower);
    const [extractors, setExtractors] = useState(initial.extractors);
    const [imports, setImports] = useState<ImportRow[]>(initial.imports);

    const content = useMemo(
        () => ({ name, isActive, goals, steps, extraPower, extractors, imports }),
        [name, isActive, goals, steps, extraPower, extractors, imports],
    );
    const payload = useMemo(() => toPayload(content), [content]);
    const contentKey = useMemo(() => JSON.stringify(payload), [payload]);

    const apply = (next: Content) => {
        setName(next.name);
        setIsActive(next.isActive);
        setGoals(next.goals);
        setSteps(next.steps);
        setExtraPower(next.extraPower);
        setExtractors(next.extractors);
        setImports(next.imports);
    };

    const restores = useRef(0);
    const history = useHistory(content, contentKey, (next) => {
        restores.current++;
        apply(next);
    });

    const replaceContent = (nextPayload: LinePayload) => {
        const next = fromPayload(nextPayload);
        apply(next);
        history.reset(next, JSON.stringify(toPayload(next)));
    };

    const addGoal = (item_id: number, rate = 0) => setGoals((rows) => [...rows, ...keyed<GoalRow>([{ item_id, rate: round(rate) }])]);

    const replaceFile = (content: { goals: GoalRow[]; steps: StepRow[]; extraPower: ExtraPowerRow[]; extractors: ExtractorRow[] }) => {
        setGoals(keyed(content.goals));
        setSteps(keyed(content.steps));
        setExtraPower(keyed(content.extraPower));
        setExtractors(keyed(content.extractors));
    };

    return {
        name,
        setName,
        isActive,
        setIsActive,
        goals,
        setGoals,
        steps,
        setSteps,
        extraPower,
        setExtraPower,
        extractors,
        setExtractors,
        imports,
        setImports,
        payload,
        history,
        restores,
        addGoal,
        replaceFile,
        replaceContent,
    };
}
