<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class FactoryVisibilityRequest extends FormRequest
{
    public function rules(): array
    {
        return ['hidden' => ['required', 'boolean']];
    }
}
