<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class FactoryVisibilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('view', $this->route('factory'));
    }

    public function rules(): array
    {
        return ['hidden' => ['required', 'boolean']];
    }
}
