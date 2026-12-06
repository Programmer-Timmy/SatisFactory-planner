import { useEffect, useRef } from 'react';

export function useShortcuts(actions: Record<string, () => void> = {}) {
    const latest = useRef(actions);
    latest.current = actions;

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement;
            if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
            if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
            if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;

            const key = event.key.toLowerCase();
            const action = latest.current[key];
            const element = document.querySelector<HTMLElement>(`[data-shortcut="${CSS.escape(key)}"]`);
            if (!action && (!element || element.matches(':disabled'))) return;

            event.preventDefault();
            if (action) return action();
            element?.scrollIntoView({ block: 'nearest' });
            element?.click();
            setTimeout(() => document.querySelector<HTMLInputElement>('[role="dialog"] [cmdk-input]')?.focus(), 50);
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);
}
