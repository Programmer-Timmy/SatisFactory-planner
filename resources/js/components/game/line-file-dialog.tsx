import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { GameLookup } from '@/hooks/use-game-data';
import { parseLineFile, type LineContent } from '@/lib/line-file';
import { useState } from 'react';

export function LineFileDialog({
    game,
    open,
    onOpenChange,
    onImport,
}: {
    game: GameLookup;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onImport: (content: LineContent) => void;
}) {
    const [file, setFile] = useState<ReturnType<typeof parseLineFile> | null>(null);
    const [error, setError] = useState<string | null>(null);
    const close = (next: boolean) => {
        setFile(null);
        setError(null);
        onOpenChange(next);
    };
    const read = async (picked?: File) => {
        setFile(null);
        setError(null);
        if (!picked) return;
        try {
            setFile(parseLineFile(game.data, await picked.text()));
        } catch (reason) {
            setError((reason as Error).message);
        }
    };

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Import a production line</DialogTitle>
                    <DialogDescription>
                        Replaces the goals, production steps and added machines of this line. The name and the inputs from other lines stay. You can
                        undo it.
                    </DialogDescription>
                </DialogHeader>
                <Input type="file" accept=".json,application/json" aria-label="Line file" onChange={(event) => read(event.target.files?.[0])} />
                {error && (
                    <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {file && (
                    <p className="text-sm">
                        <b>{file.name}</b>: {file.goals.length} goals, {file.steps.length} steps, {file.extraPower.length} added machine rows,{' '}
                        {file.extractors.length} miner groups.
                        {file.skipped > 0 && (
                            <span className="text-warn block">{file.skipped} entries are not in the game data and are skipped.</span>
                        )}
                    </p>
                )}
                <DialogFooter>
                    <Button variant="outline" onClick={() => close(false)}>
                        Cancel
                    </Button>
                    <Button
                        disabled={!file}
                        onClick={() => {
                            if (file) onImport(file);
                            close(false);
                        }}
                    >
                        Replace this line
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
