<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['factories', 'production_lines'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->unsignedBigInteger('legacy_id')->nullable()->unique();
            });
        }
    }

    public function down(): void
    {
        foreach (['factories', 'production_lines'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropUnique(['legacy_id']);
                $table->dropColumn('legacy_id');
            });
        }
    }
};
