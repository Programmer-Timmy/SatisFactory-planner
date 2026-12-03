import { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 0H26V18.2L18.2 26H0Z" fill="var(--primary)" />
            <text
                x="13"
                y="17"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="var(--primary-foreground)"
                fontFamily="Barlow Condensed, sans-serif"
            >
                SP
            </text>
        </svg>
    );
}
