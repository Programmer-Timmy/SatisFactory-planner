import { AdminPage } from '@/components/admin-page';
import { AdminSearch } from '@/components/admin-search';
import { Choice, PeriodChoice, Tiles, TopList } from '@/components/admin-widgets';
import { DayChart, type Day } from '@/components/day-chart';
import { Pager, type Page } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { timeAgo } from '@/lib/format';

interface Attempt {
    id: number;
    email: string;
    successful: boolean;
    ip_address: string | null;
    created_at: string;
}

interface Props {
    attempts: Page<Attempt>;
    days: number;
    result: string;
    search: string;
    totals: { successful: number; failed: number; people: number };
    chart: Day[];
    topFailed: { name: string; total: number }[];
}

export default function Logins({ attempts, days, result, search, totals, chart, topFailed }: Props) {
    const params = { days, result, search };
    const all = totals.successful + totals.failed;
    const failedShare = all ? Math.round((totals.failed / all) * 100) : 0;

    return (
        <AdminPage title="Login attempts" description="Kept for 90 days.">
            <div className="grid gap-4">
                <Tiles
                    tiles={[
                        { label: 'Successful', value: totals.successful.toLocaleString('en') },
                        {
                            label: 'Failed',
                            value: totals.failed.toLocaleString('en'),
                            unit: `${failedShare}% of attempts`,
                            tone: failedShare >= 30 ? 'warn' : undefined,
                        },
                        { label: 'People signed in', value: totals.people.toLocaleString('en') },
                    ]}
                />
                <PeriodChoice days={days} params={params} />
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-4">
                    <DayChart
                        title="Logins"
                        description="Login attempts per day."
                        series={[
                            { name: 'Successful', color: 'var(--series-1)' },
                            { name: 'Failed', color: 'var(--series-2)' },
                        ]}
                        days={chart}
                    />
                    <TopList
                        title="Most failed from"
                        description="IP addresses with the most failed attempts."
                        rows={topFailed}
                        empty="No failed attempts in this period."
                    />
                </div>

                <AdminSearch path="/admin/logins" params={params} search={search} placeholder="Search email">
                    <Choice
                        label="Show"
                        name="result"
                        value={result}
                        params={params}
                        options={[
                            ['all', 'All'],
                            ['failed', 'Failed only'],
                        ]}
                    />
                </AdminSearch>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>When</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Result</TableHead>
                            <TableHead>IP address</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {attempts.data.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={4} className="text-muted-foreground py-6 text-center">
                                    Nothing to show.
                                </TableCell>
                            </TableRow>
                        )}
                        {attempts.data.map((attempt) => (
                            <TableRow key={attempt.id}>
                                <TableCell>{timeAgo(attempt.created_at)}</TableCell>
                                <TableCell>{attempt.email}</TableCell>
                                <TableCell>
                                    {attempt.successful ? (
                                        <Badge variant="outline" className="border-good/40 bg-good/10 text-good rounded-full">
                                            Success
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="border-warn/40 bg-warn/10 text-warn rounded-full">
                                            Failed
                                        </Badge>
                                    )}
                                </TableCell>
                                <TableCell className="font-mono">{attempt.ip_address}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <Pager page={attempts} />
            </div>
        </AdminPage>
    );
}
