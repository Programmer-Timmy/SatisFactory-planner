<?php

use App\Models\Factory;
use App\Models\ProductionLine;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('factories.{factory}.lines.{line}', fn (User $user, Factory $factory, ProductionLine $line) => $line->factory_id === $factory->id && $user->can('view', $factory)
    ? ['id' => $user->id, 'name' => $user->username]
    : false);
