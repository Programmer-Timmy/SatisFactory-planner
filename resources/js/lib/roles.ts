export const abilities = ['View lines and diagrams', 'Edit lines and power plants', 'Invite people and change roles', 'Delete the factory'] as const;

export const roles: { value: string; label: string; short: string; can: boolean[] }[] = [
    { value: 'owner', label: 'Owner', short: 'Full control of the factory.', can: [true, true, true, true] },
    {
        value: 'engineer',
        label: 'Engineer',
        short: 'Edits everything and manages members, but cannot delete the factory.',
        can: [true, true, true, false],
    },
    {
        value: 'supervisor',
        label: 'Supervisor',
        short: 'Edits production lines and power plants, but cannot manage members.',
        can: [true, true, false, false],
    },
    { value: 'factory_worker', label: 'Factory worker', short: 'Can look at everything but change nothing.', can: [true, false, false, false] },
];
