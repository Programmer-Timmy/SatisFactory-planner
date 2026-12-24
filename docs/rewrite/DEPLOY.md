# Deploy

Steps for a Virtualmin host with PHP, MySQL or MariaDB and SSH. The old site stays untouched until the new one works.

## 1. Before you start

- Make a Virtualmin backup of the virtual server (files and database).
- Keep a copy of the old site's files, for example in `public_html_oud` outside the web root.
- Export the old database with users included. A dump without users cannot be imported.
- Create a new empty database and a user for it in Virtualmin. Do not reuse the old database.

## 2. Server setup

- PHP 8.2 or newer. Set it under Server Configuration, PHP Options.
- PHP extensions: `pdo_mysql`, `mbstring`, `xml`, `curl`, `zip`, `bcmath`, `intl`, and `pcntl` for Reverb.
- Composer on the server, run as the domain user.
- Put the app in the home directory of the virtual server, for example `~/app`, not in `public_html`.
- Set the website document root to `~/app/public` (Server Configuration, Website Options, Website documents sub-directory). Only `public/` may be reachable from the web. `.env` and `vendor` must stay outside it.
- Turn on HTTPS (Let's Encrypt in Virtualmin).

## 3. Get the code

Over SSH as the domain user:

```
git clone <repository> ~/app
cd ~/app
git checkout main
```

Without git, upload the files yourself. Never upload `.env`, `node_modules`, `vendor` or `database/database.sqlite`.

## 4. Install

```
composer install --no-dev --optimize-autoloader
cp .env.example .env
php artisan key:generate
```

The frontend build is in `public/build`. Build it locally with `npm ci && npm run build` and upload `public/build`, or build it on the server when Node is there.

## 5. Production `.env`

```
APP_ENV=production
APP_DEBUG=false
APP_URL=https://<your domain>
SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
QUEUE_CONNECTION=database
CACHE_STORE=database

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=<new database>
DB_USERNAME=<user>
DB_PASSWORD=<password>

MAIL_MAILER=smtp
MAIL_HOST=<smtp host>
MAIL_PORT=<port>
MAIL_USERNAME=<user>
MAIL_PASSWORD=<password>
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=<from address>

GOOGLE_CLIENT_ID=<id>
GOOGLE_CLIENT_SECRET=<secret>
GOOGLE_REDIRECT_URI="${APP_URL}/auth/google/callback"
```

- `SESSION_DRIVER` must stay `database`.
- Add `https://<your domain>/auth/google/callback` as an authorised redirect URI in the Google console.
- `APP_URL` must be the public https address. The links in mails are built from it.

## 6. Database

On the first deploy, with an empty database:

```
php artisan migrate --force
php artisan game-data:import
```

`game-data:import` comes before the legacy import because the legacy import maps old recipes, items and buildings to the new ones.

If the migrations were already run once with an older version of the branch, the new columns are missing. On an empty or test database only, run `php artisan migrate:fresh --force` instead. It deletes every table.

## 7. Import the old site

```
php artisan legacy:import <dump.sql> --dry-run
php artisan legacy:import <dump.sql>
```

- The dry run shows the counts and rolls back. Read the `Skipped:` line when it appears.
- The import reads the dump file. It never touches the old database.
- Run it once, on a database that has no factories or lines yet.

## 8. Cache and permissions

```
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

`storage/` and `bootstrap/cache/` must be writable by the domain user.

## 9. Cron

One entry, every minute. It runs the scheduler, which prunes the logs and failed jobs daily:

```
* * * * * cd ~/app && php artisan schedule:run >> /dev/null 2>&1
```

Add it under Scheduled Cron Jobs in Virtualmin, as the domain user.

The queue worker for mails is not part of the schedule. Run `php artisan queue:work --tries=3 --backoff=60` continuously as a service.

## 10. Reverb (live updates)

Reverb is optional. With `BROADCAST_CONNECTION=log` the site works without it.

Add to `.env`, then run `php artisan config:cache` and `php artisan queue:restart`, so the queue worker uses the new settings:

```
BROADCAST_CONNECTION=reverb
REVERB_APP_ID=<random number>
REVERB_APP_KEY=<openssl rand -hex 16>
REVERB_APP_SECRET=<openssl rand -hex 32>
REVERB_HOST=127.0.0.1
REVERB_PORT=8080
REVERB_SCHEME=http
REVERB_SERVER_HOST=127.0.0.1
REVERB_SERVER_PORT=8080
```

Reverb only listens on the server itself. If port 8080 is taken, change both ports and the proxy rule.

Run it as a service next to the queue worker, for example `/etc/systemd/system/satisfactory-reverb.service`. `/usr/bin/php` may be another version than the one chosen in Virtualmin, so use the versioned binary, such as `/usr/bin/php8.4`:

```
[Unit]
Description=Satisfactory Planner Reverb
After=network.target mariadb.service mysql.service

[Service]
User=<domain user>
WorkingDirectory=/home/<domain user>/app
ExecStart=/usr/bin/php8.4 artisan reverb:start
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```
systemctl daemon-reload
systemctl enable --now satisfactory-reverb
```

Browsers connect over the normal https address, so the web server passes the websocket on. For Apache, enable the modules as root:

```
a2enmod proxy proxy_http proxy_wstunnel
```

Then add this to the SSL virtual host (in Virtualmin: Configure SSL Website, Edit Directives) and restart Apache:

```
ProxyPass "/app/" "ws://127.0.0.1:8080/app/"
ProxyPassReverse "/app/" "ws://127.0.0.1:8080/app/"
```

Check with `curl -i https://<your domain>/app/<key> --http1.1 -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ=="`. The answer starts with `101 Switching Protocols` and `pusher:connection_established`. Stop it with Ctrl+C.

## 11. Check

- Open the site over https and sign in.
- Sign in with Google.
- Register a test account and check that the verification mail arrives (the queue needs the worker service).
- Open an imported factory and line and compare the numbers with the old site.
- Look at `storage/logs/laravel.log` for errors.

## Updates later

```
git pull
composer install --no-dev --optimize-autoloader
npm ci && npm run build
php artisan migrate --force
php artisan game-data:import
php artisan queue:restart
php artisan config:cache && php artisan route:cache && php artisan view:cache
php artisan reverb:restart
```

Without Node on the server, upload a new `public/build` instead of building there.

Use `php artisan down` before and `php artisan up` after for a longer update. After the first release every database change must be a new migration. Never use `migrate:fresh` on the live database.

## Rollback

Point the document root back to the old site's folder and restore the Virtualmin backup if needed. The old database was never changed.
