import { Panel } from '@/components/panel';
import { CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { iconUrl } from '@/lib/format';
import { Head, Link } from '@inertiajs/react';

interface ItemLink {
    name: string;
    class_name: string;
    slug: string;
}

export default function ItemsIndex({ items }: { items: ItemLink[] }) {
    return (
        <AppLayout>
            <Head title="Items and recipes" />
            <section className="mx-auto w-full max-w-[1100px] px-4 pt-6 pb-12">
                <h1 className="font-display mb-2 text-3xl font-semibold">Items and recipes</h1>
                <p className="text-muted-foreground mb-5">Every item with the recipes that make it and the recipes that use it.</p>
                <Panel>
                    <CardContent className="p-3.5">
                        <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                            {items.map((item) => (
                                <li key={item.slug}>
                                    <Link href={route('items.show', item.slug)} className="flex items-center gap-2 py-1 hover:underline">
                                        <img src={iconUrl(item.class_name)} alt="" width={24} height={24} loading="lazy" className="size-6" />
                                        {item.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Panel>
            </section>
        </AppLayout>
    );
}
