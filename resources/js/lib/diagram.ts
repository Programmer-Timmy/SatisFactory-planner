import { hasPurity, type LineResult } from '@/calc';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import type { ExtractorRow, StepRow } from '@/types/models';
import dagre from '@dagrejs/dagre';
import type { Edge, Node } from '@xyflow/react';

export const WIDTH = 260;
export const HEADER = 60;
export const ROW = 26;
export const FOOTER = 30;

export type Output = { id: string; name: string; icon: string; rate: number; symbol?: 'line' | 'open' };
export type NodeData = {
    title: string;
    sub: string;
    icon: string;
    rate: number;
    tone: string;
    outputs: Output[];
    inputs: number[];
    recipeId?: number;
    footer?: number;
    merged?: boolean;
};

const heightOf = (data: NodeData) => HEADER + data.outputs.length * ROW + (data.footer ?? 0);

export type Point = { x: number; y: number };
export type EdgeData = { itemId: number; output: string; icon: string; points: Point[]; label: Point; text: string; rate: number; loop?: boolean };

export function buildGraph(
    game: GameLookup,
    steps: StepRow[],
    result: LineResult,
    footer = 0,
    extractors: ExtractorRow[] = [],
    lines: { id: number; name: string }[] = [],
) {
    const nodes = new Map<string, Node<NodeData>>();
    const key = (index: number | null, itemId: number, side: 'in' | 'out') =>
        index === null ? `${side === 'in' ? 'import' : 'export'}-${itemId}` : `recipe-${steps[index].recipe_id}`;
    const addNode = (id: string, data: NodeData) => {
        const existing = nodes.get(id);
        if (existing) existing.data = { ...existing.data, rate: existing.data.rate + data.rate };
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
                inputs: [],
                recipeId: recipe.id,
                footer,
            },
        });
    });

    const minedBy = (supplier: string) => {
        const row = extractors[Number(supplier.split(':')[1])];
        const building = game.building.get(row.building_id);
        const purity = building && hasPurity(building) ? `, ${row.purity}` : '';

        return { text: `${row.count} × ${building?.name}${purity}, ${fmt(Number(row.clock_speed))}%`, building };
    };

    const suppliedItems = new Set(result.flows.filter((flow) => flow.supplier !== undefined).map((flow) => flow.itemId));
    const openItems = new Set(result.flows.filter((flow) => flow.from === null && flow.supplier === undefined).map((flow) => flow.itemId));
    const edges = new Map<string, Edge>();
    result.flows.forEach((flow) => {
        const item = game.item.get(flow.itemId);
        if (!item) return;
        const input = key(null, flow.itemId, 'in');
        const mined = typeof flow.supplier === 'string' ? minedBy(flow.supplier) : null;
        if (flow.from === null)
            addNode(input, {
                title: item.name,
                sub: 'Input',
                icon: iconUrl(item.class_name),
                rate: flow.rate,
                tone: openItems.has(flow.itemId) ? 'border-warn' : 'border-primary/70',
                outputs: [],
                inputs: [],
                merged: true,
            });
        if (flow.to === null)
            addNode(key(null, flow.itemId, 'out'), {
                title: item.name,
                sub: 'Left over',
                icon: iconUrl(item.class_name),
                rate: flow.rate,
                tone: 'border-good',
                outputs: [],
                inputs: [],
            });
        const source = flow.from === null ? input : key(flow.from, flow.itemId, 'out');
        const target = flow.to === null ? key(null, flow.itemId, 'out') : key(flow.to, flow.itemId, 'in');
        const sourceRows = flow.from !== null || suppliedItems.has(flow.itemId);
        const outputId = `${flow.itemId}`;
        const rowId = flow.from !== null ? outputId : `${outputId}-${flow.supplier ?? 'open'}`;
        const id = `${source}>${target}>${outputId}`;
        const outputs = sourceRows ? nodes.get(source)?.data.outputs : undefined;
        const output = outputs?.find((row) => row.id === rowId);
        if (output) output.rate += flow.rate;
        else if (flow.from !== null) outputs?.push({ id: rowId, name: item.name, icon: iconUrl(item.class_name), rate: flow.rate });
        else
            outputs?.push({
                id: rowId,
                name: mined?.text ?? lines.find((line) => line.id === flow.supplier)?.name ?? 'Not supplied',
                icon: mined?.building ? buildingIconUrl(mined.building.class_name) : '',
                rate: flow.rate,
                symbol: mined ? undefined : flow.supplier === undefined ? 'open' : 'line',
            });
        const rate = ((edges.get(id)?.data as EdgeData | undefined)?.rate ?? 0) + flow.rate;
        edges.set(id, {
            id,
            type: 'flow',
            source,
            target,
            sourceHandle: outputs && flow.from !== null ? `out-${outputId}` : undefined,
            data: {
                itemId: flow.itemId,
                output: outputId,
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
        const targetY = (outputId: string) => {
            const ys = valid.filter((edge) => edge.source === node.id && dataOf(edge).output === outputId).map((edge) => graph.node(edge.target).y);

            return ys.reduce((sum, value) => sum + value, 0) / ys.length;
        };
        if (!node.data.merged) node.data.outputs.sort((a, b) => targetY(a.id) - targetY(b.id));
    });
    const start = (edge: Edge) => {
        const node = nodes.get(edge.source)!;
        const index = node.data.outputs.findIndex((output) => output.id === dataOf(edge).output);
        const y = node.position.y + (index < 0 ? heightOf(node.data) / 2 : HEADER + index * ROW + ROW / 2);

        return { x: node.position.x + WIDTH, y };
    };
    const starts = new Map(valid.map((edge) => [edge.id, start(edge)]));
    const ends = new Map<string, Point>();
    nodes.forEach((node) => {
        const order = (edge: Edge) => (loops.includes(edge) ? Infinity : starts.get(edge.id)!.y);
        const incoming = valid.filter((edge) => edge.target === node.id).sort((a, b) => order(a) - order(b));
        const height = heightOf(node.data);
        const wanted = incoming.map((edge) => (loops.includes(edge) ? height : starts.get(edge.id)!.y - node.position.y));
        const inputs = wanted.reduce<number[]>((ys, y, i) => [...ys, Math.max(Math.min(Math.max(y, 8), height - 8), i ? ys[i - 1] + 12 : 0)], []);
        for (let i = inputs.length - 1; i >= 0; i--) inputs[i] = Math.min(inputs[i], i === inputs.length - 1 ? height - 8 : inputs[i + 1] - 12);
        node.data.inputs = inputs;
        incoming.forEach((edge, i) => {
            edge.targetHandle = `in-${i}`;
            ends.set(edge.id, { x: node.position.x, y: node.position.y + inputs[i] });
        });
    });
    const crosses = (begin: Point, end: Point, edge: Edge) =>
        [...nodes.values()].some((node) => {
            if (node.id === edge.source || node.id === edge.target) return false;
            const { x, y } = node.position;

            return Array.from({ length: 19 }, (_, i) => curvePoint(begin, end, (i + 1) / 20)).some(
                (point) => point.x > x && point.x < x + WIDTH && point.y > y - 8 && point.y < y + heightOf(node.data) + 8,
            );
        });
    forward.forEach((edge) => {
        const begin = starts.get(edge.id)!;
        const end = ends.get(edge.id)!;
        const lane = graph.edge(edge.source, edge.target, edge.id).points.slice(1, -1);
        const route = crosses(begin, end, edge) && lane.length > 0 ? lane.map((point: Point) => ({ x: point.x, y: lane[0].y })) : [];
        const points = [begin, ...route, end];
        const middle = Math.floor((points.length - 1) / 2);
        const label = { x: (points[middle].x + points[middle + 1].x) / 2, y: (points[middle].y + points[middle + 1].y) / 2 };
        edge.data = { ...dataOf(edge), points, label };
    });

    const bottom = Math.max(0, ...[...nodes.values()].map((node) => node.position.y + heightOf(node.data)));
    loops.forEach((edge, index) => {
        const begin = starts.get(edge.id)!;
        const end = ends.get(edge.id)!;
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

const curvePoint = (begin: Point, end: Point, t: number) => {
    const bend = (end.x - begin.x) / 2;
    const at = (a: number, b: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;

    return { x: at(begin.x, begin.x + bend, end.x - bend, end.x), y: at(begin.y, begin.y, end.y, end.y) };
};

export function edgePath(points: Point[], loop = false) {
    if (!loop) {
        return points.reduce((d, point, i) => {
            if (i === 0) return `M${point.x},${point.y}`;
            const previous = points[i - 1];
            const bend = (point.x - previous.x) / 2;

            return `${d} C${previous.x + bend},${previous.y} ${point.x - bend},${point.y} ${point.x},${point.y}`;
        }, '');
    }

    const toward = (from: Point, to: Point) => {
        const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const step = Math.min(12, length / 2);

        return { x: from.x + ((to.x - from.x) / length) * step, y: from.y + ((to.y - from.y) / length) * step };
    };

    return points.reduce((d, point, i) => {
        if (i === 0) return `M${point.x},${point.y}`;
        const next = points[i + 1];
        if (!next) return `${d} L${point.x},${point.y}`;
        const before = toward(point, points[i - 1]);
        const after = toward(point, next);

        return `${d} L${before.x},${before.y} Q${point.x},${point.y} ${after.x},${after.y}`;
    }, '');
}

export function chainOf(edges: { id: string; source: string; target: string }[], start: string) {
    const nodes = new Set([start]);
    const lines = new Set<string>();
    (['source', 'target'] as const).forEach((from) => {
        const to = from === 'source' ? 'target' : 'source';
        const seen = new Set([start]);
        for (const id of seen) {
            edges
                .filter((edge) => edge[from] === id)
                .forEach((edge) => {
                    lines.add(edge.id);
                    seen.add(edge[to]);
                    nodes.add(edge[to]);
                });
        }
    });

    return { nodes, edges: lines };
}
