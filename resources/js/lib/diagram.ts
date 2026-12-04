import type { LineResult } from '@/calc';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import type { StepRow } from '@/types/models';
import dagre from '@dagrejs/dagre';
import type { Edge, Node } from '@xyflow/react';
import { curveBasis, line } from 'd3-shape';

export const WIDTH = 260;
export const HEADER = 60;
export const ROW = 26;

export type Output = { itemId: number; name: string; icon: string; rate: number };
export type NodeData = { title: string; sub: string; icon: string; rate: number; tone: string; outputs: Output[] };

const heightOf = (data: NodeData) => HEADER + data.outputs.length * ROW;

export type Point = { x: number; y: number };
export type EdgeData = { itemId: number; icon: string; points: Point[]; label: Point; text: string; rate: number; loop?: boolean };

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
                icon: buildingIconUrl(building.class_name),
                rate,
                tone: 'border-primary/70',
                outputs: [],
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
                outputs: [],
            });
        if (flow.to === null)
            addNode(key(null, flow.itemId, 'out'), {
                title: item.name,
                sub: 'Left over',
                icon: iconUrl(item.class_name),
                rate: flow.rate,
                tone: 'border-good',
                outputs: [],
            });
        const source = flow.from === null ? key(null, flow.itemId, 'in') : key(flow.from, flow.itemId, 'out');
        const target = flow.to === null ? key(null, flow.itemId, 'out') : key(flow.to, flow.itemId, 'in');
        const id = `${source}>${target}>${flow.itemId}`;
        const outputs = flow.from === null ? undefined : nodes.get(source)?.data.outputs;
        const output = outputs?.find((row) => row.itemId === flow.itemId);
        if (output) output.rate += flow.rate;
        else outputs?.push({ itemId: flow.itemId, name: item.name, icon: iconUrl(item.class_name), rate: flow.rate });
        const rate = ((edges.get(id)?.data as EdgeData | undefined)?.rate ?? 0) + flow.rate;
        edges.set(id, {
            id,
            type: 'flow',
            source,
            target,
            sourceHandle: outputs ? `out-${flow.itemId}` : undefined,
            data: {
                itemId: flow.itemId,
                icon: iconUrl(item.class_name),
                rate,
                text: `${item.name} ${fmt(rate)}/min`,
                points: [],
                label: { x: 0, y: 0 },
            },
        });
    });

    const valid = [...edges.values()].filter((edge) => nodes.has(edge.source) && nodes.has(edge.target));
    const dataOf = (edge: Edge) => edge.data as EdgeData;
    const rateOf = (edge: Edge) => dataOf(edge).rate;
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
    nodes.forEach((node) => graph.setNode(node.id, { width: WIDTH, height: heightOf(node.data) }));
    forward.forEach((edge) => graph.setEdge(edge.source, edge.target, { width: 170, height: 20 }, edge.id));
    dagre.layout(graph);
    nodes.forEach((node) => {
        const { x, y } = graph.node(node.id);
        node.position = { x: x - WIDTH / 2, y: y - heightOf(node.data) / 2 };
        const targetY = (itemId: number) => {
            const ys = valid.filter((edge) => edge.source === node.id && dataOf(edge).itemId === itemId).map((edge) => graph.node(edge.target).y);

            return ys.reduce((sum, value) => sum + value, 0) / ys.length;
        };
        node.data.outputs.sort((a, b) => targetY(a.itemId) - targetY(b.itemId));
    });
    const start = (edge: Edge) => {
        const node = nodes.get(edge.source)!;
        const index = node.data.outputs.findIndex((output) => output.itemId === dataOf(edge).itemId);
        const y = index < 0 ? graph.node(edge.source).y : node.position.y + HEADER + index * ROW + ROW / 2;

        return { x: node.position.x + WIDTH, y };
    };
    forward.forEach((edge) => {
        const { points, x, y } = graph.edge(edge.source, edge.target, edge.id);
        const to = graph.node(edge.target);
        edge.data = {
            ...(edge.data as EdgeData),
            points: [start(edge), ...points.slice(1, -1), { x: to.x - WIDTH / 2, y: to.y }],
            label: { x, y },
        };
    });

    const bottom = Math.max(0, ...[...nodes.values()].map((node) => node.position.y + heightOf(node.data)));
    loops.forEach((edge, index) => {
        const to = graph.node(edge.target);
        const begin = start(edge);
        const end = { x: to.x - WIDTH / 2, y: to.y };
        const lane = bottom + 40 + index * 24;
        edge.data = {
            ...(edge.data as EdgeData),
            loop: true,
            points: [
                begin,
                { x: begin.x + 40, y: begin.y },
                { x: begin.x + 40, y: lane },
                { x: end.x - 40, y: lane },
                { x: end.x - 40, y: end.y },
                end,
            ],
            label: { x: (begin.x + end.x) / 2, y: lane },
        };
    });

    return { nodes: [...nodes.values()], edges: valid, loops: loops.length };
}

export function edgePath(points: Point[], loop = false) {
    if (!loop) {
        const steady = points.filter((point, i) => i === 0 || point.x > points[i - 1].x);

        return (
            line<Point>()
                .x((point) => point.x)
                .y((point) => point.y)
                .curve(curveBasis)(steady) ?? ''
        );
    }

    return points.reduce((d, point, i) => {
        if (i === 0) return `M${point.x},${point.y}`;
        const next = points[i + 1];
        if (!next) return `${d} L${point.x},${point.y}`;

        return `${d} Q${point.x},${point.y} ${(point.x + next.x) / 2},${(point.y + next.y) / 2}`;
    }, '');
}
