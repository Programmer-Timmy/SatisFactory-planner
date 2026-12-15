<?php

namespace Database\Seeders;

use App\Models\ErrorLog;
use App\Models\HelpfulLink;
use App\Models\LoginAttempt;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        if (User::where('email', 'like', '%@demo.test')->exists()) {
            $this->command?->warn('Demo data already exists, skipped.');

            return;
        }

        mt_srand(7);
        $users = collect(range(1, 60))->map(function (int $number) {
            $joined = now()->subDays(mt_rand(0, 89))->subMinutes(mt_rand(0, 1439));

            return User::factory()->create([
                'username' => fake()->unique()->userName(),
                'email' => "player{$number}@demo.test",
                'email_verified_at' => mt_rand(0, 6) ? $joined : null,
                'wants_updates' => (bool) mt_rand(0, 1),
                'created_at' => $joined,
                'updated_at' => $joined,
            ]);
        });

        $urls = ['/wp-login.php', '/admin.php', '/factories/9999', '/favicon.ico', '/helpfulLinks', '/game_saves', '/.env', '/robots.txt'];
        $ips = array_map(fn () => fake()->ipv4(), range(1, 12));

        for ($day = 0; $day < 90; $day++) {
            $when = fn () => now()->subDays($day)->subMinutes(mt_rand(0, 1439));

            foreach ($users->random(mt_rand(2, 16)) as $user) {
                $at = $when();
                if ($at->lt($user->created_at)) {
                    continue;
                }
                $failed = mt_rand(0, 6) === 0;
                LoginAttempt::create(['user_id' => $failed ? null : $user->id, 'email' => $user->email, 'successful' => ! $failed, 'ip_address' => $ips[array_rand($ips)], 'created_at' => $at]);
            }
            for ($i = mt_rand(0, 4); $i > 0; $i--) {
                LoginAttempt::create(['email' => fake()->safeEmail(), 'successful' => false, 'ip_address' => $ips[mt_rand(0, 2)], 'created_at' => $when()]);
            }
            for ($i = mt_rand(0, 20); $i > 0; $i--) {
                ErrorLog::create([
                    'status' => mt_rand(0, 5) ? 404 : 403,
                    'url' => url($urls[array_rand($urls)]),
                    'referrer' => mt_rand(0, 2) ? null : url('/factories'),
                    'user_id' => mt_rand(0, 3) ? null : $users->random()->id,
                    'ip_address' => $ips[array_rand($ips)],
                    'created_at' => $when(),
                ]);
            }
        }

        HelpfulLink::firstOrCreate(['url' => 'https://satisfactory-calculator.com'], ['name' => 'Satisfactory Calculator', 'description' => 'A suggestion waiting for approval.', 'suggested_by' => $users->first()->id]);
    }
}
