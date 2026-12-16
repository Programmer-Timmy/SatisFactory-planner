import { useState } from 'react';

const STORAGE_KEY = 'line-view';

export function useLineViewPreference() {
    const [table, setTable] = useState(() => {
        try {
            return localStorage.getItem(STORAGE_KEY) === 'table';
        } catch {
            return false;
        }
    });

    const choose = (next: boolean) => {
        setTable(next);
        try {
            localStorage.setItem(STORAGE_KEY, next ? 'table' : 'cards');
        } catch {
            /* the choice just is not remembered */
        }
    };

    return [table, choose] as const;
}
