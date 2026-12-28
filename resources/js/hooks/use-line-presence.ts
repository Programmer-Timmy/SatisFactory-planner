import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { useEffect, useState } from 'react';

export interface PresentUser {
    id: number;
    name: string;
}

const xsrfToken = () => decodeURIComponent(document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1] ?? '');

export function useLinePresence(key: string | null, factoryId: number, lineId: number) {
    const [users, setUsers] = useState<PresentUser[]>([]);

    useEffect(() => {
        if (!key) return;

        const echo = new Echo({
            broadcaster: 'reverb',
            Pusher,
            key,
            wsHost: location.hostname,
            wsPort: 8080,
            wssPort: 443,
            forceTLS: location.protocol === 'https:',
            enabledTransports: ['ws', 'wss'],
            channelAuthorization: {
                transport: 'ajax',
                endpoint: '/broadcasting/auth',
                headersProvider: () => ({ 'X-XSRF-TOKEN': xsrfToken() }),
            },
        });
        echo.join(`factories.${factoryId}.lines.${lineId}`)
            .here(setUsers)
            .joining((user: PresentUser) => setUsers((all) => [...all, user]))
            .leaving((user: PresentUser) => setUsers((all) => all.filter(({ id }) => id !== user.id)));

        return () => {
            echo.disconnect();
            setUsers([]);
        };
    }, [key, factoryId, lineId]);

    return users;
}
