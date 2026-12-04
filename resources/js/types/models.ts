export type RoleName = 'owner' | 'engineer' | 'supervisor' | 'factory_worker';

export type GoalRow = {
    id?: number;
    item_id: number;
    rate: number;
};

export type StepRow = {
    id?: number;
    recipe_id: number;
    rate: number;
    clock_speed: number;
    use_somersloop: boolean;
    is_built: boolean;
    is_tested: boolean;
};

export type ExtraPowerRow = {
    id?: number;
    building_id: number;
    count: number;
    clock_speed: number;
    fueled?: boolean;
};

export type ImportRow = {
    exporting_line_id: number;
    item_id: number;
    rate: number;
};

export type LineData = {
    id: number;
    name: string;
    is_active: boolean;
    goals: GoalRow[];
    steps: StepRow[];
    extra_power: ExtraPowerRow[];
    imports: (ImportRow & { importing_line_id: number })[];
};

export type PlantRow = {
    id?: number;
    building_id: number;
    count: number;
    clock_speed: number;
    fueled?: boolean;
};
