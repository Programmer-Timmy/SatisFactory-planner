# Decisions and conventions

Read this before changing code. Add a line here when a choice is made, so the next change stays consistent.

## Architecture

- The database stores choices only. Every calculated number comes from the TypeScript engine in `resources/js/calc`. Do not store results.
- Game data is served through `/game-data` and read with `useGameData`.
- User data points to game data with `restrictOnDelete`. A game data import that would remove an item, building or recipe that is still in use fails instead of deleting user data.
- No `owner_id` on `factories`. The owner is a member with role `owner`.
- Role permissions live in `App\Enums\Role` and `FactoryPolicy`. The frontend only mirrors them (`canEdit`).
- Pending invites are only listed for members who may invite. Other members only see accepted members.
- `auth.user` is `null` for guests although its type says `User`. Check it before use on pages a guest can open (home, demo, privacy).
- Owners and engineers change a member's role in the Members dialog. The owner role cannot be given or taken.
- Deleting an account hands each factory it owns to the best remaining accepted member (supervisor, then engineer, then factory worker). A factory without other members is deleted with its lines.

## Production lines

- Saving is a manual button, Ctrl+S and an autosave 0.3 s after the last edit. It sends only the differences with what the browser last knew the server had (`lib/line-changes.ts`) to the `changes` route, one request at a time.
- The browser never sends the whole line. `PUT factories/{factory}/lines/{line}` and its `updated_at` check stay for tabs opened before this change and for the seeder. Remove the route when no old tab can be left.
- A save answers with the line and the other lines of the factory as they are now. The same is fetched as JSON (the line page with `Accept: application/json`) when the page opens, on `LineSaved` and after joining the channel, and tried again when that fails. Each answer goes into the Inertia page props (`router.replace`), so Back does not restore old values. It is skipped while a navigation is loading, because it would cancel that navigation. What someone else changed is taken over, also with unsaved work. A field with an unsaved edit keeps its value and old value, so the server decides. A fetch that was started before a save is dropped. Taking over a change clears the undo history.
- A save without an answer is retried with a growing delay, and fetches the line first, so a row is not added blindly, the own earlier value is not seen as a conflict and a row brought back after an own delete is added again. A rejected value (422) waits for another edit. A deleted line (404) or lost rights (403) stop saving.
- A refused change shows the value of the other person and a message that names it, until it is dismissed.
- The browser Back button does not ask for confirmation and an edit made less than 0.3 s earlier is lost. Inertia does not fire an event we can cancel for history navigation.
- Rows of goals, steps, extractors and extra power are identified by `uid`, never by the database id. The browser makes it for a new row (`keyed`), the server only when a row arrives without one, and it is unique per line. Rows from before this have their id as `uid`, so a `uid` is only unique within its own kind of row. So everyone editing knows a row by the same key, also after saving and after undo brings it back. Imports need none, the exporting line and item already identify them. A line file holds no `uid`.
- Production lines are ordered by last update, newest first. Saving a line touches it, also when only its steps changed. `updated_at` is the save version. It has microseconds and always moves forward (`ProductionLine::nextVersion`). `position` only breaks ties.
- A line takes input from other lines of the same factory through `line_imports`. The free amount of a source is its left over minus what other lines already take.
- "Left over" is the name in the UI for the engine's `exports`.
- An inactive line neither supplies nor takes items from other lines. Its own numbers are still calculated.
- Only ores, water and crude oil can be mined. Other items need a recipe or another line.
- Fill in the full chain uses non-alternate, non-converter recipes. A converter recipe is only used for a goal item, never for inputs.
- Undo and redo of the line editor use snapshots (`useHistory`). Edits within 0.8 s merge into one step. Ctrl+Z is ignored while typing in a field, so the field keeps its own text undo.
- Balance keeps the chosen recipes and settings and recalculates the rates from zero. Steps that end at 0/min are removed, missing steps are added like in Fill in the full chain.
- Step cards start collapsed when a line has more than 5 steps. A collapsed card shows its header and the machine count.
- An input can be mined (`line_extractors`). A row is a group of nodes with the same purity, extractor and clock. Purity is chosen per row. Extracted surplus becomes left over, and extractor power counts in the line power. See `MINERS.md`.
- A resource well is a Pressurizer row (count is wells, has the clock and the power) and Resource Well Extractor rows (count is nodes, has the purity, no clock of its own). The output of every extractor follows the clock of the Pressurizer of the same item, and is 0 without one. All wells of one item in a line share one clock. A Water Extractor is placed in the water, so its count is extractors and it has no purity. A Resource Well Extractor can only be chosen when the line has a Pressurizer row for that item, because it makes nothing without one. Which items a building can extract comes from the import (`mAllowedResources`, or for miners every resource with an allowed form), stored as `buildings.extracts`. A new extractor row starts at 100% clock.
- No machine runs below 1% clock. A last machine below 1% runs at 1% and the full machines are slowed down to keep the rate.
- The inputs panel has an Open and a Covered group, each sorted by rate, with the covered ones dimmed. An input is open when it is not fully supplied by lines and miners, or when a line is asked for more than it has free (`lib/inputs.ts`). A switch shows only the open ones. Covered inputs are one line and expand on click, open inputs always show their buttons and badges.
- Resource nodes have no identity in the planner. Whether two lines use the same node is up to the user, because the planner cannot know which nodes a player has.
- The engine splits an input over its suppliers in this order: one pool per extractor row (`Flow.supplier = 'mined:<row index>'`), then one pool per imported line (`Flow.supplier = <line id>`). What is left has no supplier and shows as "Not supplied". Unused extractor capacity becomes left over. The diagram only shows what is configured, not whether the other line can really deliver it.
- Buildings with variable power (Particle Accelerator, Converter, Quantum Encoder) use the average power of the recipe, its constant plus half its factor (`recipes.power_used`). Other recipes use the power of their building.
- Power consumers such as stations, lights, the elevator, jump pads, the radar tower and the drone port are imported as buildings, so they can be added to the line power.
- Show the "+" on an input only when a recipe makes that item.
- Without edit rights the line page is read only: edit actions are hidden and fields sit in a disabled `fieldset`.
- A line export is a JSON file that names game objects by class name, so it works in any install. It holds goals, steps and added machines, not the inputs from other lines. Importing replaces those three, keeps the name and can be undone.
- Shortcuts are single keys that are ignored while typing or while a dialog or menu is open. Never take over browser keys like Ctrl+P, Ctrl+V or Ctrl+H. A button opts in with `data-shortcut` (`useShortcuts`).
- The diagram highlights and zooms to the chain of a clicked block instead of showing tooltips. Inputs and left over can be hidden, which lays the graph out again. Build progress adds Built and Tested boxes to the step blocks, a merged block sets all its steps. Green border is tested, dashed is not built.
- An Input block lists every supplier (extractor row, line, not supplied) as a row, but draws one line per consumer from a single point. The rows are not connection points. The engine still splits inputs per supplier.
- Track building works in both views. A grouped table row shows counts, its boxes are on the rows inside.
- The input recipe picker shows the machines needed per recipe at 100% clock without Somersloop. A collapsed step card shows its by-product.
- A building can be overclocked when `mCanChangePotential` is True and it makes something (has recipes), extracts something or generates power. Everything else, like stations and the Drone Port, has `buildings.can_overclock` false. The game data has no Power Shard slot count, so this is inferred. Its clock field is hidden and the row is reset to 100% when it is chosen.
- A step stores the number of Somersloops per machine, not a switch. The legacy import and old line files turn "on" into 4, which is clamped to the slots of the building. The Docs.json slot size is leading. The only exception is the Smelter, which has 0 there but one slot in the game, so the import makes it 1 when it is 0.
- Direction icons: `ArrowDownToLine` for what comes in, `ArrowUpFromLine` for what goes out.

## Live collaboration

- Several people edit one production line at the same time through Laravel Reverb (#124). It is built in three phases that can each go live on their own: first presence on a line, then changes per field after about 0.3 s (also in the diagram and in imports from other lines of the factory), then live typing with a colored border and name on the field or step.
- The server decides the order and the last change to a field wins. Deleting beats editing. No CRDT.
- After a lost connection every change carries the old value. If someone else changed the field in the meantime, their value stays and the user is told what was not applied. A removed step stays removed.
- Undo only reverts your own changes and skips fields that someone else changed afterwards.
- Single changes go to `PATCH factories/{factory}/lines/{line}/changes` as JSON, grouped per kind of row (`goals`, `steps`, `extractors`, `extra_power`, `imports`) in `add`, `update` and `delete`, with `{old, value}` per field. `name` and `is_active` of the line are sent at the top level as `{old, value}`. One request is atomic under the line lock. With `live: true` the fields are written whatever their value, so the last change to arrive wins. The client sends it only while it has been on the line channel since the edit and no save has failed, and never for undo or redo. Without Reverb it is never sent, because the browser does not see the others live, so their value stays and the user is told. Without it a field is only written when it still has the old value (numbers compared at 4 decimals), otherwise it is returned in `skipped` with the current value. Names and purity are compared exactly. A change to a removed row is skipped, and so is an import added from a removed line. A new goal or step goes to the `position` it is sent with (its index in the list), or to the end. An add with a `uid` that exists is an update without old values. Imports have no `uid`, so `update` and `delete` name them by `exporting_line_id` and `item_id`. Adding an import that exists is also an update without an old value, because two people can add the same one. A single change is validated with the same rules as the whole line.
- Read-only members see everything live and are listed as present, but change nothing.
- Without a connection saving still works over HTTP and the page says "not live". After reconnecting the line is loaded again.
- Balance, Fill in the full chain and import arrive as one change with the name of who did it. Import first warns when someone else is on the line.
- The Save button and Ctrl+S stay.
- Out of scope: mouse cursors, a live factory overview and colored borders in the diagram.
- A line has the presence channel `factories.{factory}.lines.{line}` for accepted members of any role (`routes/channels.php`). The browser gets the app key as the shared `reverbKey` prop, null when Reverb is off, so turning it on or off needs no build. It connects to the host of the page, on port 443 over https and on port 8080 over http (local). Removing or leaving a factory and deleting an account close that user's sockets (`User::disconnectSockets`), so a new join is authorized again.
- Reverb is optional and off with `BROADCAST_CONNECTION=log`. The app publishes to it on `127.0.0.1` and the web server only passes `/app/` on, so the publish API is not public. The Reverb and broadcasting config of the packages is used unpublished.
- After a save (whole line or changes) or delete the server sends `LineSaved` or `LineDeleted` without data to the others on the line (`X-Socket-ID` leaves out the own tab). It is sent in the request, not queued, so it needs no queue worker. It is rescued and times out after 2 s, so saving never depends on Reverb.
- On `LineSaved` the page fetches the line again. On `LineDeleted` it stops saving and goes to the factory if nothing is unsaved.

## Site and admin

- Helpful links and the changelog are public. A link suggested by a user waits for an admin to approve it, a link suggested by an admin is approved at once. The changelog comes from `database/data/changelog.json`, newest first.
- Admin pages sit behind the `admin` middleware (`users.is_admin`). There is no separate site owner. An admin cannot change or delete their own account there.
- Login attempts and 403 or 404 responses are logged in the database and pruned after 90 days (`model:prune`, scheduled daily). Unknown URLs reach the logger through a fallback route.
- The 403, 404 and 503 pages are Blade views in `resources/views/errors` with one shared `terminal` layout, so they work without React. The terminal text types itself, except with reduced motion. A click or key shows it at once.
- The admin overview shows daily charts (7, 30 or 90 days) of new users, logins and errors, built from plain HTML with the fixed series colors. Each chart has a hover tooltip and a hidden table for screen readers.
- Every admin list page has a summary row, a daily chart, a period choice (7, 30 or 90 days) and filters kept in the address, so a view can be shared as a link.
- Users can switch update mails on or off in their profile (`wants_updates`). An account without a password (Google sign-in) sets a password without a current one and confirms deleting by typing its email address.
- `php artisan db:seed --class=DemoDataSeeder` fills users, login attempts and errors for the admin pages. Demo users end in `@demo.test`. It runs only once.
- Email verification is required (`MustVerifyEmail`, `verified` middleware on the planner and admin routes). Unverified users can still open the public pages and their settings. Changing the email address asks for verification again, a Google sign-in counts as verified, and imported old users keep their old verified state.
- Mails use the published Laravel mail views in `resources/views/vendor/mail` with the site colors (orange buttons, the SP mark, the same greys). New mails are markdown mails so they get the same look. Verification and password reset mails are queued (`QueuedVerifyEmail`, `QueuedResetPassword`).
- Anything that sends mail or can be spammed has a named rate limiter in `AppServiceProvider` (register, password reset, profile, suggest link, update mail), plus the login and verification limits. Use named limiters, because a plain `throttle:5,1` shares one counter between all routes for a signed in user.
- Email addresses are stored in lowercase. `LowercaseEmail` lowercases the `email` field of every web request, so typing capitals works everywhere.
- Users have a unique `username` (max 45) instead of a name. It is shown in member lists, the admin pages and the account menu. A Google sign-in gets a username made from the Google name, with a number added if it is taken. An admin can send a user a password reset link from the user list, and users reset it themselves through Forgot password.
- The members dialog shows a role guide table (`resources/js/lib/roles.ts`). Keep it in step with the factory policy when permissions change.
- Maintenance mode is a flag in `site_settings`. Admins, the allowed IP addresses and the login page stay reachable. Everyone else gets a 503.
- The update mail has a signed unsubscribe link per user and the `List-Unsubscribe` headers for one-click unsubscribe. The link opens a page with a button, the POST does the change, so mail scanners that open links do not unsubscribe anyone. The old `/unsubscribe?email=` link redirects to the settings.
- The update mail is queued per user, only for verified users who want updates, so a queue worker must run. The worker runs continuously as a service and is not in the schedule. Run `php artisan queue:restart` after a deploy, so it loads the new code.
- A member can hide a factory for themselves (`factory_members.hidden_at`). Hidden factories are listed under the factories on the overview with a Show button.
- Umami is off unless `UMAMI_WEBSITE_ID` is set. Its script is only injected after the visitor accepts the cookie banner (`AnalyticsConsent`, choice kept in `localStorage`). The privacy page changes with the setting and has a button to change the choice.
- `/items` and `/items/{slug}` are public pages built from the cached game data. The slug is the item name, and only items that appear in a recipe get a page. `ItemController::pages` is the one list of them, also used by the sitemap. An item page shows the form, energy, stack size and sink points from `Docs.json`, stored on `items`. Energy of 0 is left out. Sink points show "Not sinkable" for fluids, gases and items with 0 points. Fluids show the stack size and energy in m³. The recipe lists are one row per recipe with the input and output on the left and the building and its power on the right. An item that can be extracted gets a row per extractor kind at the top of the list, Miner Mk.1 to Mk.3 in one row, with the rate at a normal node and 100% clock speed. The meta description names the extractor for items that can be extracted, otherwise the standard recipe, and then the item description. Every item page has `BreadcrumbList` JSON-LD through `jsonLd`. The page text is rendered by React, only the title and description are in the first HTML.
- `/sitemap.xml` lists the public pages by hand and `/robots.txt` is a route that blocks the private paths and points to it. Add new public pages to the list in `routes/web.php`. Every page gets a canonical link without the query string and site wide Open Graph tags from `app.blade.php`. A public page passes `seoTitle` and `seoDescription` with `withViewData`, so the title, description and Open Graph tags are in the first HTML. The page itself still sets only its title with `Head`. Every page shares `public/images/og.jpg` (1200x630) as its preview image, except an item page, which passes `seoImage` with its own 64x64 icon and gets the small `summary` Twitter card. A page can add structured data by passing `jsonLd` with `withViewData`, which the root view prints as JSON-LD (only the home page has it).

## Data

- `BigLittleFactorySeeder` loads the main factory from `database/seeders/data/big-little-factory.json`, which was taken from the old database dump. Game objects are stored by class name, so the seeder works with any game data import. Goals are the old exports per item, summed, without zero rows. Buildings that are not in the game data are skipped with a warning.
- `php artisan legacy:import <dump.sql>` copies users, factories, members, lines, steps, power plants and line imports from a SQL dump of the old site. Users are matched by email and password hashes are copied as they are. A factory with the same id, name and owner is skipped, so the command can be run again. The same id with another name or owner stops the import, and nothing is imported. A taken username gets a number, two old accounts whose emails only differ in case are merged, and both are listed as skipped. `--dry-run` rolls everything back. Helpful links are imported too. Factories and lines keep their old id, so the redirects from the old URLs in `routes/web.php` land on the same factory and line.
- The dedicated server page is not rebuilt. Its old URL redirects to the factory. `/game_save?id=` goes to `/factories/{id}` and `/home` to `/`. Factory images of the old site are not imported, because the new site shows no factory images. Roles are matched by the name in the old `roles` table. The old `production.quantity` is the step rate, goals are the old outputs per item summed, and the old limited export and input tables are not imported.

- Migrations were edited in place before launch (`restrictOnDelete`, `double` rates, `power_used`). A database that ran the old versions needs `php artisan migrate:fresh` and `php artisan game-data:import`. After a deploy that changes the game data code, run `game-data:import` or the site serves the old cached data.
- A game data import stops with a list of the recipes, items and buildings that are gone but still used, and imports nothing.
- Sessions must use `SESSION_DRIVER=database`. Ending the other sessions after a password change or a Google link deletes rows from the `sessions` table.

## Frontend components

- Use the shadcn components in `components/ui` first. Only write a custom component when shadcn has none, and keep it small.
- Custom components exist for the game domain (`components/game`) and the page look (`components/panel.tsx`).
- Exception: the name of a factory or line is a bare `<input>` styled as a heading. It grows with its text (`field-sizing-content`) and saves on blur or Enter (factory) or with the line (line).
- Use `ui/select` for short fixed lists. Lists of game data (items, recipes, buildings) use a searchable Popover with Command and show icons. No native `<select>`.
- Charts use the 8 fixed series colors (`--series-1` to `--series-8`, validated for both themes with the dataviz validator). Colors never repeat: with more than 8 lines the 7 largest keep a color and the rest fold into Other.
- The factory Left over panel shows one row per item with the total and the lines it comes from.
- An Alien Power Augmenter adds +10% to the factory's power, or +30% when the row is marked as fueled with Alien Power Matrix (`power_plants.fueled`). Bonuses of several augmenters add up. The MW per row is without the bonus, the total includes it.
- Warn in a visible way when a number is wrong for the user, like power use above power production.

- Hover hints use `Hint` (shadcn Tooltip), never the `title` attribute. The `TooltipProvider` sits once in `app.tsx`.
- Clickable elements get a pointer cursor from one global rule in `resources/css/app.css`. Do not add `cursor-pointer` per button.

- The home page shows the planner with real screenshots from `public/images/home` (WebP, 1280 px wide), taken from the Big Little Factory seed. No illustrations. Retake them when the screens change.
- `/demo` renders the real line editor (`lines/show` with `demo`) for guests. Saving and deleting are off, and the Save button becomes Create an account, or Open your factories when signed in.
- The app header works for guests too, with Log in and Register instead of the account menu. Below the sm breakpoint the main navigation is a menu button that opens a full-width panel, because the links do not fit next to the account buttons.

- `/privacy` describes only what the site really does. Update it in the same commit when data, cookies, third parties or retention change. The contact address comes from `PRIVACY_EMAIL`.

## Frontend structure

- All HTTP requests go through `resources/js/services/<domain>.ts`, plain functions over the Inertia `router`, or `fetch` for JSON routes. Components and pages never call `router` directly. Form posts pass the `useForm` object to the service.
- Pages only compose. UI parts live in `components/<domain>`, page state and side effects in `hooks/use-<page>-*.ts`, derived numbers in pure functions in `lib` with a Vitest test. Keep every file under about 300 lines.
- `ItemIcon` in `components/game` is the one item icon with its name tooltip.
- `eslint-plugin-jsx-a11y` recommended rules are on and stay at zero errors. Avoid `autoFocus` and `title` hints.
- A field with an error uses `errorProps(field, message)` on the input and `<InputError field=... />` (`role="alert"`). The app header holds the skip link and layouts render `<main id="main" tabIndex={-1}>`.
- Fonts are self-hosted through `@fontsource` packages imported in `app.css`, so the site loads nothing from Google and the privacy page does not list it.
- The save status of the line editor is a polite live region. Icon-only buttons in repeated rows carry the item name.

## Backend structure

- Eager load a line's relations with `ProductionLine::withDetails()` and filter log tables by period with the `InLastDays` scope.
- Pages get their data shaped by a JsonResource, passed to Inertia with `->resolve()` so there is no `data` wrapper. The factory overview, invites and members use this.
- Who may do what lives in `FactoryPolicy`. It is enforced once, per route, with `can:<ability>,factory` middleware in `routes/web.php`. Controllers and FormRequests do not authorize. Middleware runs before validation, so a non-member always gets a 403. `FactoryAuthorizationTest` fails when a `factories/{factory}` route has no `can:` middleware. `accept` and `decline` of an invite are the exception, they only match the invited user in their query.
- Request validation goes in a FormRequest, not `$request->validate()` in controllers.
- `selectRaw` only holds fixed strings. User input is bound or clamped to a whitelist first.

## Code style

- Keep the diff as small as possible. Check for a smaller solution before adding code.
- No comments unless the code is really unclear. Explanations belong in `.env.example`.
- No semicolons or em-dashes in prose. Dutch replies must be natural Dutch.
- Run prettier, `tsc`, eslint, Vitest and PHPUnit before committing. Run `npm run build` before a browser check.
- Vitest runs in jsdom, so hooks can be tested with `@testing-library/react` (`renderHook`). Test files end in `.test.ts` or `.test.tsx`.
- Target WCAG 2.2 AA. Every control has an accessible name, repeated rows name their row, every page has one `h1` and a `main`. Check new pages with axe in light and dark mode.

## Git

- Work gets `feature/`, `bug/` or `task/` branches in kebab-case, linked to an issue. A large feature gets one `feature/` branch that the pull requests of its sub-issues merge into, before one pull request to `main`.
- A pull request description has `Closes #<issue>`. Do not open a pull request unless asked.
