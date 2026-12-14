# Decisions and conventions

Read this before changing code. Add a line here when a choice is made, so the next change stays consistent.

## Architecture

- The database stores choices only. Every calculated number comes from the TypeScript engine in `resources/js/calc`. Do not store results.
- Game data is served through `/game-data` and read with `useGameData`.
- No `owner_id` on `factories`. The owner is a member with role `owner`.
- Role permissions live in `App\Enums\Role` and `FactoryPolicy`. The frontend only mirrors them (`canEdit`).
- Pending invites are only listed for members who may invite. Other members only see accepted members.
- `auth.user` is `null` for guests. Check it before use on pages a guest can open.
- Owners and engineers change a member's role in the Members dialog. The owner role cannot be given or taken.
- Deleting an account hands each factory it owns to the best remaining accepted member (supervisor, then engineer, then factory worker). A factory without other members is deleted with its lines.

## Production lines

- Saving is a manual button, Ctrl+S and a 2.5 s debounced autosave through `router.put`.
- A save sends the `updated_at` of the line it started from. When the line changed since, the save is refused with an `updated_at` error and the editor offers to load the other version. Nothing is merged. The editor sends the version it last loaded or saved itself, not the `line` prop, because Inertia also refreshes props on a refused save. It does not save while a save runs or after a conflict, until the other version is loaded.
- Production lines are ordered by last update, newest first. Saving a line touches it, also when only its steps changed. `position` only breaks ties.
- A line takes input from other lines of the same factory through `line_imports`. The free amount of a source is its left over minus what other lines already take.
- "Left over" is the name in the UI for the engine's `exports`.
- Fill in the full chain uses non-alternate, non-converter recipes. A converter recipe is only used for a goal item, never for inputs.
- Undo and redo of the line editor use snapshots (`useHistory`). Edits within 0.8 s merge into one step. Ctrl+Z is ignored while typing in a field, so the field keeps its own text undo.
- Balance keeps the chosen recipes and settings and recalculates the rates from zero. Steps that end at 0/min are removed, missing steps are added like in Fill in the full chain.
- Step cards start collapsed when a line has more than 5 steps. A collapsed card shows its header and the machine count.
- An input can be mined (`line_extractors`). A row is a group of nodes with the same purity, extractor and clock. Purity is chosen per row. Extracted surplus becomes left over, and extractor power counts in the line power. See `MINERS.md`.
- The inputs panel has an Open and a Covered group, each sorted by rate, with the covered ones dimmed. An input is open when it is not fully supplied by lines and miners, or when a line is asked for more than it has free (`lib/inputs.ts`). A switch shows only the open ones. Covered inputs are one line and expand on click, open inputs always show their buttons and badges.
- Resource nodes have no identity in the planner. Whether two lines use the same node is up to the user, because the planner cannot know which nodes a player has.
- The engine splits an input over its suppliers in this order: one pool per extractor row (`Flow.supplier = 'mined:<row index>'`), then one pool per imported line (`Flow.supplier = <line id>`). What is left has no supplier and shows as "Not supplied". Unused extractor capacity becomes left over. The diagram only shows what is configured, not whether the other line can really deliver it.
- Power consumers such as stations, lights, the elevator, jump pads, the radar tower and the drone port are imported as buildings, so they can be added to the line power.
- Show the "+" on an input only when a recipe makes that item.
- Without edit rights the line page is read only: edit actions are hidden and fields sit in a disabled `fieldset`.
- A line export is a JSON file that names game objects by class name, so it works in any install. It holds goals, steps and added machines, not the inputs from other lines. Importing replaces those three, keeps the name and can be undone.
- Shortcuts are single keys that are ignored while typing or while a dialog or menu is open. Never take over browser keys like Ctrl+P, Ctrl+V or Ctrl+H. A button opts in with `data-shortcut` (`useShortcuts`).
- The diagram highlights and zooms to the chain of a clicked block instead of showing tooltips. Inputs and left over can be hidden, which lays the graph out again. Build progress adds Built and Tested boxes to the step blocks, a merged block sets all its steps. Green border is tested, dashed is not built.
- Track building works in both views. A grouped table row shows counts, its boxes are on the rows inside.
- The input recipe picker shows the machines needed per recipe at 100% clock without Somersloop. A collapsed step card shows its by-product.
- Direction icons: `ArrowDownToLine` for what comes in, `ArrowUpFromLine` for what goes out.

## Data

- `BigLittleFactorySeeder` loads the main factory from `database/seeders/data/big-little-factory.json`, which was taken from the old database dump. Game objects are stored by class name, so the seeder works with any game data import. Goals are the old exports per item, summed, without zero rows. Buildings that are not in the game data are skipped with a warning.
- `php artisan legacy:import <dump.sql>` copies users, factories, members, lines, steps, power plants and line imports from a SQL dump of the old site. Users are matched by email and password hashes are copied as they are. A factory that an owner already has with the same name is skipped, so the command can be run again. `--dry-run` rolls everything back. The old `production.quantity` is the step rate, goals are the old outputs per item summed, and the old limited export and input tables are not imported.
- The import keeps the old ids in `legacy_id` on factories and lines. Old URLs (`/game_save/{id}`, `/game_save/{id}/production_line/{lineId}`, `/game_saves`) redirect with a 301 through that id. `/game_save/{id}/dedicated_server` goes to the factory, because the dedicated server page is dropped. The import skips its data. `/game_save?id=` goes to `/game_save/{id}`. An unknown id, or a line of another factory, goes to `/factories`. The import skips a save whose `legacy_id` already exists, so renamed factories are not imported twice.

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
- `/demo` renders the real line editor (`lines/show` with `demo`) for guests. Saving and deleting are off, and the Save button becomes Create an account.
- The app header works for guests too, with Log in and Register instead of the account menu.

- `/privacy` describes only what the site really does. Update it in the same commit when data, cookies, third parties or retention change. The contact address comes from `PRIVACY_EMAIL`.
- Registration is limited to 5 attempts per 10 minutes per IP (`throttle:5,10`).

## Code style

- Keep the diff as small as possible. Check for a smaller solution before adding code.
- No comments unless the code is really unclear. Explanations belong in `.env.example`.
- No semicolons or em-dashes in prose. Dutch replies must be natural Dutch.
- Run prettier, `tsc`, eslint, Vitest and PHPUnit before committing. Run `npm run build` before a browser check.
- Vitest runs in jsdom, so hooks can be tested with `@testing-library/react` (`renderHook`). Test files end in `.test.ts` or `.test.tsx`.

## Git

- Work on `feature/laravel-rewrite`. Other work gets `feature/`, `bug/` or `task/` branches in kebab-case, linked to an issue.
- A pull request description has `Closes #<issue>`. Do not open a pull request unless asked.
