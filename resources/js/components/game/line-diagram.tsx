import type { LineResult } from '@/calc';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { GameLookup } from '@/hooks/use-game-data';
import { fmt, iconUrl } from '@/lib/format';
import type { StepRow } from '@/types/models';
import type { ReactNode } from 'react';

const W = 190;
const H = 52;
const GAP_X = 60;
const GAP_Y = 24;

type Node = { key: string; layer: number; title: string; sub: string; icon: string; tone: string };
type Edge = { from: string; to: string; label: string };

function buildGraph(game: GameLookup, steps: StepRow[], result: LineResult) {
    const recipes = steps.map((step) => game.recipe.get(step.recipe_id));
    const producer = (itemId: number, except: number) =>
        recipes.findIndex((recipe, j) => j !== except && recipe?.products.some((p) => p.item_id === itemId));
    const missing = new Map(result.imports.map((row) => [row.itemId, row.rate]));
    const layers: number[] = [];
    const layerOf = (i: number, seen: number[] = []): number => {
        if (layers[i] !== undefined) return layers[i];
        if (seen.includes(i)) return 1;
        const deps = result.steps[i].needs.map((need) => producer(need.itemId, i)).filter((j) => j >= 0);
        return (layers[i] = 1 + Math.max(0, ...deps.map((j) => layerOf(j, [...seen, i]))));
    };
    steps.forEach((_, i) => layerOf(i));
    const last = Math.max(0, ...layers) + 1;

    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const item = (id: number) => game.item.get(id);
    const node = (key: string, layer: number, itemId: number, sub: string, tone: string, title?: string) =>
        nodes.some((n) => n.key === key) ||
        nodes.push({ key, layer, title: title ?? item(itemId)?.name ?? '', sub, icon: item(itemId) ? iconUrl(item(itemId)!.class_name) : '', tone });

    steps.forEach((_, i) => {
        const product = recipes[i]?.products[0];
        const building = recipes[i] && game.building.get(recipes[i]!.building_id)?.name;
        node(`s${i}`, layers[i], product?.item_id ?? 0, `${fmt(result.steps[i].machines)} × ${building}`, 'border-primary/60');
        result.steps[i].needs.forEach((need) => {
            const j = producer(need.itemId, i);
            const short = missing.get(need.itemId) ?? 0;
            if (j >= 0) edges.push({ from: `s${j}`, to: `s${i}`, label: `${fmt(Math.max(need.rate - short, 0))}` });
            if (j < 0 || short > 0) {
                node(`in${need.itemId}`, 0, need.itemId, 'Input', 'border-warn');
                edges.push({ from: `in${need.itemId}`, to: `s${i}`, label: fmt(j < 0 ? need.rate : short) });
            }
        });
    });
    result.exports.forEach((row) => {
        const j = recipes.findIndex((recipe) => recipe?.products.some((p) => p.item_id === row.itemId));
        node(`out${row.itemId}`, last, row.itemId, 'Left over', 'border-good');
        if (j >= 0) edges.push({ from: `s${j}`, to: `out${row.itemId}`, label: fmt(row.rate) });
    });

    return { nodes, edges, last };
}

export function LineDiagram({ game, steps, result, children }: { game: GameLookup; steps: StepRow[]; result: LineResult; children: ReactNode }) {
    const { nodes, edges, last } = buildGraph(game, steps, result);
    const rowIndex = new Map<string, number>();
    const counts: number[] = [];
    nodes.forEach((n) => rowIndex.set(n.key, (counts[n.layer] = (counts[n.layer] ?? -1) + 1)));
    const pos = (key: string) => {
        const n = nodes.find((x) => x.key === key)!;

        return { x: n.layer * (W + GAP_X), y: rowIndex.get(key)! * (H + GAP_Y) };
    };
    const width = (last + 1) * (W + GAP_X) - GAP_X;
    const height = Math.max(1, ...counts) * (H + GAP_Y) - GAP_Y;

    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[min(1200px,95vw)]">
                <DialogHeader>
                    <DialogTitle>Diagram</DialogTitle>
                    <DialogDescription>
                        Inputs on the left, production steps in the middle, left over on the right. Numbers are items per minute.
                    </DialogDescription>
                </DialogHeader>
                {nodes.length === 0 ? (
                    <p className="text-muted-foreground">Add a production step first.</p>
                ) : (
                    <div className="max-h-[70vh] overflow-auto" style={{ height: height + 16 }}>
                        <div className="relative" style={{ width, height }}>
                            <svg className="absolute inset-0" width={width} height={height}>
                                {edges.map((edge, i) => {
                                    const a = pos(edge.from);
                                    const b = pos(edge.to);
                                    const x1 = a.x + W;
                                    const y1 = a.y + H / 2;
                                    const x2 = b.x;
                                    const y2 = b.y + H / 2;
                                    const mid = (x1 + x2) / 2;

                                    return (
                                        <g key={i}>
                                            <path
                                                d={`M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`}
                                                fill="none"
                                                stroke="var(--muted-foreground)"
                                                strokeWidth={1.5}
                                            />
                                            <text
                                                x={mid}
                                                y={(y1 + y2) / 2 - 4}
                                                textAnchor="middle"
                                                fontSize={11}
                                                fill="var(--foreground)"
                                                className="font-mono"
                                            >
                                                {edge.label}
                                            </text>
                                        </g>
                                    );
                                })}
                            </svg>
                            {nodes.map((n) => {
                                const p = pos(n.key);

                                return (
                                    <div
                                        key={n.key}
                                        className={`bg-card absolute flex items-center gap-2 rounded-sm border-2 px-2 ${n.tone}`}
                                        style={{ left: p.x, top: p.y, width: W, height: H }}
                                    >
                                        <img src={n.icon} alt="" className="size-8 shrink-0" />
                                        <span className="min-w-0 leading-tight">
                                            <b className="block truncate text-sm">{n.title}</b>
                                            <small className="text-muted-foreground">{n.sub}</small>
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
