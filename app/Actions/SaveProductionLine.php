<?php

namespace App\Actions;

use App\Models\ProductionLine;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class SaveProductionLine
{
    public function handle(ProductionLine $line, array $data): bool
    {
        return DB::transaction(function () use ($line, $data) {
            $locked = ProductionLine::lockForUpdate()->findOrFail($line->id);
            if (array_key_exists('updated_at', $data) && $data['updated_at'] !== $locked->updated_at?->toJSON()) {
                return false;
            }

            $line->fill(['name' => $data['name'], 'is_active' => $data['is_active'] ?? true, 'updated_at' => $locked->nextVersion()])->save();

            $this->sync($line->goals(), $data['goals'] ?? [], ['item_id', 'rate']);
            $this->sync($line->steps(), $data['steps'] ?? [], ['recipe_id', 'rate', 'clock_speed', 'somersloops', 'is_built', 'is_tested']);
            $this->sync($line->extractors(), $data['extractors'] ?? [], ['item_id', 'building_id', 'purity', 'count', 'clock_speed'], positioned: false);
            $this->sync($line->extraPower(), $data['extra_power'] ?? [], ['building_id', 'count', 'clock_speed'], positioned: false);

            $line->imports()->delete();
            $line->imports()->createMany(collect($data['imports'] ?? [])->unique(fn ($row) => $row['exporting_line_id'].'|'.$row['item_id'])->values()->all());

            return true;
        });
    }

    private function sync(HasMany $relation, array $rows, array $fields, bool $positioned = true): void
    {
        $owned = fn () => $relation->getRelated()->newQuery()->where($relation->getForeignKeyName(), $relation->getParentKey());
        $kept = [];

        foreach (array_values($rows) as $position => $row) {
            $values = collect($row)->only([...$fields, 'uid'])->all() + ($positioned ? ['position' => $position] : []);
            $model = isset($row['uid']) ? $owned()->firstWhere('uid', $row['uid']) : null;

            if ($model) {
                $model->update($values);
            } else {
                $model = $relation->create($values);
            }
            $kept[] = $model->id;
        }

        $owned()->whereNotIn('id', $kept)->delete();
    }
}
