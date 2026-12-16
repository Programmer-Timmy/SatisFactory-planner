import { renameFactory } from '@/services/factories';

export function FactoryTitle({ id, name, canEdit }: { id: number; name: string; canEdit: boolean }) {
    if (!canEdit) return <h1 className="font-display text-3xl font-semibold">{name}</h1>;

    return (
        <h1>
            <input
                key={name}
                defaultValue={name}
                maxLength={100}
                aria-label="Factory name"
                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                onBlur={(event) => {
                    const value = event.target.value.trim();
                    if (value && value !== name) renameFactory(id, value);
                    else event.target.value = name;
                }}
                className="font-display hover:bg-muted focus:bg-muted focus-visible:ring-ring/50 field-sizing-content min-w-8 rounded-sm bg-transparent text-3xl font-semibold outline-none focus-visible:ring-[3px]"
            />
        </h1>
    );
}
