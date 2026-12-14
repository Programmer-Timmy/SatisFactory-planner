import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';

export default function Unsubscribe({ unsubscribed }: { unsubscribed: boolean }) {
    return (
        <AppLayout>
            <Head title="Update mails" />
            <section className="mx-auto grid w-full max-w-md gap-4 px-4 py-12 text-center">
                <h1 className="font-display text-3xl font-semibold">Update mails</h1>
                {unsubscribed ? (
                    <p>You no longer get update mails. You can switch them on again in your settings.</p>
                ) : (
                    <>
                        <p>Stop getting a mail when the planner gets an update?</p>
                        <Button className="justify-self-center" onClick={() => router.post(window.location.href)}>
                            Unsubscribe
                        </Button>
                    </>
                )}
            </section>
        </AppLayout>
    );
}
