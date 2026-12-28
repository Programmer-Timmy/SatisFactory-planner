<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    private const TABLES = ['line_goals', 'production_steps', 'line_extractors', 'line_extra_power'];

    public function up(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->string('uid', 36)->nullable());
            DB::table($name)->lazyById()->each(fn ($row) => DB::table($name)->where('id', $row->id)->update(['uid' => (string) Str::uuid()]));
            Schema::table($name, fn (Blueprint $table) => $table->unique(['uid', 'production_line_id']));
        }
    }

    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropUnique(['uid', 'production_line_id']);
                $table->dropColumn('uid');
            });
        }
    }
};
