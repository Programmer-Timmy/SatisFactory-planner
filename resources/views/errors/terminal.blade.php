<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>@yield('title') - {{ config('app.name') }}</title>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <script>
            const appearance = localStorage.getItem('appearance') || 'system';
            document.documentElement.classList.toggle('dark', appearance === 'dark' || (appearance === 'system' && matchMedia('(prefers-color-scheme: dark)').matches));
        </script>
        @vite('resources/css/app.css')
    </head>
    <body class="flex min-h-screen flex-col font-sans antialiased">
        <header class="border-b bg-card px-6 py-3">
            <a href="/" class="inline-flex items-center gap-2 text-sm font-semibold">
                <img src="/favicon.svg" alt="" class="size-8">
                {{ config('app.name') }}
            </a>
        </header>
        <main class="grid flex-1 place-items-center p-4">
            <div class="w-full max-w-2xl overflow-hidden rounded-lg border bg-card">
                <div class="h-2 bg-[repeating-linear-gradient(-45deg,var(--color-hazard)_0_12px,#1d1e22_12px_24px)]"></div>
                <div class="p-6">
                    <p class="font-mono text-xs font-medium tracking-wider text-ink motion-safe:animate-[pulse_1s_5]">SYSTEM OVERRIDE INITIATED // @yield('code')</p>
                    <h1 class="mt-1 mb-4 font-display text-4xl font-bold uppercase">@yield('title')</h1>
                    <pre class="rounded-md border bg-muted p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap"><span id="typed">{!! trim($__env->yieldContent('terminal')) !!}</span><span aria-hidden="true" class="inline-block w-0 text-ink">█</span><span id="rest" class="text-transparent"></span></pre>
                    <a href="@yield('href', '/')" class="mt-5 inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">@yield('action', 'Back to the homepage')</a>
                </div>
            </div>
        </main>
        <script>
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
                const typed = document.getElementById('typed');
                const rest = document.getElementById('rest');
                const text = typed.textContent;
                let length = 0;
                const show = () => {
                    typed.textContent = text.slice(0, length);
                    rest.textContent = text.slice(length);
                };
                const timer = setInterval(() => {
                    length++;
                    show();
                    if (length >= text.length) clearInterval(timer);
                }, 20);
                const skip = () => {
                    length = text.length;
                    show();
                };
                addEventListener('click', skip, { once: true });
                addEventListener('keydown', skip, { once: true });
                show();
            }
        </script>
    </body>
</html>
