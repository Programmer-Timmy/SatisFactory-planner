import { calculateLine, type GameData } from '@/calc';
import { LineFileDialog } from '@/components/game/line-file-dialog';
import { ConfirmFillDialog } from '@/components/lines/confirm-fill-dialog';
import { GoalsPanel } from '@/components/lines/goals-panel';
import { InputsPanel } from '@/components/lines/inputs-panel';
import { LeftOverPanel } from '@/components/lines/left-over-panel';
import { LinePresence } from '@/components/lines/line-presence';
import { LineSummary } from '@/components/lines/line-summary';
import { LineTitle } from '@/components/lines/line-title';
import { LineToolbar } from '@/components/lines/line-toolbar';
import { RefusedAlert } from '@/components/lines/refused-alert';
import { StepsSection } from '@/components/lines/steps-section';
import { Crumbs } from '@/components/panel';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useGameData } from '@/hooks/use-game-data';
import { useLineInputs } from '@/hooks/use-line-inputs';
import { useLinePresence } from '@/hooks/use-line-presence';
import { useLineSave } from '@/hooks/use-line-save';
import { payloadOf, useLineState } from '@/hooks/use-line-state';
import { useLineSteps } from '@/hooks/use-line-steps';
import { useLineViewPreference } from '@/hooks/use-line-view-preference';
import { useShortcuts } from '@/hooks/use-shortcuts';
import AppLayout from '@/layouts/app-layout';
import { fmt } from '@/lib/format';
import { buildingCount, downloadLine, toCalcLine } from '@/lib/lines';
import { deleteLine, openFactory, openHome } from '@/services/lines';
import type { SharedData } from '@/types';
import type { LineData } from '@/types/models';
import { Head, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';

interface Props {
    factory: { id: number; name: string };
    role: string;
    line: LineData;
    otherLines: LineData[];
    demo?: boolean;
}

export default function Show({ factory, role, line, otherLines, demo = false }: Props) {
    const canEdit = role !== 'factory_worker';
    const {
        auth: { user },
        reverbKey,
    } = usePage<SharedData>().props;
    const { game, error } = useGameData();
    const lineState = useLineState(line);
    const { name, isActive, goals, steps, extraPower, extractors, imports } = lineState;
    const [tracking, setTracking] = useState(false);
    const [confirmFill, setConfirmFill] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [table, setTable] = useLineViewPreference();

    const { state, saveError, refused, dismissRefused, save, refresh, markDeleted, onConnection } = useLineSave({
        demo,
        factoryId: factory.id,
        lineId: line.id,
        updatedAt: line.updated_at,
        payload: lineState.payload,
        payloadOf,
        replaceContent: lineState.replaceContent,
        restores: lineState.restores,
    });
    const present = useLinePresence(demo ? null : reverbKey, factory.id, line.id, {
        onSaved: refresh,
        onJoin: refresh,
        onConnection,
        onDeleted: () => {
            const clean = markDeleted();
            alert('This line was deleted.');
            if (clean) openFactory(factory.id);
        },
    });
    useShortcuts({ f: () => save(() => (demo ? openHome() : openFactory(factory.id))) });

    const calcLine = useMemo(
        () => toCalcLine({ id: line.id, steps, extra_power: extraPower, extractors, imports }),
        [line.id, steps, extraPower, extractors, imports],
    );
    const result = useMemo(() => (game ? calculateLine(calcLine, game.data as GameData) : null), [game, calcLine]);
    const { available, supplied, needs, inputs } = useLineInputs({ game, result, otherLines, goals, imports, extractors });
    const stepActions = useLineSteps({ game, steps, setSteps: lineState.setSteps, goals, extractors, supplied });

    const goalItems = new Set(goals.map((goal) => goal.item_id));
    const replaceFor = <T extends { item_id: number }>(rows: T[], itemId: number, next: T[]) => [
        ...rows.filter((row) => row.item_id !== itemId),
        ...next,
    ];
    const fillFullChain = () => {
        stepActions.fillFullChain();
        setConfirmFill(false);
    };

    return (
        <AppLayout>
            <Head title={`${name} · ${factory.name}`} />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <Crumbs
                    items={demo ? [['Home', '/'], ['Demo']] : [['Factories', '/factories'], [factory.name, `/factories/${factory.id}`], [name]]}
                />
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <LineTitle name={name} onNameChange={lineState.setName} canEdit={canEdit} demo={demo} state={state} saveError={saveError} />
                    <LineToolbar
                        game={game}
                        result={result}
                        steps={steps}
                        extractors={extractors}
                        extraPower={extraPower}
                        otherLines={otherLines}
                        canEdit={canEdit}
                        demo={demo}
                        signedIn={!!user}
                        state={state}
                        history={lineState.history}
                        tracking={tracking}
                        isActive={isActive}
                        onSave={() => save()}
                        onTrackingChange={setTracking}
                        onTrack={stepActions.trackRecipe}
                        onExtraPowerChange={lineState.setExtraPower}
                        menu={{
                            onExport: () => game && downloadLine(game.data, name, { goals, steps, extraPower, extractors }),
                            onImport: () => setImportOpen(true),
                            onToggleActive: () => lineState.setIsActive(!isActive),
                            onDelete: () => confirm('Delete this production line?') && deleteLine(factory.id, line.id),
                        }}
                    />
                </div>

                <LinePresence users={present} userId={user?.id} />
                {!canEdit && (
                    <Alert className="mb-4">
                        <AlertDescription>You can only view this production line.</AlertDescription>
                    </Alert>
                )}
                {game && <RefusedAlert refused={refused} game={game} onDismiss={dismissRefused} />}
                {error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {game && result && (
                    <>
                        <GoalsPanel
                            game={game}
                            goals={goals}
                            setGoals={lineState.setGoals}
                            onAddGoal={(itemId) => lineState.addGoal(itemId)}
                            hasSteps={steps.length > 0}
                            canEdit={canEdit}
                            onBalance={stepActions.balance}
                            onFill={() => (steps.length > 0 ? setConfirmFill(true) : fillFullChain())}
                        />
                        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
                            <div className="order-last grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:order-none">
                                <InputsPanel
                                    game={game}
                                    inputs={inputs}
                                    needCount={needs.length}
                                    canEdit={canEdit}
                                    otherLines={otherLines}
                                    available={available}
                                    imports={imports}
                                    extractors={extractors}
                                    onImportsChange={(itemId, next) => lineState.setImports((all) => replaceFor(all, itemId, next))}
                                    onExtractorsChange={(itemId, next) => lineState.setExtractors((all) => replaceFor(all, itemId, next))}
                                    onProduce={stepActions.addProducer}
                                />
                                <LeftOverPanel
                                    game={game}
                                    lineId={line.id}
                                    exports={result.exports}
                                    otherLines={otherLines}
                                    goalItems={goalItems}
                                    canEdit={canEdit}
                                    onAddGoal={lineState.addGoal}
                                />
                            </div>
                            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
                                <StepsSection
                                    game={game}
                                    steps={steps}
                                    results={result.steps}
                                    goalItems={goalItems}
                                    addedSteps={stepActions.addedSteps}
                                    tracking={tracking}
                                    canEdit={canEdit}
                                    table={table}
                                    onTableChange={setTable}
                                    onUpdate={stepActions.updateStep}
                                    onRemove={stepActions.removeStep}
                                    onAdd={stepActions.addStep}
                                />
                                <LineSummary
                                    stats={[
                                        ['Buildings', fmt(result.steps.reduce((sum, step) => sum + buildingCount(step.build), 0))],
                                        ['Power', `${fmt(result.power)} MW`],
                                        ['Inputs', String(needs.length)],
                                        ['Left over', String(result.exports.length)],
                                    ]}
                                />
                            </div>
                        </div>
                    </>
                )}
                {game && <LineFileDialog game={game} open={importOpen} onOpenChange={setImportOpen} onImport={lineState.replaceFile} />}
                <ConfirmFillDialog open={confirmFill} onOpenChange={setConfirmFill} stepCount={steps.length} onConfirm={fillFullChain} />
            </section>
        </AppLayout>
    );
}
