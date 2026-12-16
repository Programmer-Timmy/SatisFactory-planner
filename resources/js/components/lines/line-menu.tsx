import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Download, MoreHorizontal, Trash2, Upload, Zap } from 'lucide-react';

type Props = {
    ready: boolean;
    canEdit: boolean;
    demo: boolean;
    isActive: boolean;
    onExport: () => void;
    onImport: () => void;
    onToggleActive: () => void;
    onDelete: () => void;
};

export function LineMenu({ ready, canEdit, demo, isActive, onExport, onImport, onToggleActive, onDelete }: Props) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="More actions">
                    <MoreHorizontal />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onExport} disabled={!ready}>
                    <Download /> Export line
                </DropdownMenuItem>
                {canEdit && (
                    <>
                        <DropdownMenuItem onSelect={onImport} disabled={!ready}>
                            <Upload /> Import line
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={onToggleActive}>
                            <Zap /> {isActive ? 'Mark as inactive' : 'Mark as active'}
                        </DropdownMenuItem>
                        {!demo && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive" onSelect={onDelete}>
                                    <Trash2 /> Delete production line
                                </DropdownMenuItem>
                            </>
                        )}
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
