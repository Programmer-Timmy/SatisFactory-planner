# Satisfactory Planner

Plan Satisfactory production lines, see the machines, power and imports you need, and share factories with friends.

Laravel 12, Inertia 2, React 19, TypeScript, Tailwind 4 and shadcn/ui. Design and rewrite plan: [docs/rewrite/PLAN.md](docs/rewrite/PLAN.md).

## Setup

```bash
composer install
npm ci
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan game-data:import
npm run build
php artisan serve
```

`game-data:import` reads `database/data/Docs.json` (from the game's `Docs` folder). Run it again after a game update.

## Tests

```bash
php artisan test
npm test
npx tsc --noEmit
```

Google login needs `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI` in `.env`.
