import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function BuildingSelect({
    buildings,
    value,
    onChange,
    disabled,
    className,
}: {
    buildings: { id: number; name: string }[];
    value: number;
    onChange: (id: number) => void;
    disabled?: boolean;
    className?: string;
}) {
    return (
        <Select value={String(value)} onValueChange={(id) => onChange(Number(id))} disabled={disabled}>
            <SelectTrigger aria-label="Building" className={className}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {buildings.map((building) => (
                    <SelectItem key={building.id} value={String(building.id)}>
                        {building.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
