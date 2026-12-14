import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/ui/button';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

const showcase = [
    {
        title: 'Every number of a line, worked out',
        text: 'Set what a line should make and fill in the full chain. You get the machines with their clock speed, the power, the belts, what the line needs and what it has left over. Swap a recipe and press Balance to recalculate every rate.',
        image: '/images/home/line.jpg',
        alt: 'The production line editor with steps, machines, power and belts',
        width: 1920,
        height: 1050,
    },
    {
        title: 'Follow the flow',
        text: 'The diagram lays out the whole line. Click a block to see what feeds it and where it goes. Turn on build progress to tick off what you built and tested in game.',
        image: '/images/home/diagram.jpg',
        alt: 'The diagram of a production line with one chain highlighted',
        width: 1767,
        height: 520,
        wide: true,
    },
    {
        title: 'Your whole factory on one page',
        text: 'Lines take what other lines have left over, so you see what every line makes and uses. Add your generators and the power panel shows which lines use the most and how much is still free.',
        image: '/images/home/factory.jpg',
        alt: 'The factory overview with production lines and the power panel',
        width: 1920,
        height: 1050,
    },
];

const more: [string, string][] = [
    ['Mining', 'Mine the inputs of a line with groups of nodes, each with its own purity, miner and clock.'],
    ['Play together', 'Invite friends as engineer, supervisor or factory worker, from full edit rights down to read only.'],
    ['Somersloops', 'Double the output of a machine and see what it does to the power.'],
    ['Export and import', 'Save a line to a file and load it into another factory.'],
];

function Shot({ image, alt, width, height }: { image: string; alt: string; width: number; height: number }) {
    return <img src={image} alt={alt} width={width} height={height} loading="lazy" className="bg-card w-full rounded-sm border shadow-xs" />;
}

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;
    const actions = (
        <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
                <Link href={route('demo')}>Try the demo</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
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

            <main className="mx-auto grid w-full max-w-[1280px] gap-20 px-4 pt-12 pb-20">
                <section className="grid gap-8">
                    <div className="grid max-w-2xl gap-4">
                        <h1 className="font-display text-4xl leading-tight font-semibold sm:text-6xl">Work out the numbers before you build.</h1>
                        <p className="text-muted-foreground text-lg">
                            A planner for Satisfactory. Tell it what you want to make and it works out the recipes, machines, belts and power, for one
                            line or your whole factory.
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
                        <Shot {...shot} />
                    </section>
                ))}

                <section className="grid gap-6">
                    <h2 className="font-display text-3xl font-semibold">And also</h2>
                    <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                        {more.map(([title, text]) => (
                            <div key={title} className="border-primary grid gap-1 border-l-2 pl-3">
                                <dt className="font-display text-xl font-semibold">{title}</dt>
                                <dd className="text-muted-foreground">{text}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className="bg-card grid gap-4 rounded-sm border p-6 sm:p-8">
                    <h2 className="font-display text-3xl font-semibold">Try it first</h2>
                    <p className="text-muted-foreground max-w-2xl">
                        The demo is the real production line editor. Change anything you like. Nothing you do there is saved.
                    </p>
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
                    <Link href={route('privacy')} className="hover:text-foreground underline">
                        Privacy
                    </Link>
                </div>
            </footer>
        </>
    );
}
