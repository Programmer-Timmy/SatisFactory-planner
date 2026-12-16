import { resetAnalyticsConsent } from '@/components/analytics-consent';
import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/ui/button';
import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';

const data: [string, string, string, string][] = [
    [
        'Account: username, email address and password',
        'To give you an account, let you log in and send the emails that belong to an account, like the email check and a password reset. The password is stored as a hash, never as plain text.',
        'Agreement: we need it to provide the planner to you',
        'Until you delete your account',
    ],
    [
        'Google login: Google ID, the email address and a username made from the name of your Google account',
        'Only when you log in with Google, to recognise your Google account',
        'Agreement',
        'Until you delete your account',
    ],
    [
        'What you plan: factories, production lines, power plants, members and their roles',
        'This is the planner itself. Other members of a factory see your name, your role and the content of that factory. When you are invited, the owners and engineers of that factory see your name before you accept.',
        'Agreement',
        'Until you delete it or your account. A factory you own goes to another member when you delete your account, or is deleted when there is none.',
    ],
    [
        'Your choice to receive update emails',
        'To only send update emails when you said yes',
        'Consent',
        'Until you turn it off in your settings or with the link in every update email',
    ],
    [
        'Links you suggest for the links page',
        'To show useful links to everyone after we checked them',
        'Agreement',
        'Until we remove the link. Your account is no longer linked to it when you delete your account.',
    ],
    [
        'Data from the old Satisfactory Planner site: username, email address, password hash, Google ID, your choice about update emails, and your factories, members and production lines',
        'So you can keep using your account and factories on the new site',
        'Agreement',
        'Until you delete your account',
    ],
    [
        'Session: IP address, browser and time of your last visit',
        'To keep you logged in and to spot misuse of an account',
        'Legitimate interest: a safe service',
        'The session ends 2 hours after your last visit and is removed soon after',
    ],
    [
        'Login cookie: a random code linked to your account',
        'To keep you logged in when you tick Remember me or log in with Google',
        'Agreement',
        'Up to 400 days, or until you log out',
    ],
    [
        'Login attempts: email address, IP address, time and whether it worked',
        'To spot and stop people who try to guess passwords',
        'Legitimate interest: a safe service',
        '90 days',
    ],
    [
        'Visits to pages that do not exist or are not allowed: the address, the page you came from, your IP address and your account when you are logged in',
        'To find broken links and misuse',
        'Legitimate interest: a working and safe service',
        '90 days',
    ],
    [
        'Server error logs, which can contain your account ID and IP address',
        'To find and fix errors',
        'Legitimate interest: a working service',
        '14 days',
    ],
];

const umamiRow: [string, string, string, string] = [
    'Visit statistics (Umami): the pages you open, your browser, device type, screen size and country. Your IP address is not stored.',
    'To see which pages are used so we can improve the planner',
    'Consent, only after you accept the cookie banner',
    'Until you withdraw your consent or we stop using Umami',
];

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="grid gap-2">
            <h2 className="font-display text-2xl font-semibold">{title}</h2>
            {children}
        </section>
    );
}

export default function Privacy({ contact, analytics }: { contact: string | null; analytics: boolean }) {
    const mail = contact ? (
        <a href={`mailto:${contact}`} className="underline">
            {contact}
        </a>
    ) : (
        'the contact address that will be shown here'
    );

    return (
        <>
            <Head title="Privacy statement" />
            <AppHeader />
            <main
                id="main"
                tabIndex={-1}
                className="mx-auto grid w-full max-w-3xl gap-8 px-4 pt-10 pb-20 [&_li]:ml-5 [&_li]:list-disc [&_p]:leading-relaxed"
            >
                <div className="grid gap-2">
                    <h1 className="font-display text-4xl font-semibold">Privacy statement</h1>
                    <p className="text-muted-foreground">Last changed on 15 December 2026</p>
                </div>

                <Section title="Who we are">
                    <p>
                        Satisfactory Planner is a hobby project by Programmer Timmy from the Netherlands. We decide what happens with the personal
                        data on this site. Questions or requests about your data go to {mail}. We do not have a data protection officer.
                    </p>
                </Section>

                <Section title="What we keep, why and for how long">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b">
                                    {['Data', 'Why', 'Legal basis', 'How long'].map((label) => (
                                        <th key={label} className="py-2 pr-4 font-semibold">
                                            {label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {(analytics ? [...data, umamiRow] : data).map((row) => (
                                    <tr key={row[0]} className="border-b align-top">
                                        {row.map((cell, i) => (
                                            <td key={i} className="py-2 pr-4">
                                                {cell}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p>We do not use your data for ads, we do not sell it and we do not take automated decisions about you.</p>
                </Section>

                <Section title="Who else receives data">
                    <ul className="grid gap-1">
                        <li>Our hosting provider, which stores the site and its database for us.</li>
                        <li>Our email provider, which sends the emails of your account for us.</li>
                        <li>Google, when you log in with Google.</li>
                        {analytics && <li>Umami, which measures visits after you accept the banner.</li>}
                        <li>Google, which delivers the fonts of this site. Your browser sends your IP address to Google to load them.</li>
                        <li>Anyone we are required to give data to by law.</li>
                    </ul>
                </Section>

                <Section title="Cookies and local storage">
                    <p>
                        We only use cookies that the site needs to work: a session cookie, a login cookie when you tick Remember me or log in with
                        Google, and a security cookie against forged requests (XSRF-TOKEN). Your browser also stores a few preferences, like light or
                        dark mode and the table or card view. They stay on your device.
                        {analytics
                            ? ' Only when you accept the banner, we load Umami to measure visits. Umami does not place tracking cookies, but it does read information from your device, so we ask first. We use no other analytics or tracking.'
                            : ' We use no analytics or tracking cookies.'}
                    </p>
                    {analytics && (
                        <div>
                            <Button variant="outline" size="sm" onClick={resetAnalyticsConsent}>
                                Change my choice
                            </Button>
                        </div>
                    )}
                </Section>

                <Section title="How we protect your data">
                    <p>
                        The site only works over an encrypted connection. Passwords are stored as a hash. A factory is only visible to its members,
                        and what a member may change depends on their role.
                    </p>
                </Section>

                <Section title="Your rights">
                    <p>You may ask us to show, correct, delete or hand over your data, to limit its use or to stop using it. You can also:</p>
                    <ul className="grid gap-1">
                        <li>change your username, email address, password and update emails in your settings,</li>
                        <li>delete your account in your settings, which deletes your data,</li>
                        <li>delete a factory or production line you own,</li>
                        <li>export a production line to a file.</li>
                    </ul>
                    <p>
                        Send other requests to {mail}. We answer within one month. If you are not happy with how we handle your data, you may file a
                        complaint with the Dutch Data Protection Authority (
                        <a href="https://autoriteitpersoonsgegevens.nl" className="underline">
                            Autoriteit Persoonsgegevens
                        </a>
                        ).
                    </p>
                </Section>

                <Section title="Changes">
                    <p>When we change this statement, we change the date at the top.</p>
                </Section>
            </main>
        </>
    );
}
