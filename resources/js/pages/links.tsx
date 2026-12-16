import InputError, { errorProps } from '@/components/input-error';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { approveLink, deleteLink } from '@/services/links';
import { type SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';

interface HelpfulLink {
    id: number;
    name: string;
    description: string | null;
    url: string;
}

function SuggestDialog() {
    const [open, setOpen] = useState(false);
    const form = useForm({ name: '', url: '', description: '' });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>Suggest a link</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Suggest a link</DialogTitle>
                    <DialogDescription>An admin looks at it before it shows up here.</DialogDescription>
                </DialogHeader>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post('/links', {
                            preserveScroll: true,
                            onSuccess: () => {
                                form.reset();
                                setOpen(false);
                            },
                        });
                    }}
                >
                    <Input
                        id="link-name"
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                        placeholder="Name"
                        aria-label="Name"
                        {...errorProps('link-name', form.errors.name)}
                    />
                    <InputError field="link-name" message={form.errors.name} />
                    <Input
                        id="link-url"
                        value={form.data.url}
                        onChange={(event) => form.setData('url', event.target.value)}
                        placeholder="https://"
                        aria-label="Address"
                        {...errorProps('link-url', form.errors.url)}
                    />
                    <InputError field="link-url" message={form.errors.url} />
                    <Input
                        id="link-description"
                        value={form.data.description}
                        onChange={(event) => form.setData('description', event.target.value)}
                        placeholder="What is it good for?"
                        aria-label="Description"
                        {...errorProps('link-description', form.errors.description)}
                    />
                    <InputError field="link-description" message={form.errors.description} />
                    <Button type="submit" disabled={form.processing || !form.data.name || !form.data.url}>
                        Send
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function Links({ links, pending }: { links: HelpfulLink[]; pending: HelpfulLink[] }) {
    const { auth } = usePage<SharedData>().props;

    return (
        <AppLayout>
            <Head title="Helpful links">
                <meta head-key="description" name="description" content="Tools and guides other Satisfactory players use next to the planner." />
            </Head>
            <section className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-12">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">Helpful links</h1>
                        <p className="text-muted-foreground">Tools and guides other players use next to the planner.</p>
                    </div>
                    {auth.user ? (
                        <SuggestDialog />
                    ) : (
                        <Button asChild>
                            <Link href="/login">Log in to suggest a link</Link>
                        </Button>
                    )}
                </div>

                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-4">
                    {links.map((link) => (
                        <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" className="group">
                            <Panel className="group-hover:border-primary h-full transition-colors">
                                <CardContent className="grid gap-1.5 p-3.5">
                                    <h2 className="font-display flex items-center gap-2 text-xl font-semibold">
                                        {link.name}
                                        <ExternalLink className="text-muted-foreground size-4" aria-hidden />
                                        <span className="sr-only">(opens in a new tab)</span>
                                    </h2>
                                    {link.description && <p className="text-muted-foreground whitespace-pre-line">{link.description}</p>}
                                </CardContent>
                            </Panel>
                        </a>
                    ))}
                </div>

                {pending.length > 0 && (
                    <div className="mt-8">
                        <h2 className="font-display mb-2 text-xl font-semibold">Waiting for approval</h2>
                        <ul className="grid gap-2">
                            {pending.map((link) => (
                                <li key={link.id} className="flex flex-wrap items-center gap-3">
                                    <a href={link.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
                                        {link.name}
                                        <span className="sr-only"> (opens in a new tab)</span>
                                    </a>
                                    <span className="text-muted-foreground min-w-0 flex-1 truncate">{link.url}</span>
                                    <Button size="sm" aria-label={`Approve ${link.name}`} onClick={() => approveLink(link.id)}>
                                        Approve
                                    </Button>
                                    <Button size="sm" variant="outline" aria-label={`Delete ${link.name}`} onClick={() => deleteLink(link.id)}>
                                        Delete
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
