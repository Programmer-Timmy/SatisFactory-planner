import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useForm, type InertiaFormProps } from '@inertiajs/react';
import type { ReactNode } from 'react';

export function NameDialog({
    title,
    description,
    label,
    submit,
    children,
}: {
    title: string;
    description: string;
    label: string;
    submit: (form: InertiaFormProps<{ name: string }>) => void;
    children: ReactNode;
}) {
    const form = useForm({ name: '' });

    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit(form);
                    }}
                >
                    <Input
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                        placeholder="Name"
                        aria-label={label}
                    />
                    {form.errors.name && (
                        <p role="alert" className="text-destructive text-sm">
                            {form.errors.name}
                        </p>
                    )}
                    <Button type="submit" disabled={form.processing || !form.data.name}>
                        Create
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
