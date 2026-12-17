<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('items', function (Blueprint $table) {
            $table->text('description')->nullable()->after('form');
            $table->unsignedInteger('stack_size')->default(0)->after('description');
            $table->unsignedInteger('sink_points')->default(0)->after('stack_size');
            $table->decimal('energy', 12, 4)->default(0)->after('sink_points');
        });
    }

    public function down(): void
    {
        Schema::table('items', function (Blueprint $table) {
            $table->dropColumn(['description', 'stack_size', 'sink_points', 'energy']);
        });
    }
};
