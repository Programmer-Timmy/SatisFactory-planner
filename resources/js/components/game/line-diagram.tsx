import type { LineResult } from '@/calc';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildGraph, chainOf, edgePath, FOOTER, HEADER, ROW, WIDTH, type EdgeData, type NodeData } from '@/lib/diagram';
import { fmt } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ExtractorRow, LineData, StepRow } from '@/types/models';
import {
    Background,
    BaseEdge,
    Controls,
    EdgeLabelRenderer,
    Handle,
    MiniMap,
    Position,
    ReactFlow,
    type Edge,
    type EdgeProps,
    type Node,
    type NodeProps,
    type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Link2, TriangleAlert } from 'lucide-react';
import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type Tracking = { steps: StepRow[]; canEdit: boolean; onTrack: (recipeId: number, patch: Partial<StepRow>) => void };

const View = createContext<Tracking & { chain: ReturnType<typeof chainOf> | null }>({
    steps: [],
    canEdit: false,
    onTrack: () => {},
    chain: null,
});

function Progress({ recipeId }: { recipeId: number }) {
    const { steps, canEdit, onTrack } = useContext(View);
    const rows = steps.filter((step) => step.recipe_id === recipeId);
    const box = (field: 'is_built' | 'is_tested', label: string) => {
        const done = rows.filter((step) => step[field]).length;

        return (
            <label className="flex items-center gap-1.5">
                <Checkbox
                    disabled={!canEdit}
                    checked={done === rows.length}
                    onCheckedChange={(checked) => onTrack(recipeId, { [field]: checked === true })}
                />
                {label}
                {done > 0 && done < rows.length && (
                    <span className="text-muted-foreground font-mono">
                        {done}/{rows.length}
                    </span>
                )}
            </label>
        );
    };

    return (
        <div
            role="presentation"
            className="nopan bg-muted flex items-center gap-4 border-t px-2 text-xs"
            style={{ height: FOOTER }}
            onClick={(event) => event.stopPropagation()}
        >
            {box('is_built', 'Built')}
            {box('is_tested', 'Tested')}
        </div>
    );
}

function DiagramNode({ id, data }: NodeProps<Node<NodeData>>) {
    const { chain, steps } = useContext(View);
    const rows = data.footer ? steps.filter((step) => step.recipe_id === data.recipeId) : [];
    const progress = rows.length > 0 && (rows.every((s) => s.is_tested) ? 'border-good' : !rows.every((s) => s.is_built) && 'border-dashed');

    return (
        <div
            className={cn(
                'bg-card cursor-pointer rounded-sm border-2 transition-opacity',
                data.tone,
                progress,
                chain && !chain.nodes.has(id) && 'opacity-25',
            )}
            style={{ width: WIDTH }}
        >
            {data.inputs.map((top, i) => (
                <Handle key={i} id={`in-${i}`} type="target" position={Position.Left} style={{ top }} className="!bg-muted-foreground" />
            ))}
            <div className="flex items-center gap-2 px-2" style={{ height: HEADER - 2 }}>
                <img loading="lazy" src={data.icon} alt="" className="size-9 shrink-0" />
                <span className="min-w-0 flex-1 leading-tight">
                    <b className="line-clamp-2 text-sm">{data.title}</b>
                    <small className="text-muted-foreground block truncate">{data.sub}</small>
                </span>
                {data.outputs.length === 0 && <span className="font-mono text-sm whitespace-nowrap">{fmt(data.rate)}/min</span>}
            </div>
            {data.outputs.map((output) => (
                <div key={output.id} className="relative flex items-center gap-2 border-t px-2 text-xs" style={{ height: ROW }}>
                    {output.icon && <img loading="lazy" src={output.icon} alt="" className="size-5 shrink-0" />}
                    {output.symbol === 'line' && <Link2 className="text-muted-foreground size-4 shrink-0" />}
                    {output.symbol === 'open' && <TriangleAlert className="text-warn size-4 shrink-0" />}
                    <span className="min-w-0 flex-1 truncate">{output.name}</span>
                    <span className="font-mono">{fmt(output.rate)}/min</span>
                    {!data.merged && <Handle id={`out-${output.id}`} type="source" position={Position.Right} className="!bg-muted-foreground" />}
                </div>
            ))}
            {(data.outputs.length === 0 || data.merged) && <Handle type="source" position={Position.Right} className="!bg-muted-foreground" />}
            {data.footer && data.recipeId ? <Progress recipeId={data.recipeId} /> : null}
        </div>
    );
}

type Arrow = { x: number; y: number; angle: number };

function FlowEdge({ id, data }: EdgeProps<Edge<EdgeData>>) {
    const measure = useRef<SVGPathElement>(null);
    const [arrows, setArrows] = useState<Arrow[]>([]);
    const path = edgePath(data?.points ?? [], data?.loop);
    const { chain } = useContext(View);
    const faded = chain && !chain.edges.has(id) ? 0.12 : 1;

    useLayoutEffect(() => {
        const element = measure.current;
        if (!element || !path) return;
        const length = element.getTotalLength();
        setArrows(
            (length > 360 ? [0.3, 0.7] : [0.3]).map((fraction) => {
                const here = element.getPointAtLength(fraction * length);
                const before = element.getPointAtLength(fraction * length - 1);
                const after = element.getPointAtLength(fraction * length + 1);

                return { x: here.x, y: here.y, angle: (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI };
            }),
        );
    }, [path]);

    if (!data) return null;

    return (
        <>
            <path ref={measure} d={path} fill="none" stroke="none" />
            <BaseEdge id={id} path={path} style={{ strokeWidth: 1.5, strokeDasharray: data.loop ? '6 4' : undefined, opacity: faded }} />
            {arrows.map((arrow, i) => (
                <path
                    key={i}
                    d="M-5,-4 L4,0 L-5,4 Z"
                    transform={`translate(${arrow.x},${arrow.y}) rotate(${arrow.angle})`}
                    fill="var(--muted-foreground)"
                    opacity={faded}
                />
            ))}
            <EdgeLabelRenderer>
                <div
                    className="bg-card text-foreground pointer-events-none absolute flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] whitespace-nowrap"
                    style={{ transform: `translate(-50%, -50%) translate(${data.label.x}px, ${data.label.y}px)`, opacity: faded }}
                >
                    <img src={data.icon} alt="" className="size-4" />
                    {data.text}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}

const nodeTypes = { item: DiagramNode };
const edgeTypes = { flow: FlowEdge };

function Graph({
    game,
    result,
    extractors,
    lines,
    ...tracking
}: Tracking & { game: GameLookup; result: LineResult; extractors: ExtractorRow[]; lines: LineData[] }) {
    const { steps } = tracking;
    const [show, setShow] = useState({ inputs: true, leftOver: true, progress: false });
    const [focus, setFocus] = useState<string | null>(null);
    const graph = useMemo(() => {
        const flows = result.flows.filter((flow) => (show.inputs || flow.from !== null) && (show.leftOver || flow.to !== null));

        return buildGraph(game, steps, { ...result, flows }, show.progress ? FOOTER : 0, extractors, lines);
    }, [game, steps, result, show, extractors, lines]);
    const chain = useMemo(() => (focus ? chainOf(graph.edges, focus) : null), [graph, focus]);
    const flow = useRef<ReactFlowInstance<Node<NodeData>, Edge> | null>(null);
    const follow = (id: string | null) => {
        setFocus(id);
        const ids = id ? chainOf(graph.edges, id).nodes : null;
        const instance = flow.current;
        instance?.fitBounds(instance.getNodesBounds(graph.nodes.filter((node) => !ids || ids.has(node.id))), { padding: 0.04, duration: 300 });
    };
    const toggle = (key: keyof typeof show, label: string) => (
        <label className="flex items-center gap-1.5">
            <Switch
                checked={show[key]}
                onCheckedChange={(checked) => {
                    setShow({ ...show, [key]: checked });
                    setFocus(null);
                }}
            />
            {label}
        </label>
    );

    return (
        <View.Provider value={{ ...tracking, chain }}>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {toggle('inputs', 'Inputs')}
                {toggle('leftOver', 'Left over')}
                {toggle('progress', 'Build progress')}
            </div>
            <div className="h-[68vh] w-full overflow-hidden rounded-sm border">
                <ReactFlow
                    key={`${show.inputs}-${show.leftOver}-${show.progress}`}
                    nodes={graph.nodes}
                    edges={graph.edges}
                    nodeTypes={nodeTypes}
                    edgeTypes={edgeTypes}
                    className={document.documentElement.classList.contains('dark') ? 'dark' : ''}
                    nodesConnectable={false}
                    nodesDraggable={false}
                    onInit={(instance) => (flow.current = instance)}
                    onNodeClick={(_, node) => follow(focus === node.id ? null : node.id)}
                    onNodesChange={(changes) =>
                        changes.toArray().forEach((change) => change.type === 'select' && change.selected && follow(change.id))
                    }
                    onPaneClick={() => focus && follow(null)}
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
        </View.Provider>
    );
}

export function LineDiagram({
    children,
    ...props
}: Tracking & { game: GameLookup; result: LineResult; extractors: ExtractorRow[]; lines: LineData[]; children: ReactNode }) {
    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[min(1500px,96vw)]">
                <DialogHeader>
                    <DialogTitle>Diagram</DialogTitle>
                    <DialogDescription>
                        Click a block to zoom in on what feeds it and where it goes. Steps with the same recipe are merged. Scroll to zoom and drag to
                        pan.
                    </DialogDescription>
                </DialogHeader>
                {props.steps.length === 0 ? <p className="text-muted-foreground">Add a production step first.</p> : <Graph {...props} />}
            </DialogContent>
        </Dialog>
    );
}
