import type { Purity } from '@/calc';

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
    somersloops: number;
    is_built: boolean;
    is_tested: boolean;
    group_name?: string | null;
};

export type ExtraPowerRow = {
    id?: number;
    building_id: number;
    count: number;
    clock_speed: number;
    fueled?: boolean;
};

export type ExtractorRow = {
    id?: number;
    item_id: number;
    building_id: number;
    purity: Purity;
    count: number;
    clock_speed: number;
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
    updated_at?: string;
    goals: GoalRow[];
    steps: StepRow[];
    extra_power: ExtraPowerRow[];
    extractors: ExtractorRow[];
    imports: (ImportRow & { importing_line_id: number })[];
};

export type PlantRow = {
    id?: number;
    building_id: number;
    count: number;
    clock_speed: number;
    fueled?: boolean;
};
