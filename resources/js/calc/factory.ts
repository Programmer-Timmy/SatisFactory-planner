import { calculateLine } from './line';
import type { GameData, ItemRate, Line, LineResult } from './types';

export interface LineImport {
    importingLineId: number;
    exportingLineId: number;
    itemId: number;
    rate: number;
}

export interface Allocation {
    exportingLineId: number;
    itemId: number;
    rate: number;
}

export interface FactoryLineResult extends LineResult {
    allocated: Allocation[];
    missing: ItemRate[];
}

export interface PowerPlant {
    buildingId: number;
    count: number;
    clockSpeed: number;
}

const AUGMENTER_BONUS: Record<string, number> = {
    Build_AlienPowerBuilding_C: 0.1,
    Build_AlienPowerBuilding_C_Boosted: 0.3,
};

export function calculateFactory(lines: Line[], imports: LineImport[], data: GameData): Map<number, FactoryLineResult> {
    const base = new Map(lines.map((line) => [line.id, calculateLine(line, data)]));
    const available = new Map<string, number>();

    for (const [lineId, result] of base) {
        for (const item of result.exports) available.set(`${lineId}:${item.itemId}`, item.rate);
    }

    const results = new Map<number, FactoryLineResult>();

    for (const line of lines) {
        const result = base.get(line.id)!;
        const allocated: Allocation[] = [];
        const missing = result.imports.map((item) => {
            let remaining = item.rate;

            for (const choice of imports.filter((row) => row.importingLineId === line.id && row.itemId === item.itemId)) {
                const key = `${choice.exportingLineId}:${choice.itemId}`;
                const take = Math.min(choice.rate, remaining, available.get(key) ?? 0);
                if (take <= 0) continue;
                available.set(key, (available.get(key) ?? 0) - take);
                allocated.push({ exportingLineId: choice.exportingLineId, itemId: choice.itemId, rate: take });
                remaining -= take;
            }

            return { itemId: item.itemId, rate: remaining };
        });

        results.set(line.id, { ...result, allocated, missing: missing.filter((item) => item.rate > 1e-6) });
    }

    return results;
}

export function powerProduction(plants: PowerPlant[], data: GameData): number {
    const buildings = new Map(data.buildings.map((building) => [building.id, building]));
    let bonus = 1;
    let total = 0;

    for (const plant of plants) {
        const building = buildings.get(plant.buildingId);
        if (!building) continue;
        bonus += (AUGMENTER_BONUS[building.class_name] ?? 0) * plant.count;
        total += building.power_generation * plant.count * (plant.clockSpeed / 100);
    }

    return total * bonus;
}
