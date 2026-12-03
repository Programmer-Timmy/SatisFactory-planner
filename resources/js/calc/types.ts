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
}

export interface RecipeLine {
    item_id: number;
    rate: number;
}

export interface GameRecipe {
    id: number;
    name: string;
    is_alternate: boolean;
    building_id: number;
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
    useSomersloop: boolean;
}

export interface ExtraPower {
    buildingId: number;
    count: number;
    clockSpeed: number;
}

export interface Line {
    id: number;
    steps: Step[];
    extraPower: ExtraPower[];
}

export interface ItemRate {
    itemId: number;
    rate: number;
}

export interface BuildPlan {
    full: number;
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

export interface LineResult {
    steps: StepResult[];
    imports: ItemRate[];
    exports: ItemRate[];
    power: number;
}
