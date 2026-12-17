import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export function AppHeader() {
    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const { appearance, updateAppearance } = useAppearance();
    const url = usePage().url;
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
        document.addEventListener('keydown', close);
        return () => document.removeEventListener('keydown', close);
    }, []);
    const nav = [
        ['Factories', '/factories'],
        ['Items', '/items'],
        ['Links', '/links'],
        ['Changelog', '/changelog'],
        ...(auth.user?.is_admin ? [['Admin', '/admin']] : []),
    ];
    const dark = document.documentElement.classList.contains('dark');

    return (
        <>
            <a
                href="#main"
                className="bg-background text-foreground focus-visible:ring-ring sr-only z-50 rounded-sm px-3 py-2 font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus-visible:ring-2"
            >
                Skip to main content
            </a>
            <header className="bg-card sticky top-0 z-20 border-b">
                <div className="mx-auto flex max-w-[1280px] items-center gap-6 px-4 py-2.5">
                    <Link
                        href={auth.user ? '/factories' : '/'}
                        className="font-display flex items-center gap-2.5 text-lg font-bold tracking-wide whitespace-nowrap"
                    >
                        <span className="bg-primary text-primary-foreground grid size-[26px] place-items-center text-[0.8rem] [clip-path:polygon(0_0,100%_0,100%_70%,70%_100%,0_100%)]">
                            SP
                        </span>
                        <span className="sr-only sm:not-sr-only">Satisfactory Planner</span>
                    </Link>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="sm:hidden"
                        aria-label="Menu"
                        aria-expanded={open}
                        aria-controls="mobile-nav"
                        onClick={() => setOpen(!open)}
                    >
                        {open ? <X /> : <Menu />}
                    </Button>
                    <nav className="hidden flex-1 gap-1 overflow-x-auto sm:flex" aria-label="Main">
                        {nav.map(([label, href]) => (
                            <Link
                                key={href}
                                href={href}
                                aria-current={url.startsWith(href) ? 'page' : undefined}
                                className={cn(
                                    'focus-visible:ring-ring rounded-sm px-2.5 py-1.5 font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset',
                                    url.startsWith(href) && 'shadow-[inset_0_-2px_0_var(--primary)]',
                                )}
                            >
                                {label}
                            </Link>
                        ))}
                    </nav>
                    <div className="ml-auto flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                            onClick={() => updateAppearance(appearance === 'dark' || dark ? 'light' : 'dark')}
                        >
                            {dark ? <Sun /> : <Moon />}
                        </Button>
                        {auth.user ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button
                                        aria-label="Account menu"
                                        className="focus-visible:ring-ring rounded-full outline-none focus-visible:ring-2"
                                    >
                                        <Avatar className="size-[30px]">
                                            <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold">
                                                {getInitials(auth.user.username)}
                                            </AvatarFallback>
                                        </Avatar>
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-56" align="end">
                                    <UserMenuContent user={auth.user} />
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <>
                                <Button variant="ghost" asChild>
                                    <Link href={route('login')}>Log in</Link>
                                </Button>
                                <Button asChild>
                                    <Link href={route('register')}>Register</Link>
                                </Button>
                            </>
                        )}
                    </div>
                </div>
                {open && (
                    <nav id="mobile-nav" className="bg-card absolute inset-x-0 top-full grid border-b shadow-md sm:hidden" aria-label="Sections">
                        {nav.map(([label, href]) => (
                            <Link
                                key={href}
                                href={href}
                                onClick={() => setOpen(false)}
                                className={cn('px-4 py-3 text-base font-medium', url.startsWith(href) && 'bg-muted')}
                            >
                                {label}
                            </Link>
                        ))}
                    </nav>
                )}
            </header>
        </>
    );
}
