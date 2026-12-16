import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { unsubscribe } from '@/services/unsubscribe';
import { Head } from '@inertiajs/react';

export default function Unsubscribe({ unsubscribed }: { unsubscribed: boolean }) {
    return (
        <AppLayout>
            <Head title="Update mails" />
            <section className="mx-auto grid w-full max-w-md gap-4 px-4 py-12 text-center">
                <h1 className="font-display text-3xl font-semibold">Update mails</h1>
                <div role="status">{unsubscribed && <p>You no longer get update mails. You can switch them on again in your settings.</p>}</div>
                {!unsubscribed && (
                    <>
                        <p>Stop getting a mail when the planner gets an update?</p>
                        <Button className="justify-self-center" onClick={() => unsubscribe(window.location.href)}>
                            Unsubscribe
                        </Button>
                    </>
                )}
            </section>
        </AppLayout>
    );
}
