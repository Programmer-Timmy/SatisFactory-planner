import { AdminPage } from '@/components/admin-page';
import { PeriodChoice } from '@/components/admin-widgets';
import { DayChart, type Day } from '@/components/day-chart';
import { Label, Num, Panel } from '@/components/panel';
import { CardContent } from '@/components/ui/card';
import { Link } from '@inertiajs/react';

interface Props {
    days: number;
    counts: { users: number; failed_logins: number; errors: number };
    charts: { users: Day[]; logins: Day[]; errors: Day[] };
}

export default function Index({ days, counts, charts }: Props) {
    const pages = [
        ['Users', '/admin/users', 'Search users, make admins and delete accounts.', <Num key="n" value={counts.users} unit="users" />, 'Total'],
        [
            'Login attempts',
            '/admin/logins',
            'Who logged in, and who failed.',
            <Num key="n" value={counts.failed_logins} unit="failed in 24 h" />,
            'Last 24 hours',
        ],
        [
            'Errors',
            '/admin/errors',
            'Pages that were not found or not allowed.',
            <Num key="n" value={counts.errors} unit="in 24 h" />,
            'Last 24 hours',
        ],
        ['Site settings', '/admin/settings', 'Maintenance mode and the update mail.', null],
    ] as const;

    return (
        <AdminPage title="Admin">
            <div className="mb-4">
                <PeriodChoice days={days} />
            </div>
            <div className="mb-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,380px),1fr))] gap-4">
                <DayChart
                    title="New users"
                    description="Accounts created per day."
                    series={[{ name: 'New users', color: 'var(--series-1)' }]}
                    days={charts.users}
                />
                <DayChart
                    title="Logins"
                    description="Login attempts per day."
                    series={[
                        { name: 'Successful', color: 'var(--series-1)' },
                        { name: 'Failed', color: 'var(--series-2)' },
                    ]}
                    days={charts.logins}
                />
                <DayChart
                    title="Errors"
                    description="Pages not found or not allowed per day."
                    series={[
                        { name: 'Not found (404)', color: 'var(--series-1)' },
                        { name: 'Not allowed (403)', color: 'var(--series-2)' },
                    ]}
                    days={charts.errors}
                />
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
                {pages.map(([title, href, description, number, period]) => (
                    <Link key={href} href={href} className="group">
                        <Panel className="group-hover:border-primary h-full transition-colors">
                            <CardContent className="grid gap-2 p-3.5">
                                <h2 className="font-display text-xl font-semibold">{title}</h2>
                                <p className="text-muted-foreground">{description}</p>
                                {number && (
                                    <div>
                                        <Label>{period}</Label>
                                        {number}
                                    </div>
                                )}
                            </CardContent>
                        </Panel>
                    </Link>
                ))}
            </div>
        </AdminPage>
    );
}
