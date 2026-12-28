<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ApplyLineChangesRequest extends FormRequest
{
    public function rules(): array
    {
        $uid = ['required', ...SaveProductionLineRequest::UID];
        $rules = [
            'live' => ['boolean'],
            'steps' => ['array'],
            'steps.add' => ['array'],
            'steps.add.*.uid' => $uid,
            'steps.update' => ['array'],
            'steps.update.*.uid' => $uid,
            'steps.delete' => ['array'],
            'steps.delete.*' => $uid,
        ];

        foreach (SaveProductionLineRequest::STEP as $field => $value) {
            $rules["steps.add.*.$field"] = $value;
            $rules["steps.update.*.$field"] = ['required_array_keys:old,value'];
            $rules["steps.update.*.$field.old"] = ['sometimes', 'required', in_array('boolean', $value) ? 'boolean' : 'numeric'];
            $rules["steps.update.*.$field.value"] = ['sometimes', 'required', ...$value];
        }

        return $rules;
    }
}
