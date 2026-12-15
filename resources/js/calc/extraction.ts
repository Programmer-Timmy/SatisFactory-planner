import { buildPlan, extractionRate, stepPower } from './line';
import type { BuildPlan, GameBuilding, GameData, Purity } from './types';

export const MAX_CLOCK_SPEED = 250;

const MINER = /^Build_MinerMk\d_C$/;
export const WELL = /^Build_Fracking(Smasher|Extractor)_C$/;

const EXTRACTORS_FOR: Record<string, RegExp> = {
    Desc_LiquidOil_C: /^Build_(OilPump|FrackingSmasher|FrackingExtractor)_C$/,
    Desc_Water_C: /^Build_(WaterPump|FrackingSmasher|FrackingExtractor)_C$/,
    Desc_NitrogenGas_C: WELL,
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

    return match ? data.buildings.filter((building) => match.test(building.class_name)) : [];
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
        .filter((building) => !WELL.test(building.class_name))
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
                    power: stepPower(build, building.power_used, false),
                };
            }),
        )
        .sort((a, b) => a.power - b.power);
}
