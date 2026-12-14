<?php

namespace App\Services\Admin;

use Illuminate\Database\Eloquent\Builder;

class PerDay
{
    /** @return list<array{date: string, values: list<int>}> */
    public static function count(Builder $query, int $days, array $columns): array
    {
        $from = now()->subDays($days - 1)->startOfDay();
        $rows = $query->where('created_at', '>=', $from)
            ->selectRaw('date(created_at) as day, '.implode(', ', array_map(fn ($column, $i) => "{$column} as v{$i}", $columns, array_keys($columns))))
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        return collect(range(0, $days - 1))->map(function (int $offset) use ($from, $rows, $columns) {
            $date = $from->copy()->addDays($offset)->toDateString();

            return ['date' => $date, 'values' => array_map(fn ($i) => (int) ($rows[$date]->{"v{$i}"} ?? 0), array_keys($columns))];
        })->all();
    }

    public static function days(?string $value): int
    {
        return in_array((int) $value, [7, 30, 90], true) ? (int) $value : 30;
    }
}
