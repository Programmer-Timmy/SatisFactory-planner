<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Collection;

class FactoryOverviewResource extends JsonResource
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
            'shared_by' => $this->inviters[$this->pivot->invited_by] ?? null,
            'edited_at' => $this->lines->pluck('updated_at')->push($this->updated_at)->max(),
            'members' => $this->members->whereNotNull('pivot.accepted_at')->pluck('username')->values(),
            'power_plants' => $this->powerPlants,
            'lines' => $this->lines,
        ];
    }
}
