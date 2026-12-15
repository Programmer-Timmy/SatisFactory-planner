@props(['url'])
<tr>
<td class="header">
<a href="{{ $url }}" style="display: inline-block;">
<span style="display: inline-block; background-color: #ff8a47; color: #1d1e22; font-size: 14px; font-weight: bold; padding: 6px 8px; margin-right: 8px; vertical-align: middle;">SP</span>
<span style="vertical-align: middle;">{!! $slot !!}</span>
</a>
</td>
</tr>
