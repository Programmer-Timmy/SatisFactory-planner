<?php

namespace App\Actions;

use App\Models\ProductionLine;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class ApplyLineChanges
{
    public function handle(ProductionLine $line, array $changes): array
    {
        return DB::transaction(function () use ($line, $changes) {
            $line = ProductionLine::lockForUpdate()->findOrFail($line->id);
            $changed = $line->steps()->whereIn('uid', $changes['steps']['delete'] ?? [])->delete();
            $skipped = [];

            foreach ($changes['steps']['add'] ?? [] as $row) {
                $position = $line->steps()->reorder()->max('position') + 1;
                $changed += $line->steps()->firstOrCreate(['uid' => $row['uid']], $row + ['position' => $position])->wasRecentlyCreated;
            }

            $same = fn ($a, $b) => round((float) $a, 4) === round((float) $b, 4);

            foreach ($changes['steps']['update'] ?? [] as $row) {
                $step = $line->steps()->firstWhere('uid', $row['uid']);
                if (! $step) {
                    $skipped[] = ['uid' => $row['uid'], 'deleted' => true];

                    continue;
                }

                foreach (Arr::except($row, 'uid') as $field => ['old' => $old, 'value' => $value]) {
                    if ($same($step->$field, $value)) {
                        continue;
                    }
                    if (($changes['live'] ?? false) || $same($step->$field, $old)) {
                        $step->$field = $value;
                    } else {
                        $skipped[] = ['uid' => $row['uid'], 'field' => $field, 'current' => $step->$field];
                    }
                }
                $changed += $step->isDirty();
                $step->save();
            }

            if ($changed) {
                $line->update(['updated_at' => $line->nextVersion()]);
            }

            return ['updated_at' => $line->updated_at?->toJSON(), 'skipped' => ['steps' => $skipped]];
        });
    }
}
