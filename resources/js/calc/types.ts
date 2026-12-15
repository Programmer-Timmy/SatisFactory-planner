export interface GameItem {
    id: number;
    class_name: string;
    name: string;
    form: string;
}

export interface GameBuilding {
    id: number;
    class_name: string;
    name: string;
    power_used: number;
    power_generation: number;
    extraction_rate?: number;
    extracts?: string[] | null;
    somersloop_slots?: number;
    can_overclock?: boolean;
}

export interface RecipeLine {
    item_id: number;
    rate: number;
}

export interface GameRecipe {
    id: number;
    class_name: string;
    name: string;
    is_alternate: boolean;
    building_id: number;
    power_used?: number | null;
    ingredients: RecipeLine[];
    products: RecipeLine[];
}

export interface GameData {
    version: string;
    items: GameItem[];
    buildings: GameBuilding[];
    recipes: GameRecipe[];
}

export interface Step {
    recipeId: number;
    rate: number;
    clockSpeed: number;
    somersloops: number;
}

export interface ExtraPower {
    buildingId: number;
    count: number;
    clockSpeed: number;
}

export type Purity = 'impure' | 'normal' | 'pure';

export interface Extractor {
    itemId: number;
    buildingId: number;
    purity: Purity;
    count: number;
    clockSpeed: number;
}

export interface Line {
    id: number;
    active?: boolean;
    steps: Step[];
    extraPower: ExtraPower[];
    extractors?: Extractor[];
    imports?: { lineId: number; itemId: number; rate: number }[];
}

export interface ItemRate {
    itemId: number;
    rate: number;
}

export interface BuildPlan {
    full: number;
    clock: number;
    partialClock: number | null;
}

export interface StepResult {
    machines: number;
    build: BuildPlan;
    power: number;
    needs: ItemRate[];
    used: number;
    left: number;
    byproduct: { itemId: number; rate: number; used: number; left: number } | null;
}

export interface Flow {
    from: number | null;
    to: number | null;
    itemId: number;
    rate: number;
    supplier?: `mined:${number}` | number;
}

export interface LineResult {
    steps: StepResult[];
    flows: Flow[];
    imports: ItemRate[];
    exports: ItemRate[];
    extracted: ItemRate[];
    power: number;
}
