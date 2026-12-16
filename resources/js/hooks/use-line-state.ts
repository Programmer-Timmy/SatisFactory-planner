import { useHistory } from '@/hooks/use-history';
import { keyed, round, stripUid, withoutId } from '@/lib/lines';
import type { LinePayload } from '@/services/lines';
import type { ExtraPowerRow, ExtractorRow, GoalRow, ImportRow, LineData, StepRow } from '@/types/models';
import { useEffect, useMemo, useState } from 'react';

const toImport = (row: LineData['imports'][number]): ImportRow => ({
    exporting_line_id: row.exporting_line_id,
    item_id: row.item_id,
    rate: Number(row.rate),
});

const withIds = <T extends { id?: number }>(rows: T[], saved: { id?: number }[]) => {
    const free = saved.map((row) => row.id).filter((id) => !rows.some((row) => row.id === id));

    return rows.map((row) => (row.id ? row : { ...row, id: free.shift() }));
};

export function useLineState(line: LineData) {
    const [name, setName] = useState(line.name);
    const [isActive, setIsActive] = useState(line.is_active);
    const [goals, setGoals] = useState(() => keyed<GoalRow>(line.goals.map((goal) => ({ ...goal, rate: Number(goal.rate) }))));
    const [steps, setSteps] = useState(() =>
        keyed<StepRow>(line.steps.map((step) => ({ ...step, rate: Number(step.rate), clock_speed: Number(step.clock_speed) }))),
    );
    const [extraPower, setExtraPower] = useState(() =>
        keyed<ExtraPowerRow>(line.extra_power.map((row) => ({ ...row, clock_speed: Number(row.clock_speed) }))),
    );
    const [extractors, setExtractors] = useState(() =>
        keyed<ExtractorRow>(line.extractors.map((row) => ({ ...row, clock_speed: Number(row.clock_speed) }))),
    );
    const [imports, setImports] = useState<ImportRow[]>(() => line.imports.map(toImport));

    const payload = useMemo<LinePayload>(
        () => ({
            name,
            is_active: isActive,
            goals: goals.map(stripUid),
            steps: steps.map(stripUid),
            extra_power: extraPower.map(stripUid),
            extractors: extractors.map(stripUid),
            imports,
        }),
        [name, isActive, goals, steps, extraPower, extractors, imports],
    );
    const contentKey = useMemo(
        () =>
            JSON.stringify({
                ...payload,
                goals: payload.goals.map(withoutId),
                steps: payload.steps.map(withoutId),
                extra_power: payload.extra_power.map(withoutId),
                extractors: payload.extractors.map(withoutId),
            }),
        [payload],
    );

    useEffect(() => {
        setGoals((rows) => withIds(rows, line.goals));
        setSteps((rows) => withIds(rows, line.steps));
    }, [line.goals, line.steps]);

    const history = useHistory(
        useMemo(
            () => ({ name, isActive, goals, steps, extraPower, extractors, imports }),
            [name, isActive, goals, steps, extraPower, extractors, imports],
        ),
        contentKey,
        (snapshot) => {
            setName(snapshot.name);
            setIsActive(snapshot.isActive);
            setGoals(snapshot.goals);
            setSteps(snapshot.steps);
            setExtraPower(snapshot.extraPower);
            setExtractors(snapshot.extractors);
            setImports(snapshot.imports);
        },
    );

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
        contentKey,
        history,
        addGoal,
        replaceFile,
    };
}
