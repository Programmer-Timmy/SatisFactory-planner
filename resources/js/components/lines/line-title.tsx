import type { SaveState } from '@/hooks/use-line-save';
import { Check, Loader2 } from 'lucide-react';

type Props = {
    name: string;
    onNameChange: (name: string) => void;
    canEdit: boolean;
    demo: boolean;
    state: SaveState;
    saveError?: string;
};

export function LineTitle({ name, onNameChange, canEdit, demo, state, saveError }: Props) {
    return (
        <div className="flex flex-wrap items-center gap-3">
            <h1>
                <input
                    value={name}
                    onChange={(event) => onNameChange(event.target.value)}
                    aria-label="Line name"
                    readOnly={!canEdit}
                    className="font-display hover:bg-muted focus:bg-muted field-sizing-content min-w-8 rounded-sm bg-transparent text-3xl font-semibold outline-none"
                />
            </h1>
            {demo && <span className="text-muted-foreground text-sm">Demo, nothing is saved</span>}
            {canEdit && !demo && (
                <span role="status" aria-live="polite" className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
                    {state === 'saved' && (
                        <>
                            <Check className="text-good size-3.5" strokeWidth={3} />
                            All changes saved
                        </>
                    )}
                    {state === 'dirty' && 'Unsaved changes'}
                    {state === 'saving' && (
                        <>
                            <Loader2 className="size-3.5 animate-spin" />
                            Saving
                        </>
                    )}
                    {state === 'error' && <span className="text-destructive">{saveError ?? 'Could not save'}</span>}
                </span>
            )}
        </div>
    );
}
