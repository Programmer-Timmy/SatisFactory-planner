import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/ui/button';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

const showcase = [
    {
        title: 'A line, step by step',
        text: 'Set what a line should make and fill in the full chain with the standard recipes. You get the machines with their clock speed, the power, the belts, what the line needs and what it has left over. Swap in an alternate recipe and press Balance to recalculate every rate.',
        image: '/images/home/line.webp',
        alt: 'The production line editor with steps, machines, power and belts',
        width: 1280,
        height: 700,
    },
    {
        title: 'Follow the flow',
        text: 'The diagram lays out the whole line. Click a block to see what feeds it and where it goes. Turn on build progress to tick off what you built and tested in game.',
        image: '/images/home/diagram.webp',
        alt: 'The diagram of a production line with one chain highlighted',
        width: 1280,
        height: 414,
        wide: true,
    },
    {
        title: 'Connect your lines',
        text: 'Feed one line with what another makes, like steel from your steel line into your frames. The factory page shows what every line makes and uses. Add your generators and the power panel shows which lines use the most and how much is still free.',
        image: '/images/home/factory.webp',
        alt: 'The factory overview with production lines and the power panel',
        width: 1280,
        height: 700,
    },
];

const more: [string, string][] = [
    ['Mining', 'Mine the inputs of a line with groups of nodes, each with its own purity, miner and clock.'],
    ['Play together', 'Invite friends as engineer, supervisor or factory worker, from full edit rights down to read only.'],
    ['Somersloops', 'Put them in the machines of a step. The planner shows how many fewer machines you need and the extra power they use.'],
    ['Files', 'Save a line to a file and load it into a line in another factory.'],
];

const band = 'bg-foreground text-background border-primary rounded-sm border-t-4 p-6 sm:p-10';

function Shot({ image, alt, width, height, first }: { image: string; alt: string; width: number; height: number; first: boolean }) {
    return (
        <img
            src={image}
            srcSet={`${image.replace('.webp', '-960.webp')} 960w, ${image} 1280w`}
            sizes="(min-width: 1024px) 800px, 100vw"
            alt={alt}
            width={width}
            height={height}
            loading={first ? 'eager' : 'lazy'}
            fetchPriority={first ? 'high' : 'auto'}
            className="bg-card w-full rounded-sm border shadow-xs"
        />
    );
}

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;
    const actions = (
        <div className="[&_a]:focus-visible:outline-background flex flex-wrap gap-3 [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-offset-2 [&_a]:focus-visible:outline-solid">
            <Button size="lg" asChild>
                <Link href={route('demo')}>Try the demo</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-foreground dark:bg-background" asChild>
                {auth.user ? (
                    <Link href={route('factories.index')}>Open your factories</Link>
                ) : (
                    <Link href={route('register')}>Create an account</Link>
                )}
            </Button>
        </div>
    );

    return (
        <>
            <Head title="Plan your factories" />
            <AppHeader />

            <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-[1280px] gap-20 px-4 pt-12 pb-20">
                <section className={band}>
                    <div className="grid max-w-2xl gap-4">
                        <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-6xl">
                            How many constructors do I need?
                        </h1>
                        <p className="text-background/75 text-lg">
                            A Satisfactory planner that works it out for you. Pick what a line should make and it fills in the recipes, machines,
                            belts and power. Then connect your lines, so one feeds the next.
                        </p>
                        {actions}
                    </div>
                </section>

                {showcase.map(({ title, text, wide, ...shot }, i) => (
                    <section
                        key={title}
                        className={wide ? 'grid gap-6' : 'grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-10'}
                    >
                        <div className={i % 2 === 1 && !wide ? 'grid max-w-2xl gap-2 lg:order-last' : 'grid max-w-2xl gap-2'}>
                            <h2 className="font-display text-3xl font-semibold">{title}</h2>
                            <p className="text-muted-foreground">{text}</p>
                        </div>
                        <Shot {...shot} first={i === 0} />
                    </section>
                ))}

                <section className="grid gap-6">
                    <h2 className="font-display text-3xl font-semibold">Also in the planner</h2>
                    <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
                        {more.map(([title, text]) => (
                            <div key={title} className="border-primary grid content-start gap-1 border-l-2 pl-3">
                                <dt className="font-display text-xl font-semibold">{title}</dt>
                                <dd className="text-muted-foreground">{text}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className={`${band} flex flex-wrap items-center justify-between gap-6`}>
                    <div className="grid gap-1">
                        <h2 className="font-display text-3xl font-semibold sm:text-4xl">Plan your next factory</h2>
                        <p className="text-background/75">The demo is the real line editor. Nothing you do there is saved.</p>
                    </div>
                    {actions}
                </section>
            </main>

            <footer className="border-t">
                <div className="text-muted-foreground mx-auto flex max-w-[1280px] flex-wrap gap-x-6 gap-y-2 px-4 py-5 text-sm">
                    <span>Made by Programmer Timmy. A fan project, not affiliated with Coffee Stain Studios.</span>
                    <a href="https://github.com/Programmer-Timmy/SatisFactory-planner" className="hover:text-foreground underline">
                        Source on GitHub
                    </a>
                    <a href="https://forms.gle/fAd5LrGRATYwFHzr7" className="hover:text-foreground underline">
                        Leave feedback
                    </a>
                    <Link href={route('items.index')} className="hover:text-foreground underline">
                        Items and recipes
                    </Link>
                    <Link href={route('privacy')} className="hover:text-foreground underline">
                        Privacy
                    </Link>
                </div>
            </footer>
        </>
    );
}
