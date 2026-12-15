import { Hint } from '@/components/hint';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Keyboard } from 'lucide-react';

const SHORTCUTS: [string, string, boolean][] = [
    ['A', 'Add a step', true],
    ['G', 'Add a goal', true],
    ['P', 'Power', false],
    ['D', 'Diagram', false],
    ['T', 'Track building', false],
    ['V', 'Switch between cards and table', false],
    ['E', 'Collapse or expand all cards', false],
    ['F', 'Back to the factory', false],
    ['Ctrl + S', 'Save', true],
    ['Ctrl + Z', 'Undo', true],
    ['Ctrl + Shift + Z', 'Redo', true],
    ['?', 'This list', false],
];

export function ShortcutsDialog({ canEdit, demo = false }: { canEdit: boolean; demo?: boolean }) {
    return (
        <Dialog>
            <Hint label="Keyboard shortcuts (?)">
                <DialogTrigger asChild>
                    <Button variant="outline" size="icon" aria-label="Keyboard shortcuts" data-shortcut="?" className="hidden sm:inline-flex">
                        <Keyboard />
                    </Button>
                </DialogTrigger>
            </Hint>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Keyboard shortcuts</DialogTitle>
                    <DialogDescription>Single keys work when you are not typing in a field.</DialogDescription>
                </DialogHeader>
                <dl className="grid gap-1.5 text-sm">
                    {SHORTCUTS.filter(([, , edits]) => canEdit || !edits).map(([keys, label]) => (
                        <div key={keys} className="flex items-center justify-between gap-3">
                            <dt>{demo && keys === 'F' ? 'Back to the home page' : label}</dt>
                            <dd>
                                <kbd className="bg-muted rounded-sm border px-1.5 py-0.5 font-mono text-xs">{keys}</kbd>
                            </dd>
                        </div>
                    ))}
                </dl>
            </DialogContent>
        </Dialog>
    );
}
