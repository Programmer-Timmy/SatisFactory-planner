import { AdminPage } from '@/components/admin-page';
import { Choice, PeriodChoice, Tiles, TopList } from '@/components/admin-widgets';
import { DayChart, type Day } from '@/components/day-chart';
import { Pager, type Page } from '@/components/pager';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { timeAgo } from '@/lib/format';

interface Row {
    id: number;
    status: number;
    url: string;
    referrer: string | null;
    user: { id: number; username: string } | null;
    ip_address: string | null;
    created_at: string;
}

interface Props {
    errors: Page<Row>;
    days: number;
    status: number | null;
    totals: { not_found: number; forbidden: number };
    chart: Day[];
    topUrls: { name: string; total: number }[];
}

export default function Errors({ errors, days, status, totals, chart, topUrls }: Props) {
    const params = { days, status };

    return (
        <AdminPage title="Errors" description="Pages that were not found (404) or not allowed (403). Kept for 90 days.">
            <div className="grid gap-4">
                <Tiles
                    tiles={[
                        { label: 'Not found (404)', value: totals.not_found.toLocaleString('en') },
                        { label: 'Not allowed (403)', value: totals.forbidden.toLocaleString('en'), tone: totals.forbidden > 0 ? 'warn' : undefined },
                    ]}
                />
                <PeriodChoice days={days} params={params} />
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-4">
                    <DayChart
                        title="Errors"
                        description="Pages not found or not allowed per day."
                        series={[
                            { name: 'Not found (404)', color: 'var(--series-1)' },
                            { name: 'Not allowed (403)', color: 'var(--series-2)' },
                        ]}
                        days={chart}
                    />
                    <TopList
                        title="Most requested"
                        description="Addresses that failed most often in this period."
                        rows={topUrls}
                        empty="No errors in this period."
                    />
                </div>
                <Choice
                    label="Show"
                    name="status"
                    value={status ? String(status) : 'all'}
                    params={params}
                    options={[
                        ['all', 'All'],
                        ['404', 'Not found'],
                        ['403', 'Not allowed'],
                    ]}
                />
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>When</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Address</TableHead>
                            <TableHead>Came from</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>IP address</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {errors.data.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="text-muted-foreground py-6 text-center">
                                    Nothing to show.
                                </TableCell>
                            </TableRow>
                        )}
                        {errors.data.map((error) => (
                            <TableRow key={error.id}>
                                <TableCell>{timeAgo(error.created_at)}</TableCell>
                                <TableCell className="font-mono">{error.status}</TableCell>
                                <TableCell className="max-w-72 truncate" title={error.url}>
                                    {error.url}
                                </TableCell>
                                <TableCell className="max-w-56 truncate">{error.referrer ?? '-'}</TableCell>
                                <TableCell>{error.user?.username ?? '-'}</TableCell>
                                <TableCell className="font-mono">{error.ip_address}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <Pager page={errors} />
            </div>
        </AdminPage>
    );
}
