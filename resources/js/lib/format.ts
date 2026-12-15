export const fmt = (value: number, digits = 1) => new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value);

export const iconUrl = (className: string) => `/images/items/${className.toLowerCase().replace(/_/g, '-')}_64.png`;

export const toMw = (value: number) => `${fmt(value)} MW`;

export const roleLabel = (role: string) => role.replace('_', ' ');

export function timeAgo(date: string): string {
    const minutes = Math.round((new Date(date).getTime() - Date.now()) / 60000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ['day', 1440],
        ['hour', 60],
        ['minute', 1],
    ];
    const [unit, size] = units.find(([, size]) => Math.abs(minutes) >= size) ?? units[2];

    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(Math.round(minutes / size), unit);
}

export const buildingIconUrl = (className: string) => iconUrl(className.replace(/^Build_/, 'Desc_'));
