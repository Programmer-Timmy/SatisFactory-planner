import { AdminPage } from '@/components/admin-page';
import InputError, { errorProps } from '@/components/input-error';
import { Panel, PanelHeader } from '@/components/panel';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { sendUpdateMail } from '@/services/admin';
import { useForm } from '@inertiajs/react';
import { Mail, TriangleAlert } from 'lucide-react';

interface Props {
    settings: { maintenance: boolean; allowed_ips: string | null };
    release: { version: string; date: string };
    recipients: number;
    your_ip: string | null;
    status?: string;
    queue: { waiting: number; failed: number };
}

export default function Settings({ settings, release, recipients, your_ip, status, queue }: Props) {
    const form = useForm({ maintenance: settings.maintenance, allowed_ips: settings.allowed_ips ?? '' });

    return (
        <AdminPage title="Site settings">
            <div className="grid max-w-2xl gap-4">
                {status && (
                    <Alert>
                        <Mail />
                        <AlertTitle>{status}</AlertTitle>
                        <AlertDescription>They go out within a minute while the queue is being processed.</AlertDescription>
                    </Alert>
                )}
                {settings.maintenance && (
                    <Alert className="border-warn/50 bg-warn/10">
                        <TriangleAlert />
                        <AlertTitle>Maintenance mode is on</AlertTitle>
                        <AlertDescription>Visitors see a notice. You can still use the site because you are an admin.</AlertDescription>
                    </Alert>
                )}
                <Panel>
                    <PanelHeader
                        title="Maintenance mode"
                        description="Visitors see a notice. Admins and the IP addresses below can still use the site."
                    />
                    <CardContent className="grid gap-3 p-3.5">
                        <form
                            className="grid gap-3"
                            onSubmit={(event) => {
                                event.preventDefault();
                                form.put('/admin/settings', { preserveScroll: true, onSuccess: () => form.setDefaults() });
                            }}
                        >
                            <label className="flex items-center gap-3">
                                <Switch checked={form.data.maintenance} onCheckedChange={(value) => form.setData('maintenance', value)} />
                                Maintenance mode is {form.data.maintenance ? 'on' : 'off'}
                            </label>
                            <Input
                                id="allowed_ips"
                                value={form.data.allowed_ips}
                                onChange={(event) => form.setData('allowed_ips', event.target.value)}
                                placeholder="Allowed IP addresses, separated by commas"
                                aria-label="Allowed IP addresses"
                                {...errorProps('allowed_ips', form.errors.allowed_ips)}
                            />
                            {your_ip && !form.data.allowed_ips.split(/[\s,]+/).includes(your_ip) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="justify-self-start"
                                    onClick={() => form.setData('allowed_ips', [form.data.allowed_ips.trim(), your_ip].filter(Boolean).join(', '))}
                                >
                                    Add my address ({your_ip})
                                </Button>
                            )}
                            <InputError field="allowed_ips" message={form.errors.allowed_ips} />
                            <Button type="submit" className="justify-self-start" disabled={form.processing || !form.isDirty}>
                                Save
                            </Button>
                        </form>
                    </CardContent>
                </Panel>
                <Panel>
                    <PanelHeader title="Update mail" description={`Sends the changelog of version ${release.version} (${release.date}) by email.`} />
                    <CardContent className="grid gap-3 p-3.5">
                        <p className="text-muted-foreground">
                            {recipients} verified {recipients === 1 ? 'user wants' : 'users want'} updates. Mails go through the queue, which the
                            scheduler empties every minute. That needs <code>php artisan schedule:run</code> in a cron job, or{' '}
                            <code>composer dev</code> while developing.
                        </p>
                        <p className={queue.failed > 0 ? 'text-warn text-sm' : 'text-muted-foreground text-sm'}>
                            Queue: {queue.waiting} waiting, {queue.failed} failed.
                        </p>
                        <Button
                            variant="outline"
                            className="justify-self-start"
                            disabled={recipients === 0}
                            onClick={() => confirm(`Send to ${recipients} users?`) && sendUpdateMail()}
                        >
                            Send update mail
                        </Button>
                    </CardContent>
                </Panel>
            </div>
        </AdminPage>
    );
}
