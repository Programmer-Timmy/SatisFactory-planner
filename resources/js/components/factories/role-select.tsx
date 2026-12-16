import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function RoleSelect({ label, value, onChange }: { label: string; value: string; onChange: (role: string) => void }) {
    return (
        <Select value={value} onValueChange={onChange}>
            <SelectTrigger aria-label={label} className="w-auto min-w-36">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="engineer">Engineer</SelectItem>
                <SelectItem value="supervisor">Supervisor</SelectItem>
                <SelectItem value="factory_worker">Factory worker</SelectItem>
            </SelectContent>
        </Select>
    );
}
