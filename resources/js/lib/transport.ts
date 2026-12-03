import type { GameLookup } from '@/hooks/use-game-data';

const BELT_TIERS: [number, number][] = [
    [60, 1],
    [120, 2],
    [270, 3],
    [480, 4],
    [780, 5],
    [1200, 6],
];

export function transport(rate: number, fluid: boolean): { count: number; name: string; className: string } {
    if (fluid) {
        return rate <= 300
            ? { count: 1, name: 'Pipe Mk.1', className: 'Desc_Pipeline_C' }
            : { count: Math.ceil(rate / 600), name: 'Pipe Mk.2', className: 'Desc_PipelineMK2_C' };
    }

    const tier = BELT_TIERS.find(([max]) => rate <= max);

    return tier
        ? { count: 1, name: `Belt Mk.${tier[1]}`, className: `Desc_ConveyorBeltMk${tier[1]}_C` }
        : { count: Math.ceil(rate / 1200), name: 'Belt Mk.6', className: 'Desc_ConveyorBeltMk6_C' };
}

export const isFluid = (game: GameLookup, itemId: number) => ['RF_LIQUID', 'RF_GAS'].includes(game.item.get(itemId)?.form ?? '');
