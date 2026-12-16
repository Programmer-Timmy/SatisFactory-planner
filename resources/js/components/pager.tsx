import { Button } from '@/components/ui/button';
import { Link } from '@inertiajs/react';

export interface Page<T> {
    data: T[];
    prev_page_url: string | null;
    next_page_url: string | null;
}

export function Pager({ page }: { page: Page<unknown> }) {
    if (!page.prev_page_url && !page.next_page_url) return null;

    return (
        <nav aria-label="Pagination" className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" disabled={!page.prev_page_url} asChild={!!page.prev_page_url}>
                {page.prev_page_url ? <Link href={page.prev_page_url}>Previous</Link> : <span>Previous</span>}
            </Button>
            <Button variant="outline" size="sm" disabled={!page.next_page_url} asChild={!!page.next_page_url}>
                {page.next_page_url ? <Link href={page.next_page_url}>Next</Link> : <span>Next</span>}
            </Button>
        </nav>
    );
}
