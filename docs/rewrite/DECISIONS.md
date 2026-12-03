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
- Show the "+" on an input only when a recipe makes that item.
- Direction icons: `ArrowDownToLine` for what comes in, `ArrowUpFromLine` for what goes out.

## Frontend components

- Use the shadcn components in `components/ui` first. Only write a custom component when shadcn has none, and keep it small.
- Custom components exist for the game domain (`components/game`) and the page look (`components/panel.tsx`).
- Exception: the name of a factory or line is a bare `<input>` styled as a heading. It grows with its text (`field-sizing-content`) and saves on blur or Enter (factory) or with the line (line).
- Open: native `<select>` is still used for buildings and in the factory page. Prefer `ui/select` for new code.
- Warn in a visible way when a number is wrong for the user, like power use above power production.

## Code style

- Keep the diff as small as possible. Check for a smaller solution before adding code.
- No comments unless the code is really unclear. Explanations belong in `.env.example`.
- No semicolons or em-dashes in prose. Dutch replies must be natural Dutch.
- Run prettier, `tsc`, eslint, Vitest and PHPUnit before committing. Run `npm run build` before a browser check.

## Git

- Work on `feature/laravel-rewrite`. Other work gets `feature/`, `bug/` or `task/` branches in kebab-case, linked to an issue.
- A pull request description has `Closes #<issue>`. Do not open a pull request unless asked.
