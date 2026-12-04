# Decisions and conventions

Read this before changing code. Add a line here when a choice is made, so the next change stays consistent.

## Architecture

- The database stores choices only. Every calculated number comes from the TypeScript engine in `resources/js/calc`. Do not store results.
- Game data is served through `/game-data` and read with `useGameData`.
- No `owner_id` on `factories`. The owner is a member with role `owner`.
- Role permissions live in `App\Enums\Role` and `FactoryPolicy`. The frontend only mirrors them (`canEdit`).

## Production lines

- Saving is a manual button, Ctrl+S and a 2.5 s debounced autosave through `router.put`.
- A line takes input from other lines of the same factory through `line_imports`. The free amount of a source is its left over minus what other lines already take.
- "Left over" is the name in the UI for the engine's `exports`.
- Fill in the full chain uses non-alternate, non-converter recipes. A converter recipe is only used for a goal item, never for inputs.
- Undo and redo of the line editor use snapshots (`useHistory`). Edits within 0.8 s merge into one step. Ctrl+Z is ignored while typing in a field, so the field keeps its own text undo.
- Balance keeps the chosen recipes and settings and recalculates the rates from zero. Steps that end at 0/min are removed, missing steps are added like in Fill in the full chain.
- Step cards start collapsed when a line has more than 5 steps. A collapsed card shows its header and the machine count.
- Show the "+" on an input only when a recipe makes that item.
- Direction icons: `ArrowDownToLine` for what comes in, `ArrowUpFromLine` for what goes out.

## Data

- `BigLittleFactorySeeder` loads the main factory from `database/seeders/data/big-little-factory.json`, which was taken from the old database dump. Game objects are stored by class name, so the seeder works with any game data import. Goals are the old exports per item, summed, without zero rows. Buildings that are not in the game data are skipped with a warning.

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

## Code style

- Keep the diff as small as possible. Check for a smaller solution before adding code.
- No comments unless the code is really unclear. Explanations belong in `.env.example`.
- No semicolons or em-dashes in prose. Dutch replies must be natural Dutch.
- Run prettier, `tsc`, eslint, Vitest and PHPUnit before committing. Run `npm run build` before a browser check.

## Git

- Work on `feature/laravel-rewrite`. Other work gets `feature/`, `bug/` or `task/` branches in kebab-case, linked to an issue.
- A pull request description has `Closes #<issue>`. Do not open a pull request unless asked.
