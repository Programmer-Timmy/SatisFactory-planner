<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('buildings', function (Blueprint $table) {
            $table->double('extraction_rate')->default(0)->after('power_generation');
            $table->json('extracts')->nullable()->after('extraction_rate');
            $table->unsignedTinyInteger('somersloop_slots')->default(0)->after('extracts');
        });
    }

    public function down(): void
    {
        Schema::table('buildings', function (Blueprint $table) {
            $table->dropColumn(['extraction_rate', 'extracts', 'somersloop_slots']);
        });
    }
};
