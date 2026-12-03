import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';

interface FactorySummary {
    id: number;
    name: string;
    role: string;
    lines_count: number;
}

interface Props {
    factories: FactorySummary[];
    invites: { id: number; name: string; role: string }[];
}

const roleLabel = (role: string) => role.replace('_', ' ');

export default function Index({ factories, invites }: Props) {
    const form = useForm({ name: '' });

    return (
        <AppLayout>
            <Head title="Factories" />
            <div className="mx-auto w-full max-w-5xl space-y-6 p-4">
                <h1 className="font-display text-3xl font-semibold">Factories</h1>

                {invites.map((invite) => (
                    <Card key={invite.id} className="border-primary">
                        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                            <span>
                                You are invited to <strong>{invite.name}</strong> as {roleLabel(invite.role)}.
                            </span>
                            <span className="flex gap-2">
                                <Button size="sm" onClick={() => router.post(`/invites/${invite.id}`)}>
                                    Accept
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => router.delete(`/invites/${invite.id}`)}>
                                    Decline
                                </Button>
                            </span>
                        </CardContent>
                    </Card>
                ))}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {factories.map((factory) => (
                        <Link key={factory.id} href={`/factories/${factory.id}`}>
                            <Card className="hover:border-primary h-full transition-colors">
                                <CardContent className="space-y-2 py-5">
                                    <div className="font-display text-xl font-semibold">{factory.name}</div>
                                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                                        <Badge variant="secondary" className="capitalize">
                                            {roleLabel(factory.role)}
                                        </Badge>
                                        {factory.lines_count} production lines
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}

                    <Card className="border-dashed">
                        <CardContent className="py-5">
                            <form
                                className="space-y-3"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    form.post('/factories');
                                }}
                            >
                                <label htmlFor="factory-name" className="flex items-center gap-2 font-medium">
                                    <Plus className="size-4" /> New factory
                                </label>
                                <Input
                                    id="factory-name"
                                    value={form.data.name}
                                    onChange={(event) => form.setData('name', event.target.value)}
                                    placeholder="Name"
                                />
                                {form.errors.name && <p className="text-destructive text-sm">{form.errors.name}</p>}
                                <Button type="submit" disabled={form.processing || !form.data.name}>
                                    Create
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
