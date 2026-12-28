<?php

namespace App\Actions;

use App\Http\Requests\SaveProductionLineRequest;
use App\Models\ProductionLine;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class ApplyLineChanges
{
    private const ROWS = ['goals' => 'goals', 'steps' => 'steps', 'extractors' => 'extractors', 'extra_power' => 'extraPower', 'imports' => 'imports'];

    public function handle(ProductionLine $line, array $changes): array
    {
        return DB::transaction(function () use ($line, $changes) {
            $line = ProductionLine::lockForUpdate()->findOrFail($line->id);
            $live = $changes['live'] ?? false;
            $skipped = ['line' => $this->update($line, Arr::only($changes, ['name', 'is_active']), $live)];
            $changed = (int) $line->isDirty();

            foreach (self::ROWS as $kind => $relation) {
                $keys = $kind === 'imports' ? ['exporting_line_id', 'item_id'] : ['uid'];
                $skipped[$kind] = [];

                foreach ($changes[$kind]['delete'] ?? [] as $key) {
                    $changed += $line->$relation()->where(is_array($key) ? $key : ['uid' => $key])->delete();
                }

                foreach ($changes[$kind]['add'] ?? [] as $row) {
                    if ($kind === 'imports' && ! ProductionLine::whereKey($row['exporting_line_id'])->exists()) {
                        $skipped[$kind][] = Arr::only($row, $keys) + ['deleted' => true];

                        continue;
                    }

                    if ($line->$relation()->where(Arr::only($row, $keys))->exists()) {
                        $values = Arr::except($row, [...$keys, 'position']);
                        $changes[$kind]['update'][] = Arr::only($row, $keys) + array_map(fn ($value) => ['old' => null, 'value' => $value], $values);

                        continue;
                    }

                    if (in_array($kind, ['goals', 'steps'])) {
                        $row['position'] = $this->makeRoom($line->$relation(), $row['position'] ?? null);
                    }
                    $line->$relation()->create($row);
                    $changed++;
                }

                foreach ($changes[$kind]['update'] ?? [] as $row) {
                    $key = Arr::only($row, $keys);
                    $model = $line->$relation()->where($key)->first();
                    if (! $model) {
                        $skipped[$kind][] = $key + ['deleted' => true];

                        continue;
                    }

                    foreach ($this->update($model, Arr::except($row, $keys), $live) as $field) {
                        $skipped[$kind][] = $key + $field;
                    }
                    $changed += $model->isDirty();
                    $model->save();
                }
            }

            if ($changed) {
                $line->update(['updated_at' => $line->nextVersion()]);
            }

            return ['updated_at' => $line->updated_at?->toJSON(), 'skipped' => $skipped];
        });
    }

    private function makeRoom(HasMany $rows, ?int $index): int
    {
        $at = $index === null ? null : $rows->clone()->skip($index)->value('position');
        if ($at === null) {
            return $rows->clone()->reorder()->max('position') + 1;
        }
        $rows->clone()->reorder()->where('position', '>=', $at)->increment('position');

        return $at;
    }

    private function update(Model $model, array $fields, bool $live): array
    {
        $skipped = [];

        foreach ($fields as $field => ['old' => $old, 'value' => $value]) {
            $same = fn ($other) => in_array($field, SaveProductionLineRequest::TEXT)
                ? $other === $model->$field
                : round((float) $model->$field, 4) === round((float) $other, 4);

            if ($same($value)) {
                continue;
            }
            if ($live || ($old !== null && $same($old))) {
                $model->$field = $value;
            } else {
                $skipped[] = ['field' => $field, 'current' => $model->$field];
            }
        }

        return $skipped;
    }
}
