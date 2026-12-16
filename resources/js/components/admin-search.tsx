import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { visitAdmin, type AdminParams } from '@/services/admin';
import { useState, type ReactNode } from 'react';

export function AdminSearch({
    path,
    params,
    search,
    placeholder,
    children,
}: {
    path: string;
    params: AdminParams;
    search: string;
    placeholder: string;
    children: ReactNode;
}) {
    const [query, setQuery] = useState(search);

    return (
        <div className="flex flex-wrap items-center gap-4">
            <form
                className="flex w-full max-w-sm gap-2"
                role="search"
                onSubmit={(event) => {
                    event.preventDefault();
                    visitAdmin(path, { ...params, search: query });
                }}
            >
                <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={placeholder} aria-label="Search" />
                <Button type="submit" variant="outline">
                    Search
                </Button>
            </form>
            {children}
        </div>
    );
}
