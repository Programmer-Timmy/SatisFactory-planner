<?php

namespace App\Enums;

enum Permission: string
{
    case Read = 'read';
    case Edit = 'edit';
    case Invite = 'invite';
    case Delete = 'delete';
}
