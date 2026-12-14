import { buildPlan, extractionRate, stepPower } from './line';
import type { BuildPlan, GameBuilding, GameData, Purity } from './types';

export const MAX_CLOCK_SPEED = 250;

const MINER = /^Build_MinerMk\d_C$/;

const EXTRACTORS_FOR: Record<string, RegExp> = {
    Desc_LiquidOil_C: /^Build_OilPump_C$/,
    Desc_Water_C: /^Build_WaterPump_C$/,
    ...Object.fromEntries(
        ['OreIron', 'OreCopper', 'Stone', 'Coal', 'OreGold', 'RawQuartz', 'Sulfur', 'OreBauxite', 'OreUranium', 'SAM'].map((ore) => [
            `Desc_${ore}_C`,
            MINER,
        ]),
    ),
};

export function extractorsFor(data: GameData, itemId: number): GameBuilding[] {
    const item = data.items.find((candidate) => candidate.id === itemId);
    if (!item) return [];
    const match = EXTRACTORS_FOR[item.class_name];

    return match ? data.buildings.filter((building) => match.test(building.class_name) && (building.extraction_rate ?? 0) > 0) : [];
}

export interface ExtractionOption {
    building: GameBuilding;
    clockSpeed: number;
    machines: number;
    build: BuildPlan;
    buildings: number;
    power: number;
}

export function extractionOptions(data: GameData, itemId: number, purity: Purity, rate: number): ExtractionOption[] {
    return extractorsFor(data, itemId)
        .flatMap((building) =>
            [100, MAX_CLOCK_SPEED].map((clockSpeed) => {
                const perMachine = extractionRate(building, purity, clockSpeed);
                const machines = rate / perMachine;
                const build = buildPlan(machines, clockSpeed);

                return {
                    building,
                    clockSpeed,
                    machines,
                    build,
                    buildings: build.full + (build.partialClock === null ? 0 : 1),
                    power: stepPower(build, clockSpeed, building.power_used, false),
                };
            }),
        )
        .sort((a, b) => a.power - b.power);
}
