<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveProductionLineRequest extends FormRequest
{
    public function rules(): array
    {
        $factory = $this->route('factory');
        $existing = fn (string $table) => ['nullable', 'integer', Rule::exists($table, 'id')->where('production_line_id', $this->route('line')?->id ?? 0)];

        return [
            'name' => ['required', 'string', 'max:100'],
            'is_active' => ['boolean'],
            'goals' => ['array'],
            'goals.*.id' => $existing('line_goals'),
            'goals.*.item_id' => ['required', 'exists:items,id'],
            'goals.*.rate' => ['required', 'numeric', 'min:0', 'max:99999999'],
            'steps' => ['array'],
            'steps.*.id' => $existing('production_steps'),
            'steps.*.recipe_id' => ['required', 'exists:recipes,id'],
            'steps.*.rate' => ['required', 'numeric', 'min:0', 'max:99999999'],
            'steps.*.clock_speed' => ['required', 'numeric', 'min:1', 'max:250'],
            'steps.*.use_somersloop' => ['boolean'],
            'steps.*.is_built' => ['boolean'],
            'steps.*.is_tested' => ['boolean'],
            'extra_power' => ['array'],
            'extra_power.*.id' => $existing('line_extra_power'),
            'extra_power.*.building_id' => ['required', 'exists:buildings,id'],
            'extra_power.*.count' => ['required', 'integer', 'min:1', 'max:100000'],
            'extra_power.*.clock_speed' => ['required', 'numeric', 'min:1', 'max:250'],
            'imports' => ['array'],
            'imports.*.exporting_line_id' => ['required', 'integer', Rule::exists('production_lines', 'id')->where('factory_id', $factory->id), Rule::notIn([$this->route('line')?->id ?? 0])],
            'imports.*.item_id' => ['required', 'exists:items,id'],
            'imports.*.rate' => ['required', 'numeric', 'min:0', 'max:99999999'],
        ];
    }
}
