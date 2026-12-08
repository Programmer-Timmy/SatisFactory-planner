import type { GameData } from '@/calc';
import { calculateLine } from '@/calc';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildGraph, chainOf, type EdgeData } from '@/lib/diagram';
import { toCalcLine } from '@/lib/lines';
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
    buildings: [{ id: 1, class_name: 'Build_ConstructorMk1_C', name: 'Constructor', power_used: 4, power_generation: 0 }],
    recipes: [recipe(1, 1, 2), recipe(2, 2, 3), recipe(3, 3, 4), recipe(4, 2, 1)],
};
const game: GameLookup = {
    data,
    item: new Map(data.items.map((row) => [row.id, row])),
    building: new Map(data.buildings.map((row) => [row.id, row])),
    recipe: new Map(data.recipes.map((row) => [row.id, row])),
};

const graph = (recipeIds: number[]) => {
    const steps = recipeIds.map((recipe_id) => ({ recipe_id, rate: 10, clock_speed: 100, use_somersloop: false, is_built: false, is_tested: false }));
    const result = calculateLine(toCalcLine({ id: 1, steps, extra_power: [] }), data);

    return buildGraph(game, steps, result);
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
