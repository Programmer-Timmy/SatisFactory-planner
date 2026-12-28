<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLES = ['line_goals', 'production_steps', 'line_extractors', 'line_extra_power'];

    public function up(): void
    {
        foreach (self::TABLES as $name) {
            if (! Schema::hasColumn($name, 'uid')) {
                Schema::table($name, fn (Blueprint $table) => $table->string('uid', 36)->nullable());
            }
            DB::table($name)->whereNull('uid')->update(['uid' => DB::raw('id')]);
            if (! Schema::hasIndex($name, ['uid', 'production_line_id'], 'unique')) {
                Schema::table($name, fn (Blueprint $table) => $table->unique(['uid', 'production_line_id']));
            }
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
