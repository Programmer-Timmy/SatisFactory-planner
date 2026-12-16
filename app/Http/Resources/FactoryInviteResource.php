<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;

class FactoryInviteResource extends JsonResource
{
    public function __construct($resource, private readonly Collection $inviters)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'role' => $this->pivot->role,
            'invited_by' => $this->inviters[$this->pivot->invited_by] ?? null,
        ];
    }
}
