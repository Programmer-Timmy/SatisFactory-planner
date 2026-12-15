import { buildPlan, extractionRate, stepPower } from './line';
import type { BuildPlan, GameBuilding, GameData, Purity } from './types';

export const MAX_CLOCK_SPEED = 250;

export const WELL = /^Build_Fracking(Smasher|Extractor)_C$/;

export function extractorsFor(data: GameData, itemId: number): GameBuilding[] {
    const item = data.items.find((candidate) => candidate.id === itemId);
    if (!item) return [];

    return data.buildings.filter((building) => building.extracts?.includes(item.class_name));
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
