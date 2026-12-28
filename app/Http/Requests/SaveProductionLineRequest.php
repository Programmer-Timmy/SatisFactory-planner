<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveProductionLineRequest extends FormRequest
{
    public const UID = ['string', 'max:36', 'alpha_dash:ascii', 'distinct:ignore_case'];

    public const STEP = [
        'recipe_id' => ['required', 'integer', 'exists:recipes,id'],
        'rate' => ['required', 'numeric', 'min:0', 'max:99999999'],
        'clock_speed' => ['required', 'numeric', 'min:1', 'max:250'],
        'somersloops' => ['integer', 'min:0', 'max:4'],
        'is_built' => ['boolean'],
        'is_tested' => ['boolean'],
    ];

    public function rules(): array
    {
        $factory = $this->route('factory');
        $uid = self::UID;

        return [
            'updated_at' => ['nullable', 'string'],
            'name' => ['required', 'string', 'max:100'],
            'is_active' => ['boolean'],
            'goals' => ['array'],
            'goals.*.uid' => $uid,
            'goals.*.item_id' => ['required', 'exists:items,id'],
            'goals.*.rate' => ['required', 'numeric', 'min:0', 'max:99999999'],
            'steps' => ['array'],
            'steps.*.uid' => $uid,
            ...collect(self::STEP)->mapWithKeys(fn ($rules, $field) => ["steps.*.$field" => $rules]),
            'extra_power' => ['array'],
            'extra_power.*.uid' => $uid,
            'extra_power.*.building_id' => ['required', 'exists:buildings,id'],
            'extra_power.*.count' => ['required', 'integer', 'min:1', 'max:100000'],
            'extra_power.*.clock_speed' => ['required', 'numeric', 'min:1', 'max:250'],
            'extractors' => ['array'],
            'extractors.*.uid' => $uid,
            'extractors.*.item_id' => ['required', 'exists:items,id'],
            'extractors.*.building_id' => ['required', 'exists:buildings,id'],
            'extractors.*.purity' => ['required', Rule::in(['impure', 'normal', 'pure'])],
            'extractors.*.count' => ['required', 'integer', 'min:1', 'max:100000'],
            'extractors.*.clock_speed' => ['required', 'numeric', 'min:1', 'max:250'],
            'imports' => ['array'],
            'imports.*.exporting_line_id' => ['required', 'integer', Rule::exists('production_lines', 'id')->where('factory_id', $factory->id), Rule::notIn([$this->route('line')?->id ?? 0])],
            'imports.*.item_id' => ['required', 'exists:items,id'],
            'imports.*.rate' => ['required', 'numeric', 'min:0', 'max:99999999'],
        ];
    }
}
