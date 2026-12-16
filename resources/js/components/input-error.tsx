import { cn } from '@/lib/utils';
import { HTMLAttributes } from 'react';

export const errorProps = (field: string, message?: string) => (message ? { 'aria-invalid': true, 'aria-describedby': `${field}-error` } : {});

export default function InputError({
    message,
    field,
    className = '',
    ...props
}: HTMLAttributes<HTMLParagraphElement> & { message?: string; field?: string }) {
    return message ? (
        <p id={field && `${field}-error`} role="alert" {...props} className={cn('text-sm text-red-700 dark:text-red-400', className)}>
            {message}
        </p>
    ) : null;
}
