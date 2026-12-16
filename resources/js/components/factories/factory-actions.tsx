import { PowerPlantsEditor } from '@/components/game/power-plants-editor';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { GameLookup } from '@/hooks/use-game-data';
import { createLine, deleteFactory, setFactoryHidden } from '@/services/factories';
import type { PlantRow } from '@/types/models';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { MembersDialog, type Member } from './members-dialog';
import { NameDialog } from './name-dialog';

interface Props {
    factory: { id: number; name: string; hidden: boolean };
    role: string;
    members: Member[];
    powerPlants: PlantRow[];
    game: GameLookup | null;
}

export function FactoryActions({ factory, role, members, powerPlants, game }: Props) {
    const canEdit = role !== 'factory_worker';

    return (
        <div className="flex w-full flex-wrap gap-2 *:flex-1 sm:w-auto sm:*:flex-none">
            <MembersDialog factoryId={factory.id} role={role} members={members} />
            <Button variant="outline" onClick={() => setFactoryHidden(factory.id, !factory.hidden)}>
                {factory.hidden ? <Eye /> : <EyeOff />}
                {factory.hidden ? 'Unhide' : 'Hide'}
            </Button>
            {role === 'owner' && (
                <Button variant="outline" onClick={() => confirm(`Delete ${factory.name} and all its lines?`) && deleteFactory(factory.id)}>
                    <Trash2 />
                    Delete
                </Button>
            )}
            {game && (
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline">Power plants</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Power plants</DialogTitle>
                            <DialogDescription>The generators that supply this factory.</DialogDescription>
                        </DialogHeader>
                        <PowerPlantsEditor
                            key={JSON.stringify(powerPlants)}
                            game={game}
                            factoryId={factory.id}
                            plants={powerPlants}
                            canEdit={canEdit}
                        />
                    </DialogContent>
                </Dialog>
            )}
            {canEdit && (
                <NameDialog
                    title="New production line"
                    description="Give the line a name. You can rename it later."
                    label="Line name"
                    submit={(form) => createLine(form, factory.id)}
                >
                    <Button>
                        <Plus />
                        New production line
                    </Button>
                </NameDialog>
            )}
        </div>
    );
}
