# Rewrite plan: Laravel + React

This plan rebuilds Satisfactory Planner as a Laravel app with a React frontend (Inertia, Tailwind and shadcn/ui).
The visual direction is in [`mockup.html`](mockup.html). Open it in a browser from this folder so the item icons load.

## Status

Phases 1 to 8 and 10 are done in a first version. Phase 9 is dropped. Phase 11 has the import and redirects, the cutover itself is not done.

| Phase | State |
|-------|-------|
| 1 Starter kit, CI, theme | Done |
| 2 Game data import, cache, `/game-data` | Done |
| 3 Calculation engine with tests | Done |
| 4 Accounts | Done, with Google login, account deletion and rate limits |
| 5 Factories, members, invites, policies | Done, with tests |
| 6 Line editor | Done, with autosave, conflict check, extra power and Somersloops |
| 7 Factory overview | Lines, power, plants, members. Imports between lines are chosen in the line editor. |
| 8 Diagram and checklist | Done, with build progress in the diagram |
| 9 Dedicated server | Dropped, it does not fit a planner |
| 10 Admin | Done: users, logins, errors, site settings, update mail |
| 11 Legacy import and cutover | `legacy:import` and the old URL redirects are done. The trial run on a production dump and the switch of the domain are not. |

### Decisions that differ from the plan

- No `owner_id` on `factories`. The owner is a member with role `owner`, so there is one place that says who may do what.
- PHPUnit instead of Pest and no Larastan. The sandbox this was built in could not download those packages. Both can be added with `composer require --dev`.
- Role permissions are an assumption, because the old mapping only lives in the production database. See `App\Enums\Role`. Owner can do everything, Engineer everything but delete, Supervisor read and edit, Factory Worker read only.
- A step stores how many Somersloops sit in each machine, up to the slots of the building. Output is multiplied by 1 + filled / slots and power by that factor squared (game data exponent 2). The slots come from the import (`mProductionShardSlotSize`), so a building with 0 slots there takes none. The old site ignored this, so power with a Somersloop is higher than before.
- Machines are split into full machines at the chosen clock speed plus one machine at a lower clock, instead of the old "full machines at 100%" rows.
- The old SFTP deploy workflow is removed from this branch. It uploads folders that no longer exist.

## Goals

1. A codebase that is easy to change: one router, controllers instead of logic in views, migrations, tests.
2. Correct numbers by design: the database stores what the user chose, everything else is calculated.
3. The same features as today, with the most used screens (factory list, factory overview, production line editor) redesigned first.

Not a goal: new features during the rewrite. The UX ideas at the end are planned in, but only after parity.

## Fix now in the current site

These are live bugs. Fix them before starting the rewrite, because the rewrite will take weeks.

| # | Problem | Where | Impact |
|---|---------|-------|--------|
| 1 | Any logged-in user can accept or decline **any** invite by id. Decline deletes the `users_has_game_saves` row, which can also be an accepted membership or an owner row. | `game_saves.php` (`?request=`), `GameSaves::acceptRequest()` / `declineRequest()` | Anyone can remove people from other factories or join factories they were never invited to |
| 2 | Any user with edit rights on one save can delete **any** production line by id. The id is not checked against the save. | `game_save/index.php` (`?productDelete=`), `ProductionLines::deleteProductionLine()` | Data loss in other people's saves |
| 3 | The admin guard checks `private/Views/pages` (capital V). On Linux the folder is `views`, so the check is skipped and admin pages have no check of their own. | `public/index.php` admin block | Possibly every logged-in user can open `/admin`. Verify on the server, because the deploy does not upload `index.php`. |
| 4 | Google OAuth calls run with `CURLOPT_SSL_VERIFYPEER` off. | `login/google-oauth/index.php` | Login can be intercepted |
| 5 | `robots.txt` on the server disallows everything and every page has `noindex, nofollow`. | server, `templates/header.php` | The site cannot be found through search engines |

## Stack

| Part | Choice | Why |
|------|--------|-----|
| Backend | Laravel 12 | Routing, auth, validation, policies, migrations, mail, queues and tests are built in |
| Frontend glue | Inertia 2 | React pages without building and securing a separate API. Sessions and CSRF keep working as normal Laravel. |
| Frontend | React 19 + TypeScript | The current production line editor is already React, so its logic can move over |
| UI | Tailwind 4 + shadcn/ui | Components live in the repo and are easy to restyle to the FICSIT look |
| Starter | Laravel React starter kit | Ships with Inertia, React, TypeScript, Tailwind and shadcn/ui, plus login, registration, email verification and password reset |
| Google login | Laravel Socialite | Replaces the hand-written OAuth flow |
| Database | MySQL | Same as now, which keeps the data migration simple |
| Tests | Pest (PHP), Vitest (calculation engine) | The calculation engine is the most important code and gets the most tests |
| Diagram | Cytoscape (kept) | Works today, only the wrapper is rewritten |
| Cache | Laravel cache | Only for game data (items, recipes, buildings). See [Caching](#caching). |

Use a new repository for the rewrite. The old site stays deployable until the cutover.

## Core rule: store choices, calculate results

Today the client calculates everything, sends the results to the server, and the server stores them next to the inputs. When anything changes (a recipe, another line, a game update) the stored results go stale and nobody notices.

In the rewrite:

- The database stores only what a person chose: recipe, output rate, clock speed, Somersloop, chosen import sources, power plants and checklist state.
- One calculation engine, `resources/js/calc/`, turns those choices into everything else: machines, power, inputs, local usage, left over, allocation between lines.
- The engine is pure TypeScript with no React or DOM code, so it is easy to test with Vitest.
- Pages that need totals (factory list, factory overview) load the choices for all lines of a factory and run the engine in the browser. A factory has tens of steps, not thousands, so this is cheap.
- The server validates the inputs (recipe exists, rate at least 0, clock between 1 and 250) and never accepts a calculated value from the client.

Trade-off: the server cannot answer "how much power does this factory use" without running the engine. Nothing needs that today. If a public API or an email ever needs it, port the engine to PHP and share test fixtures between both.

## New data model

Game data, imported from the game's `Docs.json` by an artisan command:

- `items`, `buildings`, `recipes`, `recipe_ingredients`, `recipe_products`

User data:

| Table | Columns | Replaces |
|-------|---------|----------|
| `users` | Laravel default + `google_id`, `is_admin`, `wants_updates` | `users` (the mixed `verified` column becomes `email_verified_at`) |
| `factories` | `id`, `owner_id`, `name`, `image_path`, timestamps | `game_saves` without `total_power_production` |
| `factory_members` | `factory_id`, `user_id`, `role`, `invited_by`, `accepted_at`, `hidden_at`, `last_visited_at`, `layout` | `users_has_game_saves` |
| `production_lines` | `id`, `factory_id`, `name`, `is_active`, `position`, timestamps | `production_lines` without `power_consumbtion` |
| `line_goals` | `production_line_id`, `item_id`, `rate`, `position` | new: a line can have several goals |
| `production_steps` | `id`, `production_line_id`, `recipe_id`, `rate`, `clock_speed`, `use_somersloop`, `is_built`, `is_tested`, `position` | `production` + `production_settings` + `checklist` |
| `line_imports` | `importing_line_id`, `exporting_line_id`, `item_id`, `rate` | `production_line_import_sources` without `assigned_amount` |
| `line_extra_power` | `production_line_id`, `building_id`, `count`, `clock_speed` | the hand-added rows in `power` (`user = 1`) |
| `power_plants` | `factory_id`, `building_id`, `count`, `clock_speed` | `power_production` |

Dropped completely: `input`, `output`, `power` rows with `user = 0`, `production_settings`, `productionlinesettings`, `checklist`.

Rules for every table:

- Foreign keys with `cascadeOnDelete()`, so deleting a factory or a line can never leave orphans.
- Rates are `decimal(12,4)`, not floats or ints.
- Spelling fixed: `amount`, `power_consumption`, `production_settings` and so on.

## Problems to fix during the rebuild

### Stored data that should be calculated

| # | What is stored | Where | Why it goes wrong |
|---|----------------|-------|-------------------|
| 1 | `input` table with the imports of a line | `ProductionLines::saveProductionLine()` | Calculated from the steps. Stale as soon as a recipe or the game data changes. |
| 2 | `output` table with the output per line | same | Calculated from the steps. Other lines read it for cross-line imports, so a stale row spreads to other lines. |
| 3 | `production.local_usage`, `local_usage2`, `export_ammount_per_min`, `export_ammount_per_min2` | same | Calculated in `ProductionService.ts`, then stored and sent back on load |
| 4 | `production_lines.power_consumbtion` | `saveProductionLine.php` sums `Consumption` sent by the client | Calculated, and the value comes straight from the browser without any check |
| 5 | `power` rows with `user = 0` and `power.power_used` | same | Generated from the steps by `calculateAutoPowerRows()`, then stored |
| 6 | `game_saves.total_power_production` | `ajax/powerProduction/calculate.php` | Calculated from `power_production`. Only updated when that endpoint runs, and `GameSaves::updatePowerProduction(int $power)` drops the decimals. |
| 7 | `production_line_import_sources.assigned_amount` | `ProductionLines::saveImportSources()` | Fixed at the moment the importing line is saved. When the exporting line later produces less, the old amount stays and the item is handed out twice. |

### Data integrity

| # | Problem | Where |
|---|---------|-------|
| 8 | No foreign keys. Deletes are done by hand, outside a transaction, and forget `checklist`, `production_settings` and `productionlinesettings`. | `ProductionLines::deleteProductionLine()`, `deleteProductionLineOnGameId()` |
| 9 | Saving deletes and re-inserts most rows. Ids change on every save, so the client needs `newAndOldIds` and `_force_insert` to keep up. | `saveProductionLine()`, `useProductionLineEditor.ts` |
| 10 | `checklist.production_id` points at production ids that change on save, so the checklist can point at nothing | `Checklist::saveChecklist()` |
| 11 | Steps with no recipe or a rate of 0 are silently dropped on save. A row someone just added disappears. | `ajax/saveProductionLine.php` |
| 12 | `production_settings` is a 1:1 table that is never cleaned up | `insertUpdateProductionSettings()` |
| 13 | `productionlinesettings` stores `auto_import_export`, `auto_power_machine` and `auto_save`, which changelog 1.16.0 says were removed | `ProductionLineSettings` |
| 14 | `users.verified` holds either a token or `1` | `Users::createUser()`, `verifyUser()` |
| 15 | `last_visited` is a flag that costs two updates per page view | `GameSaves::setLastVisitedSaveGame()` |
| 16 | No base schema in the repo. Only one patch file exists, so nobody can set up a fresh database. | `database/migrations/` |
| 17 | Typos in tables and columns: `ammount`, `power_consumbtion`, `produciton_settings`, `export_ammount_per_min2` next to `export_amount_per_min` | many |
| 18 | `output` is deleted twice in one save | `saveProductionLine()` |

### Security

| # | Problem | Fixed in the rewrite by |
|---|---------|-------------------------|
| 19 | Items 1 to 4 of [Fix now](#fix-now-in-the-current-site) | Policies on every route, Socialite |
| 20 | Data is changed through GET links (`?delete=`, `?hide=`, `?request=`, `?productDelete=`) | POST, PATCH and DELETE routes with CSRF |
| 21 | No password reset | Starter kit |
| 22 | Google login has no rate limit | Laravel rate limiter on all login routes |
| 23 | Config differs between the repo and the server (`index.php`, `settings.php`, `autoload.php` and `robots.txt` are not deployed) | Everything in the repo, secrets in `.env` |

### Code structure

| # | Problem | Fixed in the rewrite by |
|---|---------|-------------------------|
| 24 | Four ways to route a request (page files, `/ajax` by header, `Router::get()`, `str_contains('/api')`) | One `routes/web.php` |
| 25 | Views handle `$_GET` and `$_POST` themselves (28 files) | Controllers and Form Requests |
| 26 | Two database classes (`Database`, `NewDatabase`) | Eloquent |
| 27 | The power gauge reads numbers back out of the HTML | Values come from the engine |
| 28 | Copy-pasted markup, for example the hidden save card, which is missing a `>` | React components |
| 29 | PHPMailer copied into `static/`, built JS committed through a husky hook | Composer, Vite build in CI |
| 30 | Keyboard shortcuts take over Ctrl+P, Ctrl+H, Ctrl+Q and Ctrl+V | Only shortcuts the browser does not use |

## Caching

Only game data is cached: items, recipes and buildings. It only changes with a game update.

- `Cache::rememberForever('game-data:v{version}')` with the game data version in the key.
- The import command bumps the version, so old entries are never served.
- The same data goes to the browser once per version, with a long `Cache-Control`.

User data is not cached. It is small, it changes all the time, and caching it only adds stale-data bugs.

## Phases

Each phase ends with something that runs on a staging subdomain.

| Phase | Work | Done when |
|-------|------|-----------|
| 0 | Fix items 1 to 5 in the current site | Fixes are live |
| 1 | New repo from the starter kit, CI (Pest, Vitest, `tsc`, Pint, ESLint), deploy to staging, FICSIT theme tokens | An empty app with the new look is on staging |
| 2 | Game data: migrations, `artisan game-data:import`, cache, public `/api/items`, `/api/recipes`, `/api/buildings` | The API returns the same data as today |
| 3 | Calculation engine: port `ProductionService.ts` and `PowerService.ts`, add cross-line allocation | Golden tests: real lines from the current database give the same numbers in the new engine |
| 4 | Accounts: register, login, verify, reset, Google, account page, delete account | All account flows work, including password reset |
| 5 | Factories: list, create, edit, hide, members, roles, invites, policies | Policy tests cover every role and permission |
| 6 | Production line editor as in the mockup, with autosave and an unsaved-changes warning | A line can be built, changed and reloaded without losing anything |
| 7 | Factory overview: lines, totals, left over, power plants, imports between lines | The numbers match phase 3 |
| 8 | Diagram and checklist | Feature parity with today |
| 9 | Dropped: dedicated server page | |
| 10 | Admin: users, error logs, login attempts, site settings, update mail | Feature parity with today |
| 11 | Data migration and cutover (see below) | The new site is live on the main domain |

## Data migration and cutover

1. `artisan legacy:import` reads the old database through a second connection and only copies choices: users, factories, members, lines, steps (recipe, rate, clock, Somersloop, checklist), import sources (rate only), hand-added power rows and power plants.
2. Password hashes are copied as they are. The old site uses `password_hash(PASSWORD_DEFAULT)`, which is bcrypt, and Laravel reads that.
3. Check every imported line by running the engine and comparing it with the stored `output` of the old database. Differences are listed, not hidden.
4. Run the import on a copy of the production database first, as many times as needed.
5. Cutover: maintenance mode on the old site, final import, switch the domain, redirect old URLs.
6. Keep the old database read-only for 30 days.

| Old URL | New URL |
|---------|---------|
| `/game_saves` | `/factories` |
| `/game_save/{id}` | `/factories/{id}` |
| `/game_save/{id}/production_line/{lineId}` | `/factories/{id}/lines/{lineId}` |
| `/game_save/{id}/dedicated_server` | `/factories/{id}` |
| `/account` | `/settings/profile` |
| `/helpfulLinks` | `/links` |

## After parity

These came out of the usage review. They are cheap to add once the new editor exists.

- One or more goals per line ("12 Reinforced Iron Plate per minute") and a "Fill in the full chain" button that keeps adding the default recipe for every input until only raw resources are left.
- Public pages (home, links, changelog) indexable by search engines, with a sitemap.
- Try the planner without an account, and save it to an account later.

## Open questions

1. Does the hosting support SSH, Composer and running `php artisan migrate`? The current deploy only uploads files over SFTP. If not, build `vendor/` in CI and upload it, or move to a host that supports Laravel.
2. Is "Factory" the right name for what is now called "Game save"? The mockup uses it.
3. ~~Is the dedicated server feature used?~~ Dropped. It does not fit a planner.
