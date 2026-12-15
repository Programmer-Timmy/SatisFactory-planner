import { Button } from '@/components/ui/button';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Plan your factories">
                <meta
                    head-key="description"
                    name="description"
                    content="Plan Satisfactory production lines, see the machines, power and imports you need, and share factories with your friends."
                />
            </Head>
            <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
                <h1 className="font-display text-5xl font-semibold">Satisfactory Planner</h1>
                <p className="text-muted-foreground max-w-md">
                    Plan production lines, see the machines, power and imports you need, and share factories with your friends.
                </p>
                <div className="flex gap-3">
                    {auth.user ? (
                        <Button asChild>
                            <Link href={route('factories.index')}>Open your factories</Link>
                        </Button>
                    ) : (
                        <>
                            <Button asChild>
                                <Link href={route('login')}>Log in</Link>
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href={route('register')}>Register</Link>
                            </Button>
                        </>
                    )}
                </div>
            </main>
        </>
    );
}
