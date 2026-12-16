import { hasPurity, machinePower } from '@/calc';
import { Badge } from '@/components/ui/badge';
import type { GameLookup } from '@/hooks/use-game-data';
import { buildingIconUrl, fmt } from '@/lib/format';
import type { Keyed } from '@/lib/lines';
import type { ExtractorRow, ImportRow, LineData } from '@/types/models';
import { ArrowDownToLine, Zap } from 'lucide-react';

type Props = {
    game: GameLookup;
    otherLines: LineData[];
    imports: ImportRow[];
    mined: Keyed<ExtractorRow>[];
    shortfall: number;
    over: boolean;
};

export function InputBadges({ game, otherLines, imports, mined, shortfall, over }: Props) {
    const power = mined.reduce((sum, row) => sum + row.count * machinePower(game.building.get(row.building_id)?.power_used ?? 0, row.clock_speed), 0);

    return (
        <span className="flex flex-wrap gap-1.5 text-xs">
            {imports.map((row) => (
                <Badge key={row.exporting_line_id} variant="secondary">
                    <ArrowDownToLine />
                    {otherLines.find((other) => other.id === row.exporting_line_id)?.name}: {fmt(Number(row.rate))}/min
                </Badge>
            ))}
            {mined.map((row) => {
                const building = game.building.get(row.building_id);

                return (
                    <Badge key={row.uid} variant="secondary">
                        <img src={buildingIconUrl(building?.class_name ?? '')} alt="" className="size-4" />
                        {building?.name} × {row.count}
                        {building && hasPurity(building) ? ` ${row.purity}` : ''} {row.clock_speed}%
                    </Badge>
                );
            })}
            {mined.length > 0 && (
                <Badge variant="outline" className="border-warn/40 bg-warn-bg text-warn">
                    <Zap />
                    {fmt(power)} MW
                </Badge>
            )}
            {shortfall > 0 && <span className="text-warn">Still external: {fmt(shortfall)}/min</span>}
            {over && <span className="text-destructive">Over source capacity</span>}
        </span>
    );
}
