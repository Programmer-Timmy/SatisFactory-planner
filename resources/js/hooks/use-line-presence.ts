import { sendSocketId, xsrfToken } from '@/services/lines';
import type Echo from 'laravel-echo';
import { useEffect, useRef, useState } from 'react';

export interface PresentUser {
    id: number;
    name: string;
}

type Signals = {
    onSaved: () => void;
    onDeleted: () => void;
    onJoin: () => void;
    onConnection: (connected: boolean) => void;
};

export function useLinePresence(key: string | null, factoryId: number, lineId: number, signals: Signals) {
    const [users, setUsers] = useState<PresentUser[]>([]);
    const latest = useRef(signals);
    latest.current = signals;

    useEffect(() => {
        if (!key) return;

        let echo: Echo<'reverb'> | undefined;
        let cancelled = false;
        const stopSending = sendSocketId(() => echo?.socketId());

        Promise.all([import('laravel-echo'), import('pusher-js')]).then(([{ default: Echo }, { default: Pusher }]) => {
            if (cancelled) return;

            echo = new Echo({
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
            echo.connector.onConnectionChange((status) => {
                if (status === 'connected') return;
                latest.current.onConnection(false);
                setUsers([]);
            });
            echo.join(`factories.${factoryId}.lines.${lineId}`)
                .here((all: PresentUser[]) => {
                    setUsers(all);
                    latest.current.onConnection(true);
                    latest.current.onJoin();
                })
                .joining((user: PresentUser) => setUsers((all) => [...all, user]))
                .leaving((user: PresentUser) => setUsers((all) => all.filter(({ id }) => id !== user.id)))
                .error(() => latest.current.onConnection(false))
                .listen('.LineSaved', () => latest.current.onSaved())
                .listen('.LineDeleted', () => latest.current.onDeleted());
        });

        return () => {
            cancelled = true;
            stopSending();
            echo?.disconnect();
            setUsers([]);
        };
    }, [key, factoryId, lineId]);

    return users;
}
