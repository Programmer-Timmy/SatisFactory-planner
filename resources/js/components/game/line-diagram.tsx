import type { LineResult } from '@/calc';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { GameLookup } from '@/hooks/use-game-data';
import { arrowsAlong, buildGraph, HEIGHT, WIDTH, type EdgeData, type NodeData } from '@/lib/diagram';
import { fmt } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StepRow } from '@/types/models';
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
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { ReactNode } from 'react';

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

function FlowEdge({ id, data, markerEnd }: EdgeProps<Edge<EdgeData>>) {
    if (!data) return null;
    const { points, label, text, loop } = data;
    const path = points.reduce((d, point, i) => {
        if (i === 0) return `M${point.x},${point.y}`;
        const next = points[i + 1];
        if (!next) return `${d} L${point.x},${point.y}`;

        return `${d} Q${point.x},${point.y} ${(point.x + next.x) / 2},${(point.y + next.y) / 2}`;
    }, '');

    return (
        <>
            <BaseEdge id={id} path={path} markerEnd={markerEnd} style={{ strokeWidth: 1.5, strokeDasharray: loop ? '6 4' : undefined }} />
            {arrowsAlong(points).map((arrow, i) => (
                <path
                    key={i}
                    d="M-5,-4 L4,0 L-5,4 Z"
                    transform={`translate(${arrow.x},${arrow.y}) rotate(${arrow.angle})`}
                    fill="var(--muted-foreground)"
                />
            ))}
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
