import { Button } from '@/components/ui/button';
import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export type Umami = { src: string; id: string };

const KEY = 'analytics-consent';
const EVENT = 'analytics-consent-reset';

export const resetAnalyticsConsent = () => {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
};

export function AnalyticsConsent({ umami }: { umami: Umami }) {
    const [choice, setChoice] = useState(() => localStorage.getItem(KEY));

    useEffect(() => {
        const reset = () => setChoice(null);
        window.addEventListener(EVENT, reset);

        return () => window.removeEventListener(EVENT, reset);
    }, []);

    useEffect(() => {
        if (choice !== 'granted') {
            return;
        }

        const script = document.createElement('script');
        script.defer = true;
        script.src = umami.src;
        script.dataset.websiteId = umami.id;
        document.head.appendChild(script);

        return () => script.remove();
    }, [choice, umami]);

    const decide = (value: 'granted' | 'denied') => {
        localStorage.setItem(KEY, value);
        setChoice(value);
    };

    if (choice) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-label="Analytics"
            className="bg-background fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-lg border p-4 shadow-lg"
        >
            <p className="text-sm">
                May we measure which pages are visited with Umami? It helps us improve the planner. The data is anonymous and never used for ads.{' '}
                <Link href={route('privacy')} className="underline">
                    Privacy statement
                </Link>
            </p>
            <div className="mt-3 flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => decide('denied')}>
                    Decline
                </Button>
                <Button size="sm" onClick={() => decide('granted')}>
                    Accept
                </Button>
            </div>
        </div>
    );
}
