import { BuiltPanel } from '@/components/factories/built-panel';
import { FactoryActions } from '@/components/factories/factory-actions';
import { FactoryTitle } from '@/components/factories/factory-title';
import { LeftoverPanel } from '@/components/factories/leftover-panel';
import { LineList } from '@/components/factories/line-list';
import type { Member } from '@/components/factories/members-dialog';
import { PowerPanel } from '@/components/factories/power-panel';
import { useFactoryData } from '@/components/factories/use-factory-data';
import { Crumbs, Members } from '@/components/panel';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useGameData } from '@/hooks/use-game-data';
import AppLayout from '@/layouts/app-layout';
import type { LineData, PlantRow } from '@/types/models';
import { Head } from '@inertiajs/react';

interface Props {
    factory: { id: number; name: string; hidden: boolean };
    role: string;
    members: Member[];
    powerPlants: PlantRow[];
    lines: LineData[];
}

export default function Show({ factory, role, members, powerPlants, lines }: Props) {
    const { game, error } = useGameData();
    const { summaries, leftovers, used, capacity } = useFactoryData(game, lines, powerPlants);

    return (
        <AppLayout>
            <Head title={factory.name} />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <Crumbs items={[['Factories', '/factories'], [factory.name]]} />
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <FactoryTitle id={factory.id} name={factory.name} canEdit={role !== 'factory_worker'} />
                        <Members names={members.filter((member) => member.accepted).map((member) => member.name)} />
                    </div>
                    <FactoryActions factory={factory} role={role} members={members} powerPlants={powerPlants} game={game} />
                </div>

                {error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {game && (
                    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
                        <LineList game={game} factoryId={factory.id} summaries={summaries} />
                        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
                            <PowerPanel game={game} summaries={summaries} plants={powerPlants} used={used} capacity={capacity} />
                            <BuiltPanel game={game} factoryId={factory.id} summaries={summaries} />
                            <LeftoverPanel game={game} leftovers={leftovers} />
                        </div>
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
