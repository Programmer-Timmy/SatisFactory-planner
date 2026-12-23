@extends('errors.terminal')

@section('code', '503')
@section('title', 'Under maintenance')
@section('href', '')
@section('action', 'Try again')

@section('terminal')
> Factory Status: OFFLINE
> Maintenance Crew: DEPLOYED
> Production: PAUSED

ERROR: Sorry for the inconvenience, we are currently under maintenance.
ACTION: Please check back later.

[ALERT] FICSIT Inc. reminds you that downtime is deducted from your break time.
@endsection
