import type { GameData } from '@/calc';
import { calculateLine } from '@/calc';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildGraph, chainOf, type EdgeData } from '@/lib/diagram';
import { toCalcLine } from '@/lib/lines';
import type { ExtractorRow } from '@/types/models';
import { describe, expect, it } from 'vitest';

const item = (id: number) => ({ id, class_name: `Desc_${id}_C`, name: `Item ${id}`, form: 'RF_SOLID' });
const recipe = (id: number, from: number, to: number) => ({
    id,
    class_name: 'Recipe_Test_C',
    name: `Recipe ${id}`,
    is_alternate: false,
    building_id: 1,
    ingredients: [{ item_id: from, rate: 10 }],
    products: [{ item_id: to, rate: 10 }],
});

const data: GameData = {
    version: 'test',
    items: [1, 2, 3, 4].map(item),
    buildings: [
        { id: 1, class_name: 'Build_ConstructorMk1_C', name: 'Constructor', power_used: 4, power_generation: 0 },
        { id: 2, class_name: 'Build_MinerMk1_C', name: 'Miner Mk.1', power_used: 5, power_generation: 0, extraction_rate: 6 },
    ],
    recipes: [recipe(1, 1, 2), recipe(2, 2, 3), recipe(3, 3, 4), recipe(4, 2, 1), recipe(5, 1, 3)],
};
const game: GameLookup = {
    data,
    item: new Map(data.items.map((row) => [row.id, row])),
    building: new Map(data.buildings.map((row) => [row.id, row])),
    recipe: new Map(data.recipes.map((row) => [row.id, row])),
};

const graph = (recipeIds: number[], extractors: ExtractorRow[] = []) => {
    const steps = recipeIds.map((recipe_id) => ({ recipe_id, rate: 10, clock_speed: 100, somersloops: 0, is_built: false, is_tested: false }));
    const result = calculateLine(toCalcLine({ id: 1, steps, extra_power: [], extractors }), data);

    return buildGraph(game, steps, result, 0, extractors);
};

describe('buildGraph', () => {
    it('lets every line run from left to right in a chain', () => {
        const { nodes, edges, loops } = graph([1, 2, 3]);
        const left = new Map(nodes.map((node) => [node.id, node.position.x]));

        expect(loops).toBe(0);
        edges.forEach((edge) => expect(left.get(edge.target)!).toBeGreaterThan(left.get(edge.source)!));
    });

    it('draws only the line that closes a loop backwards', () => {
        const { nodes, edges, loops } = graph([1, 4]);
        const left = new Map(nodes.map((node) => [node.id, node.position.x]));
        const forward = edges.filter((edge) => !(edge.data as EdgeData).loop);

        expect(loops).toBe(1);
        forward.forEach((edge) => expect(left.get(edge.target)!).toBeGreaterThan(left.get(edge.source)!));
    });
});

describe('input block', () => {
    const steps = [{ recipe_id: 1, rate: 30, clock_speed: 100, somersloops: 0, is_built: false, is_tested: false }];
    const inputRows = (extra: Parameters<typeof toCalcLine>[0]['extractors'], imports: Parameters<typeof toCalcLine>[0]['imports']) => {
        const result = calculateLine(toCalcLine({ id: 1, steps, extra_power: [], extractors: extra, imports }), data);
        const node = buildGraph(game, steps, result, 0, extra, [{ id: 7, name: 'Iron line' }] as never).nodes.find((row) => row.id === 'import-1');

        return node?.data.outputs.map((output) => [output.name, output.rate, output.symbol]);
    };
    const miner = { item_id: 1, building_id: 2, purity: 'normal' as const, count: 2, clock_speed: 100 };

    it('shows one row per miner group, per supplying line and for what is not supplied', () => {
        expect(inputRows([miner], [{ exporting_line_id: 7, item_id: 1, rate: 10 }])).toEqual([
            ['2 × Miner Mk.1, normal, 100%', 12, undefined],
            ['Iron line', 10, 'line'],
            ['Not supplied', 8, 'open'],
        ]);
    });

    it('has no rows when nothing supplies the input', () => {
        expect(inputRows([], [])).toEqual([]);
    });
});

describe('chainOf', () => {
    const edges = [
        { id: 'ab', source: 'a', target: 'b' },
        { id: 'bc', source: 'b', target: 'c' },
        { id: 'xc', source: 'x', target: 'c' },
        { id: 'ay', source: 'a', target: 'y' },
    ];

    it('follows what feeds a block and what it feeds, without side branches', () => {
        const chain = chainOf(edges, 'b');

        expect([...chain.nodes].sort()).toEqual(['a', 'b', 'c']);
        expect([...chain.edges].sort()).toEqual(['ab', 'bc']);
    });
});

describe('input node', () => {
    it('draws one line per consumer from an input that has several extractor rows', () => {
        const row = (count: number): ExtractorRow => ({ item_id: 1, building_id: 2, purity: 'normal', count, clock_speed: 100 });
        const { nodes, edges } = graph([1, 5], [row(1), row(2)]);
        const input = nodes.find((node) => node.data.sub === 'Input' && node.data.title === 'Item 1')!;
        const fromInput = edges.filter((edge) => edge.source === input.id);

        expect(input.data.outputs.length).toBeGreaterThan(1);
        expect(fromInput).toHaveLength(2);
        fromInput.forEach((edge) => expect(edge.sourceHandle).toBeUndefined());
    });
});
