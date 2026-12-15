<x-mail::message>
# {{ config('app.name') }} {{ $release['version'] }}

{{ $release['date'] }}

@foreach ($release['changes'] as $change)
- {{ $change }}
@endforeach

<x-mail::button :url="url('/changelog')">
View the changelog
</x-mail::button>

You get this mail because you chose update mails. [Unsubscribe]({{ $unsubscribe }}) or change it in your [settings]({{ url('/settings/profile') }}).
</x-mail::message>
