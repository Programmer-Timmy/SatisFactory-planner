import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ComponentProps, ReactNode } from 'react';

export function Hint({ label, side, children }: { label?: ReactNode; side?: ComponentProps<typeof TooltipContent>['side']; children: ReactNode }) {
    if (!label) return children;

    return (
        <Tooltip>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent side={side}>{label}</TooltipContent>
        </Tooltip>
    );
}
