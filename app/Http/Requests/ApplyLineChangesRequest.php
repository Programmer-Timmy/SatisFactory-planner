<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class ApplyLineChangesRequest extends SaveProductionLineRequest
{
    public function rules(): array
    {
        $uid = ['required', ...self::UID];
        $rules = ['live' => ['boolean']] + $this->updateRules('', self::LINE);

        foreach ($this->rowRules() as $kind => $fields) {
            $keys = $kind === 'imports'
                ? ['exporting_line_id' => ['required', 'integer'], 'item_id' => ['required', 'integer']]
                : ['uid' => $uid];

            $rules += [$kind => ['array'], "$kind.add" => ['array'], "$kind.update" => ['array'], "$kind.delete" => ['array']];
            $rules += $this->updateRules("$kind.update.*.", array_diff_key($fields, $keys));

            foreach ($keys as $key => $keyRules) {
                $rules["$kind.add.*.$key"] = $keyRules;
                $rules["$kind.update.*.$key"] = $keyRules;
                $rules[$kind === 'imports' ? "$kind.delete.*.$key" : "$kind.delete.*"] = $keyRules;
            }

            foreach ($fields as $field => $value) {
                $rules["$kind.add.*.$field"] = $value;
            }
        }

        $rules['goals.add.*.position'] = $rules['steps.add.*.position'] = ['integer', 'min:0'];

        $rules['imports.add.*.exporting_line_id'] = [
            'required',
            'integer',
            Rule::unique('production_lines', 'id')->where(fn ($query) => $query->where('factory_id', '!=', $this->route('factory')->id)),
            Rule::notIn([$this->route('line')->id]),
        ];

        return $rules;
    }

    public function attributes(): array
    {
        return collect($this->rules())->keys()
            ->reject(fn ($key) => str_ends_with($key, '*'))
            ->mapWithKeys(fn ($key) => [$key => str($key)->replaceMatches('/\.(old|value)$/', '')->afterLast('.')->replace('_', ' ')->value()])
            ->all();
    }

    private function updateRules(string $prefix, array $fields): array
    {
        $rules = [];

        foreach ($fields as $field => $value) {
            $type = match (true) {
                in_array($field, self::TEXT) => 'string',
                in_array('boolean', $value) => 'boolean',
                default => 'numeric',
            };
            $rules["$prefix$field"] = ['required_array_keys:old,value'];
            $rules["$prefix$field.old"] = ['sometimes', 'required', $type];
            $rules["$prefix$field.value"] = ['sometimes', 'required', ...$value];
        }

        return $rules;
    }
}
