import type { LineResult } from '@/calc';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt, iconUrl } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StepRow } from '@/types/models';
import dagre from '@dagrejs/dagre';
import {
    Background,
    BaseEdge,
    Controls,
    EdgeLabelRenderer,
    Handle,
    MarkerType,
    MiniMap,
    Position,
    ReactFlow,
    type Edge,
    type EdgeProps,
    type Node,
    type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { ReactNode } from 'react';

const WIDTH = 220;
const HEIGHT = 64;

type NodeData = { title: string; sub: string; icon: string; rate: number; tone: string };

function DiagramNode({ data }: NodeProps<Node<NodeData>>) {
    return (
        <div className={cn('bg-card flex items-center gap-2 rounded-sm border-2 px-2', data.tone)} style={{ width: WIDTH, height: HEIGHT }}>
            <Handle type="target" position={Position.Left} className="!bg-muted-foreground" />
            <img loading="lazy" src={data.icon} alt="" className="size-9 shrink-0" />
            <span className="min-w-0 flex-1 leading-tight">
                <b className="block truncate text-sm">{data.title}</b>
                <small className="text-muted-foreground block truncate">{data.sub}</small>
            </span>
            <span className="font-mono text-sm whitespace-nowrap">{fmt(data.rate)}/min</span>
            <Handle type="source" position={Position.Right} className="!bg-muted-foreground" />
        </div>
    );
}

type Point = { x: number; y: number };
type EdgeData = { points: Point[]; label: Point; text: string; rate: number };

function FlowEdge({ id, data, markerEnd }: EdgeProps<Edge<EdgeData>>) {
    if (!data) return null;
    const { points, label, text } = data;
    const path = points.reduce((d, point, i) => {
        if (i === 0) return `M${point.x},${point.y}`;
        const next = points[i + 1];
        if (!next) return `${d} L${point.x},${point.y}`;

        return `${d} Q${point.x},${point.y} ${(point.x + next.x) / 2},${(point.y + next.y) / 2}`;
    }, '');

    return (
        <>
            <BaseEdge id={id} path={path} markerEnd={markerEnd} style={{ strokeWidth: 1.5 }} />
            <EdgeLabelRenderer>
                <div
                    className="bg-card text-foreground pointer-events-none absolute rounded-sm border px-1.5 py-0.5 text-[11px] whitespace-nowrap"
                    style={{ transform: `translate(-50%, -50%) translate(${label.x}px, ${label.y}px)` }}
                >
                    {text}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}

const nodeTypes = { item: DiagramNode };
const edgeTypes = { flow: FlowEdge };

function buildGraph(game: GameLookup, steps: StepRow[], result: LineResult) {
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
            markerEnd: { type: MarkerType.ArrowClosed },
        });
    });

    const graph = new dagre.graphlib.Graph({ multigraph: true });
    graph.setGraph({ rankdir: 'LR', nodesep: 30, ranksep: 110 });
    graph.setDefaultEdgeLabel(() => ({}));
    nodes.forEach((node) => graph.setNode(node.id, { width: WIDTH, height: HEIGHT }));
    const valid = [...edges.values()].filter((edge) => nodes.has(edge.source) && nodes.has(edge.target));
    valid.forEach((edge) => graph.setEdge(edge.source, edge.target, { width: 170, height: 20 }, edge.id));
    dagre.layout(graph);
    nodes.forEach((node) => {
        const { x, y } = graph.node(node.id);
        node.position = { x: x - WIDTH / 2, y: y - HEIGHT / 2 };
    });
    valid.forEach((edge) => {
        const { points, x, y } = graph.edge(edge.source, edge.target, edge.id);
        const from = graph.node(edge.source);
        const to = graph.node(edge.target);
        edge.data = {
            ...(edge.data as EdgeData),
            points: [{ x: from.x + WIDTH / 2, y: from.y }, ...points.slice(1, -1), { x: to.x - WIDTH / 2, y: to.y }],
            label: { x, y },
        };
    });

    return { nodes: [...nodes.values()], edges: valid };
}

export function LineDiagram({ game, steps, result, children }: { game: GameLookup; steps: StepRow[]; result: LineResult; children: ReactNode }) {
    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[min(1500px,96vw)]">
                <DialogHeader>
                    <DialogTitle>Diagram</DialogTitle>
                    <DialogDescription>
                        Inputs on the left, steps in the middle and left over on the right. Steps with the same recipe are merged. Scroll to zoom and
                        drag to pan.
                    </DialogDescription>
                </DialogHeader>
                {steps.length === 0 ? (
                    <p className="text-muted-foreground">Add a production step first.</p>
                ) : (
                    <div className="h-[72vh] w-full overflow-hidden rounded-sm border">
                        <ReactFlow
                            {...buildGraph(game, steps, result)}
                            nodeTypes={nodeTypes}
                            edgeTypes={edgeTypes}
                            className={document.documentElement.classList.contains('dark') ? 'dark' : ''}
                            nodesConnectable={false}
                            fitView
                            fitViewOptions={{ padding: 0.04 }}
                            minZoom={0.1}
                            proOptions={{ hideAttribution: true }}
                        >
                            <Background />
                            <Controls showInteractive={false} />
                            <MiniMap pannable zoomable />
                        </ReactFlow>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
