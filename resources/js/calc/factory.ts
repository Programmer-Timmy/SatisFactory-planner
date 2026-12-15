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
    fueled?: boolean;
}

const AUGMENTER = 'Build_AlienPowerBuilding_C';

export function calculateFactory(lines: Line[], imports: LineImport[], data: GameData): Map<number, FactoryLineResult> {
    const base = new Map(lines.map((line) => [line.id, calculateLine(line, data)]));
    const available = new Map<string, number>();

    for (const line of lines.filter((line) => line.active !== false)) {
        for (const item of base.get(line.id)!.exports) available.set(`${line.id}:${item.itemId}`, item.rate);
    }

    const results = new Map<number, FactoryLineResult>();

    for (const line of lines) {
        const result = base.get(line.id)!;
        const allocated: Allocation[] = [];
        const missing = result.imports.map((item) => {
            let remaining = Math.max(item.rate - (result.extracted.find((row) => row.itemId === item.itemId)?.rate ?? 0), 0);
            const choices = line.active === false ? [] : imports.filter((row) => row.importingLineId === line.id && row.itemId === item.itemId);

            for (const choice of choices) {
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
        if (building.class_name === AUGMENTER) bonus += (plant.fueled ? 0.3 : 0.1) * plant.count;
        total += building.power_generation * plant.count * (plant.clockSpeed / 100);
    }

    return total * bonus;
}
