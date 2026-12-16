import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { buildingIconUrl } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

type Building = { id: number; name: string; class_name: string };

const Label = ({ building }: { building?: Building }) =>
    building ? (
        <>
            <img loading="lazy" src={buildingIconUrl(building.class_name)} alt="" className="size-6 shrink-0" />
            <span className="truncate">{building.name}</span>
        </>
    ) : null;

export function BuildingSelect({
    buildings,
    value,
    onChange,
    disabled,
    className,
    label = 'Building',
}: {
    buildings: Building[];
    value: number;
    onChange: (id: number) => void;
    disabled?: boolean;
    className?: string;
    label?: string;
}) {
    const [open, setOpen] = useState(false);
    const selected = buildings.find((building) => building.id === value);

    return (
        <Popover open={open} onOpenChange={setOpen} modal={false}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-label={`${label}: ${selected?.name ?? 'none'}`}
                    disabled={disabled}
                    className={cn(
                        'bg-background hover:border-muted-foreground flex h-9 min-w-0 items-center gap-2 rounded-sm border px-2 text-left text-sm disabled:opacity-50',
                        className,
                    )}
                >
                    <Label building={selected} />
                    <ChevronDown className="text-muted-foreground ml-auto size-4 shrink-0" />
                </button>
            </PopoverTrigger>
            <PopoverContent aria-label={`Choose: ${label}`} align="start" className="w-[min(320px,90vw)] rounded-sm p-0">
                <Command>
                    <CommandInput placeholder="Search buildings" />
                    <CommandList className="max-h-[320px]">
                        <CommandEmpty>No building found.</CommandEmpty>
                        {buildings.map((building) => (
                            <CommandItem
                                key={building.id}
                                value={`${building.name} ${building.id}`}
                                onSelect={() => {
                                    onChange(building.id);
                                    setOpen(false);
                                }}
                                className="gap-2.5 rounded-sm"
                            >
                                <Label building={building} />
                            </CommandItem>
                        ))}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
