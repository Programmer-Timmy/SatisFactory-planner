import { FactoryCard, type FactorySummary } from '@/components/factories/factory-card';
import { HiddenFactories } from '@/components/factories/hidden-factories';
import { InviteCard, type Invite } from '@/components/factories/invite-card';
import { NameDialog } from '@/components/factories/name-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useGameData } from '@/hooks/use-game-data';
import AppLayout from '@/layouts/app-layout';
import { createFactory } from '@/services/factories';
import { Head } from '@inertiajs/react';
import { Plus } from 'lucide-react';

interface Props {
    factories: FactorySummary[];
    hidden: { id: number; name: string }[];
    invites: Invite[];
}

function NewFactory({ children }: { children: React.ReactNode }) {
    return (
        <NameDialog title="New factory" description="Give the factory a name. You can rename it later." label="Factory name" submit={createFactory}>
            {children}
        </NameDialog>
    );
}

export default function Index({ factories, hidden, invites }: Props) {
    const { game, error } = useGameData();

    return (
        <AppLayout>
            <Head title="Factories" />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">Factories</h1>
                        <p className="text-muted-foreground">Each factory holds the production lines and power plants of one playthrough.</p>
                    </div>
                    <NewFactory>
                        <Button>
                            <Plus />
                            New factory
                        </Button>
                    </NewFactory>
                </div>

                {error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {invites.map((invite) => (
                    <InviteCard key={invite.id} invite={invite} />
                ))}

                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-4">
                    {factories.map((factory) => (
                        <FactoryCard key={factory.id} factory={factory} game={game} />
                    ))}
                    <NewFactory>
                        <button className="text-muted-foreground hover:border-primary hover:text-ink grid min-h-[120px] cursor-pointer place-content-center justify-items-center gap-1.5 rounded-sm border border-dashed font-semibold sm:min-h-[200px]">
                            <Plus className="size-5" />
                            New factory
                        </button>
                    </NewFactory>
                </div>

                <HiddenFactories factories={hidden} />
            </section>
        </AppLayout>
    );
}
