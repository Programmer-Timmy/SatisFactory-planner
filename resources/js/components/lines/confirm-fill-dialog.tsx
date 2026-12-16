import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    stepCount: number;
    onConfirm: () => void;
};

export function ConfirmFillDialog({ open, onOpenChange, stepCount, onConfirm }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Replace all production steps?</DialogTitle>
                    <DialogDescription>
                        This line already has {stepCount} {stepCount === 1 ? 'step' : 'steps'}. Filling the full chain starts over and replaces them,
                        including their clock speeds, Somersloops and built and tested marks.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={onConfirm}>Replace steps</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
