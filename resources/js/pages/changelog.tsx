import { Panel } from '@/components/panel';
import { CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';

interface Release {
    version: string;
    date: string;
    changes: string[];
}

export default function Changelog({ releases }: { releases: Release[] }) {
    return (
        <AppLayout>
            <Head title="Changelog">
                <meta head-key="description" name="description" content="What changed in Satisfactory Planner, release by release." />
            </Head>
            <section className="mx-auto w-full max-w-[860px] px-4 pt-6 pb-12">
                <h1 className="font-display mb-5 text-3xl font-semibold">Changelog</h1>
                <div className="grid gap-4">
                    {releases.map((release) => (
                        <Panel key={release.version}>
                            <CardContent className="grid gap-2 p-3.5">
                                <h2 className="font-display text-xl font-semibold">
                                    Version {release.version} <span className="text-muted-foreground text-base font-normal">{release.date}</span>
                                </h2>
                                <ul className="list-disc space-y-1 pl-5">
                                    {release.changes.map((change) => (
                                        <li key={change}>{change}</li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Panel>
                    ))}
                </div>
            </section>
        </AppLayout>
    );
}
