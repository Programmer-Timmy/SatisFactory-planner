import { Label } from '@/components/panel';
import { abilities, roles } from '@/lib/roles';
import { Check, Minus } from 'lucide-react';

export function RoleGuide() {
    return (
        <div className="grid gap-2">
            <Label>What each role can do</Label>
            <table className="w-full text-xs">
                <thead>
                    <tr className="text-muted-foreground border-b text-left">
                        <th className="py-1 pr-2 font-medium">
                            <span className="sr-only">Permission</span>
                        </th>
                        {roles.map((role) => (
                            <th key={role.value} className="px-1 py-1 text-center font-medium" title={role.short}>
                                {role.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {abilities.map((ability, row) => (
                        <tr key={ability} className="border-b last:border-b-0">
                            <td className="py-1.5 pr-2">{ability}</td>
                            {roles.map((role) => (
                                <td key={role.value} className="px-1 text-center">
                                    {role.can[row] ? (
                                        <Check className="text-good mx-auto size-4" aria-label="Yes" />
                                    ) : (
                                        <Minus className="text-muted-foreground mx-auto size-4" aria-label="No" />
                                    )}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
