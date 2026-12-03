import type { LineResult } from '@/calc';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import type { StepRow } from '@/types/models';
import dagre from '@dagrejs/dagre';
import type { Edge, MarkerType, Node } from '@xyflow/react';

export const WIDTH = 220;
export const HEIGHT = 64;

export type NodeData = { title: string; sub: string; icon: string; rate: number; tone: string };

export type Point = { x: number; y: number };
export type EdgeData = { points: Point[]; label: Point; text: string; rate: number; loop?: boolean };

export function buildGraph(game: GameLookup, steps: StepRow[], result: LineResult) {
    const nodes = new Map<string, Node<NodeData>>();
    const key = (index: number | null, itemId: number, side: 'in' | 'out') =>
        index === null ? `${side === 'in' ? 'import' : 'export'}-${itemId}` : `recipe-${steps[index].recipe_id}`;
    const addNode = (id: string, data: NodeData) => {
        const existing = nodes.get(id);
        if (existing) existing.data = { ...existing.data, rate: existing.data.rate + data.rate, sub: data.sub.replace(/^[\d.,]+/, '') };
        else nodes.set(id, { id, type: 'item', position: { x: 0, y: 0 }, data });
    };

    steps.forEach((step, index) => {
        const recipe = game.recipe.get(step.recipe_id);
        const building = recipe && game.building.get(recipe.building_id);
        const product = recipe && game.item.get(recipe.products[0].item_id);
        if (!recipe || !building) return;
        const id = key(index, 0, 'out');
        const machines = steps.reduce((sum, other, i) => (other.recipe_id === step.recipe_id ? sum + result.steps[i].machines : sum), 0);
        const rate = steps.reduce((sum, other) => (other.recipe_id === step.recipe_id ? sum + Number(other.rate) : sum), 0);
        nodes.set(id, {
            id,
            type: 'item',
            position: { x: 0, y: 0 },
            data: {
                title: recipe.name.replace(' (Alternate)', ''),
                sub: `${fmt(machines)} × ${building.name}`,
                icon: product ? iconUrl(product.class_name) : buildingIconUrl(building.class_name),
                rate,
                tone: 'border-primary/70',
            },
        });
    });

    const edges = new Map<string, Edge>();
    result.flows.forEach((flow) => {
        const item = game.item.get(flow.itemId);
        if (!item) return;
        if (flow.from === null)
            addNode(key(null, flow.itemId, 'in'), {
                title: item.name,
                sub: 'Input',
                icon: iconUrl(item.class_name),
                rate: flow.rate,
                tone: 'border-warn',
            });
        if (flow.to === null)
            addNode(key(null, flow.itemId, 'out'), {
                title: item.name,
                sub: 'Left over',
                icon: iconUrl(item.class_name),
                rate: flow.rate,
                tone: 'border-good',
            });
        const source = flow.from === null ? key(null, flow.itemId, 'in') : key(flow.from, flow.itemId, 'out');
        const target = flow.to === null ? key(null, flow.itemId, 'out') : key(flow.to, flow.itemId, 'in');
        const id = `${source}>${target}>${flow.itemId}`;
        const rate = ((edges.get(id)?.data as EdgeData | undefined)?.rate ?? 0) + flow.rate;
        edges.set(id, {
            id,
            type: 'flow',
            source,
            target,
            data: { rate, text: `${item.name} ${fmt(rate)}/min`, points: [], label: { x: 0, y: 0 } },
            markerEnd: { type: 'arrowclosed' as MarkerType },
        });
    });

    const valid = [...edges.values()].filter((edge) => nodes.has(edge.source) && nodes.has(edge.target));
    const rateOf = (edge: Edge) => (edge.data as EdgeData).rate;
    const next = new Map<string, string[]>();
    const reaches = (from: string, to: string, seen = new Set<string>()): boolean =>
        from === to || (!seen.has(from) && seen.add(from) && (next.get(from) ?? []).some((child) => reaches(child, to, seen)));
    const forward = valid
        .sort((a, b) => rateOf(b) - rateOf(a))
        .filter((edge) => {
            if (reaches(edge.target, edge.source)) return false;
            next.set(edge.source, [...(next.get(edge.source) ?? []), edge.target]);

            return true;
        });
    const loops = valid.filter((edge) => !forward.includes(edge));

    const graph = new dagre.graphlib.Graph({ multigraph: true });
    graph.setGraph({ rankdir: 'LR', nodesep: 30, ranksep: 110 });
    graph.setDefaultEdgeLabel(() => ({}));
    nodes.forEach((node) => graph.setNode(node.id, { width: WIDTH, height: HEIGHT }));
    forward.forEach((edge) => graph.setEdge(edge.source, edge.target, { width: 170, height: 20 }, edge.id));
    dagre.layout(graph);
    nodes.forEach((node) => {
        const { x, y } = graph.node(node.id);
        node.position = { x: x - WIDTH / 2, y: y - HEIGHT / 2 };
    });
    forward.forEach((edge) => {
        const { points, x, y } = graph.edge(edge.source, edge.target, edge.id);
        const from = graph.node(edge.source);
        const to = graph.node(edge.target);
        edge.data = {
            ...(edge.data as EdgeData),
            points: [{ x: from.x + WIDTH / 2, y: from.y }, ...points.slice(1, -1), { x: to.x - WIDTH / 2, y: to.y }],
            label: { x, y },
        };
    });

    const bottom = Math.max(0, ...[...nodes.values()].map((node) => node.position.y + HEIGHT));
    loops.forEach((edge, index) => {
        const from = graph.node(edge.source);
        const to = graph.node(edge.target);
        const start = { x: from.x + WIDTH / 2, y: from.y };
        const end = { x: to.x - WIDTH / 2, y: to.y };
        const lane = bottom + 40 + index * 24;
        edge.data = {
            ...(edge.data as EdgeData),
            loop: true,
            points: [
                start,
                { x: start.x + 40, y: start.y },
                { x: start.x + 40, y: lane },
                { x: end.x - 40, y: lane },
                { x: end.x - 40, y: end.y },
                end,
            ],
            label: { x: (start.x + end.x) / 2, y: lane },
        };
    });

    return { nodes: [...nodes.values()], edges: valid, loops: loops.length };
}

export function arrowsAlong(points: Point[], spacing = 110) {
    const arrows: { x: number; y: number; angle: number }[] = [];
    const length = points.slice(1).reduce((sum, point, i) => sum + Math.hypot(point.x - points[i].x, point.y - points[i].y), 0);
    let travelled = 0;
    let next = spacing / 2;

    points.slice(1).forEach((point, i) => {
        const start = points[i];
        const segment = Math.hypot(point.x - start.x, point.y - start.y);
        while (segment > 0 && next <= travelled + segment && next < length - 24) {
            const t = (next - travelled) / segment;
            arrows.push({
                x: start.x + (point.x - start.x) * t,
                y: start.y + (point.y - start.y) * t,
                angle: (Math.atan2(point.y - start.y, point.x - start.x) * 180) / Math.PI,
            });
            next += spacing;
        }
        travelled += segment;
    });

    return arrows;
}
