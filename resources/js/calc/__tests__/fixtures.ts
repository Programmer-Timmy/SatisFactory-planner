import type { GameData } from '../types';

export const ORE = 1;
export const INGOT = 2;
export const PLATE = 3;
export const OIL = 4;
export const PLASTIC = 5;
export const RESIDUE = 6;
export const FUEL = 7;

export const data: GameData = {
    version: 'test',
    items: [],
    buildings: [
        { id: 1, class_name: 'Build_SmelterMk1_C', name: 'Smelter', power_used: 4, power_generation: 0 },
        { id: 2, class_name: 'Build_ConstructorMk1_C', name: 'Constructor', power_used: 4, power_generation: 0, somersloop_slots: 1 },
        { id: 3, class_name: 'Build_OilRefinery_C', name: 'Refinery', power_used: 30, power_generation: 0, somersloop_slots: 2 },
        { id: 4, class_name: 'Build_GeneratorCoal_C', name: 'Coal Generator', power_used: 0, power_generation: 75 },
        { id: 5, class_name: 'Build_AlienPowerBuilding_C', name: 'Augmenter', power_used: 0, power_generation: 0 },
    ],
    recipes: [
        {
            id: 1,
            class_name: 'Recipe_Test_C',
            name: 'Iron Ingot',
            is_alternate: false,
            building_id: 1,
            ingredients: [{ item_id: ORE, rate: 30 }],
            products: [{ item_id: INGOT, rate: 30 }],
        },
        {
            id: 2,
            class_name: 'Recipe_Test_C',
            name: 'Iron Plate',
            is_alternate: false,
            building_id: 2,
            ingredients: [{ item_id: INGOT, rate: 30 }],
            products: [{ item_id: PLATE, rate: 20 }],
        },
        {
            id: 3,
            class_name: 'Recipe_Test_C',
            name: 'Plastic',
            is_alternate: false,
            building_id: 3,
            ingredients: [{ item_id: OIL, rate: 30 }],
            products: [
                { item_id: PLASTIC, rate: 20 },
                { item_id: RESIDUE, rate: 10 },
            ],
        },
        {
            id: 4,
            class_name: 'Recipe_Test_C',
            name: 'Residual Fuel',
            is_alternate: false,
            building_id: 3,
            ingredients: [{ item_id: RESIDUE, rate: 60 }],
            products: [{ item_id: FUEL, rate: 40 }],
        },
    ],
};

export const step = (recipeId: number, rate: number, clockSpeed = 100, somersloops = 0) => ({ recipeId, rate, clockSpeed, somersloops });
