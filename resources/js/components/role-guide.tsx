import { Label } from '@/components/panel';
import { abilities, roles } from '@/lib/roles';
import { Check, Minus } from 'lucide-react';

export function RoleGuide() {
    return (
        <div className="grid gap-2">
            <Label>What each role can do</Label>
            <table className="w-full text-xs">
                <caption className="sr-only">What each role can do</caption>
                <thead>
                    <tr className="text-muted-foreground border-b text-left">
                        <th scope="col" className="py-1 pr-2 font-medium">
                            <span className="sr-only">Permission</span>
                        </th>
                        {roles.map((role) => (
                            <th key={role.value} scope="col" className="px-1 py-1 text-center font-medium">
                                {role.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {abilities.map((ability, row) => (
                        <tr key={ability} className="border-b last:border-b-0">
                            <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                                {ability}
                            </th>
                            {roles.map((role) => (
                                <td key={role.value} className="px-1 text-center">
                                    {role.can[row] ? (
                                        <>
                                            <Check className="text-good mx-auto size-4" aria-hidden />
                                            <span className="sr-only">Yes</span>
                                        </>
                                    ) : (
                                        <>
                                            <Minus className="text-muted-foreground mx-auto size-4" aria-hidden />
                                            <span className="sr-only">No</span>
                                        </>
                                    )}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <dl className="text-muted-foreground grid gap-1 text-xs">
                {roles.map((role) => (
                    <div key={role.value}>
                        <dt className="text-foreground inline font-medium">{role.label}: </dt>
                        <dd className="inline">{role.short}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}
