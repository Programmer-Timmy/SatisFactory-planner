import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Moon, Sun } from 'lucide-react';

export function AppHeader() {
    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const { appearance, updateAppearance } = useAppearance();
    const dark = document.documentElement.classList.contains('dark');

    return (
        <header className="bg-card sticky top-0 z-20 border-b">
            <div className="mx-auto flex max-w-[1280px] items-center gap-6 px-4 py-2.5">
                <Link
                    href={auth.user ? '/factories' : '/'}
                    className="font-display flex items-center gap-2.5 text-lg font-bold tracking-wide whitespace-nowrap"
                >
                    <span className="bg-primary text-primary-foreground grid size-[26px] place-items-center text-[0.8rem] [clip-path:polygon(0_0,100%_0,100%_70%,70%_100%,0_100%)]">
                        SP
                    </span>
                    <span className="hidden sm:inline">Satisfactory Planner</span>
                </Link>
                {auth.user && (
                    <nav className="hidden flex-1 gap-1 md:flex" aria-label="Main">
                        <Link href="/factories" className="rounded-sm px-2.5 py-1.5 font-medium shadow-[inset_0_-2px_0_var(--primary)]">
                            Factories
                        </Link>
                    </nav>
                )}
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
                                <button aria-label="Account menu" className="rounded-full">
                                    <Avatar className="size-[30px]">
                                        <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold">
                                            {getInitials(auth.user.name)}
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
        </header>
    );
}
