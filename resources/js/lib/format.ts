export const fmt = (value: number, digits = 1) => new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value);

export const iconUrl = (className: string) => `/images/items/${className.toLowerCase().replace(/_/g, '-')}_64.png`;

export const toMw = (value: number) => `${fmt(value)} MW`;
