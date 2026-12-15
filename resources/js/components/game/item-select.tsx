import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { GameLookup } from '@/hooks/use-game-data';
import { iconUrl } from '@/lib/format';
import { useState, type ReactNode } from 'react';

export function ItemSelect({ game, onSelect, children }: { game: GameLookup; onSelect: (itemId: number) => void; children: ReactNode }) {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen} modal={false}>
            <PopoverTrigger asChild>{children}</PopoverTrigger>
            <PopoverContent aria-label="Choose an item" align="start" className="w-[min(320px,90vw)] rounded-sm p-0">
                <Command>
                    <CommandInput placeholder="Search items" aria-label="Search items" />
                    <CommandList className="max-h-[320px]">
                        <CommandEmpty>No item found.</CommandEmpty>
                        {game.data.items.map((item) => (
                            <CommandItem
                                key={item.id}
                                value={`${item.name} ${item.id}`}
                                onSelect={() => {
                                    onSelect(item.id);
                                    setOpen(false);
                                }}
                                className="gap-2.5 rounded-sm"
                            >
                                <img loading="lazy" src={iconUrl(item.class_name)} alt="" className="size-6" />
                                {item.name}
                            </CommandItem>
                        ))}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
