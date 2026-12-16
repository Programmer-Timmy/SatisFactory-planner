import { Label } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { setFactoryHidden } from '@/services/factories';
import { Link } from '@inertiajs/react';

export function HiddenFactories({ factories }: { factories: { id: number; name: string }[] }) {
    if (factories.length === 0) return null;

    return (
        <div className="mt-8">
            <Label>Hidden factories</Label>
            <ul className="mt-2 grid gap-2">
                {factories.map((factory) => (
                    <li key={factory.id} className="flex items-center gap-3">
                        <Link href={`/factories/${factory.id}`} className="hover:underline">
                            {factory.name}
                        </Link>
                        <Button
                            size="sm"
                            variant="outline"
                            aria-label={`Show ${factory.name}`}
                            onClick={() => setFactoryHidden(factory.id, false, true)}
                        >
                            Show
                        </Button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
