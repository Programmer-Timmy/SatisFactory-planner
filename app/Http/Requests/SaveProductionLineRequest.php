<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveProductionLineRequest extends FormRequest
{
    public const UID = ['string', 'max:36', 'alpha_dash:ascii', 'distinct:ignore_case'];

    public const TEXT = ['name', 'purity'];

    protected const LINE = [
        'name' => ['required', 'string', 'max:100'],
        'is_active' => ['boolean'],
    ];

    public function rules(): array
    {
        $rules = ['updated_at' => ['nullable', 'string']] + self::LINE;

        foreach ($this->rowRules() as $kind => $fields) {
            $rules[$kind] = ['array'];
            if ($kind !== 'imports') {
                $rules["$kind.*.uid"] = self::UID;
            }
            foreach ($fields as $field => $value) {
                $rules["$kind.*.$field"] = $value;
            }
        }

        return $rules;
    }

    protected function rowRules(): array
    {
        $item = ['required', 'integer', 'exists:items,id'];
        $building = ['required', 'integer', 'exists:buildings,id'];
        $rate = ['required', 'numeric', 'min:0', 'max:99999999'];
        $count = ['required', 'integer', 'min:1', 'max:100000'];
        $clock = ['required', 'numeric', 'min:1', 'max:250'];

        return [
            'goals' => ['item_id' => $item, 'rate' => $rate],
            'steps' => [
                'recipe_id' => ['required', 'integer', 'exists:recipes,id'],
                'rate' => $rate,
                'clock_speed' => $clock,
                'somersloops' => ['integer', 'min:0', 'max:4'],
                'is_built' => ['boolean'],
                'is_tested' => ['boolean'],
            ],
            'extractors' => [
                'item_id' => $item,
                'building_id' => $building,
                'purity' => ['required', 'in:impure,normal,pure'],
                'count' => $count,
                'clock_speed' => $clock,
            ],
            'extra_power' => ['building_id' => $building, 'count' => $count, 'clock_speed' => $clock],
            'imports' => [
                'exporting_line_id' => ['required', 'integer', Rule::exists('production_lines', 'id')->where('factory_id', $this->route('factory')->id), Rule::notIn([$this->route('line')?->id ?? 0])],
                'item_id' => $item,
                'rate' => $rate,
            ],
        ];
    }
}
