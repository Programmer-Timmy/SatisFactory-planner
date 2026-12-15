import { AdminPage } from '@/components/admin-page';
import { Choice, PeriodChoice, Tiles } from '@/components/admin-widgets';
import { DayChart, type Day } from '@/components/day-chart';
import { Pager, type Page } from '@/components/pager';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { timeAgo } from '@/lib/format';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Mail } from 'lucide-react';
import { useState } from 'react';

interface Row {
    id: number;
    username: string;
    email: string;
    is_admin: boolean;
    verified: boolean;
    factories: number;
    created_at: string;
    last_login: string | null;
}

interface Props {
    users: Page<Row>;
    status?: string;
    search: string;
    filter: string;
    days: number;
    totals: { users: number; admins: number; unverified: number; updates: number };
    chart: Day[];
}

export default function Users({ users, status, search, filter, days, totals, chart }: Props) {
    const me = usePage<SharedData>().props.auth.user.id;
    const [query, setQuery] = useState(search);
    const params = { search, filter, days };

    return (
        <AdminPage title="Users" description="Everyone who has an account.">
            <div className="grid gap-4">
                {status && (
                    <Alert>
                        <Mail />
                        <AlertTitle>{status}</AlertTitle>
                    </Alert>
                )}
                <Tiles
                    tiles={[
                        { label: 'Users', value: totals.users },
                        { label: 'Admins', value: totals.admins },
                        { label: 'Unverified', value: totals.unverified, tone: totals.unverified > 0 ? 'warn' : undefined },
                        { label: 'Want updates', value: totals.updates },
                    ]}
                />
                <PeriodChoice days={days} params={params} />
                <DayChart
                    title="New users"
                    description="Accounts created per day."
                    series={[{ name: 'New users', color: 'var(--series-1)' }]}
                    days={chart}
                />

                <div className="flex flex-wrap items-center gap-4">
                    <form
                        className="flex w-full max-w-sm gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            router.get('/admin/users', { ...params, search: query }, { preserveState: true });
                        }}
                    >
                        <Input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search name or email"
                            aria-label="Search"
                        />
                        <Button type="submit" variant="outline">
                            Search
                        </Button>
                    </form>
                    <Choice
                        label="Show"
                        name="filter"
                        value={filter}
                        params={params}
                        options={[
                            ['all', 'All'],
                            ['admins', 'Admins'],
                            ['unverified', 'Unverified'],
                            ['updates', 'Want updates'],
                        ]}
                    />
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead className="text-right">Factories</TableHead>
                            <TableHead>Joined</TableHead>
                            <TableHead>Last login</TableHead>
                            <TableHead>Admin</TableHead>
                            <TableHead>
                                <span className="sr-only">Actions</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.data.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} className="text-muted-foreground py-6 text-center">
                                    No users match.
                                </TableCell>
                            </TableRow>
                        )}
                        {users.data.map((user) => (
                            <TableRow key={user.id}>
                                <TableCell className="font-medium">{user.username}</TableCell>
                                <TableCell>
                                    {user.email} {!user.verified && <Badge variant="outline">Unverified</Badge>}
                                </TableCell>
                                <TableCell className="text-right font-mono">{user.factories}</TableCell>
                                <TableCell>{timeAgo(user.created_at)}</TableCell>
                                <TableCell>{user.last_login ? timeAgo(user.last_login) : '-'}</TableCell>
                                <TableCell>
                                    <Switch
                                        checked={user.is_admin}
                                        disabled={user.id === me}
                                        aria-label={`${user.username} is admin`}
                                        onCheckedChange={(is_admin) =>
                                            router.patch(`/admin/users/${user.id}`, { is_admin }, { preserveScroll: true })
                                        }
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        aria-label={`Reset password of ${user.username}`}
                                        onClick={() => router.post(`/admin/users/${user.id}/reset-password`, {}, { preserveScroll: true })}
                                    >
                                        Reset password
                                    </Button>
                                    {user.id !== me && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            aria-label={`Delete ${user.username}`}
                                            onClick={() =>
                                                confirm(`Delete ${user.username}? Their factories go to another member or are deleted.`) &&
                                                router.delete(`/admin/users/${user.id}`, { preserveScroll: true })
                                            }
                                        >
                                            Delete
                                        </Button>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <Pager page={users} />
            </div>
        </AdminPage>
    );
}
