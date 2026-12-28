import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { GameLookup } from '@/hooks/use-game-data';
import { describeRefused, type Refused } from '@/lib/line-changes';

export function RefusedAlert({ refused, game, onDismiss }: { refused: Refused[]; game: GameLookup; onDismiss: () => void }) {
    if (!refused.length) return null;

    return (
        <Alert variant="destructive" className="mb-4">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>Not applied, someone else changed this in the meantime: {describeRefused(refused, game)}</span>
                <Button variant="outline" size="sm" onClick={onDismiss}>
                    Dismiss
                </Button>
            </AlertDescription>
        </Alert>
    );
}
