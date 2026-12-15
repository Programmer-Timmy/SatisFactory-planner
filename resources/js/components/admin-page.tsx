import { Crumbs } from '@/components/panel';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';

export function AdminPage({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
    return (
        <AppLayout>
            <Head title={`${title} · Admin`} />
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <Crumbs items={title === 'Admin' ? [['Admin']] : [['Admin', '/admin'], [title]]} />
                <h1 className="font-display text-3xl font-semibold">{title}</h1>
                {description && <p className="text-muted-foreground mb-5">{description}</p>}
                <div className="mt-5">{children}</div>
            </section>
        </AppLayout>
    );
}
