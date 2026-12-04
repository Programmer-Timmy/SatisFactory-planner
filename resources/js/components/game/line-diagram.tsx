import type { LineResult } from '@/calc';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildGraph, edgePath, HEADER, ROW, WIDTH, type EdgeData, type NodeData } from '@/lib/diagram';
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
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

function DiagramNode({ data }: NodeProps<Node<NodeData>>) {
    return (
        <div className={cn('bg-card rounded-sm border-2', data.tone)} style={{ width: WIDTH }}>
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
                <div key={output.itemId} className="relative flex items-center gap-2 border-t px-2 text-xs" style={{ height: ROW }}>
                    <img loading="lazy" src={output.icon} alt="" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{output.name}</span>
                    <span className="font-mono">{fmt(output.rate)}/min</span>
                    <Handle id={`out-${output.itemId}`} type="source" position={Position.Right} className="!bg-muted-foreground" />
                </div>
            ))}
            {data.outputs.length === 0 && <Handle type="source" position={Position.Right} className="!bg-muted-foreground" />}
        </div>
    );
}

type Arrow = { x: number; y: number; angle: number };

function FlowEdge({ id, data }: EdgeProps<Edge<EdgeData>>) {
    const measure = useRef<SVGPathElement>(null);
    const [arrows, setArrows] = useState<Arrow[]>([]);
    const path = edgePath(data?.points ?? [], data?.loop);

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
            <BaseEdge id={id} path={path} style={{ strokeWidth: 1.5, strokeDasharray: data.loop ? '6 4' : undefined }} />
            {arrows.map((arrow, i) => (
                <path
                    key={i}
                    d="M-5,-4 L4,0 L-5,4 Z"
                    transform={`translate(${arrow.x},${arrow.y}) rotate(${arrow.angle})`}
                    fill="var(--muted-foreground)"
                />
            ))}
            <EdgeLabelRenderer>
                <div
                    className="bg-card text-foreground pointer-events-none absolute flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] whitespace-nowrap"
                    style={{ transform: `translate(-50%, -50%) translate(${data.label.x}px, ${data.label.y}px)` }}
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
