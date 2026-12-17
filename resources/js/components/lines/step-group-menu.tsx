import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FolderMinus, FolderPlus, Folders } from 'lucide-react';

type Props = {
    groups: string[];
    current: string | null | undefined;
    label: string;
    onSelect: (group: string | null) => void;
    onCreate: () => void;
};

export function StepGroupMenu({ groups, current, label, onSelect, onCreate }: Props) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`Group of ${label}`}>
                    <Folders />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {groups.length > 0 && <DropdownMenuLabel>Move to group</DropdownMenuLabel>}
                {groups
                    .filter((group) => group !== current)
                    .map((group) => (
                        <DropdownMenuItem key={group} onSelect={() => onSelect(group)}>
                            {group}
                        </DropdownMenuItem>
                    ))}
                <DropdownMenuItem onSelect={onCreate}>
                    <FolderPlus /> New group
                </DropdownMenuItem>
                {current && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => onSelect(null)}>
                            <FolderMinus /> Remove from group
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
