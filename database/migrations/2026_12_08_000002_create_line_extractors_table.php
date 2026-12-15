<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('line_extractors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('production_line_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->restrictOnDelete();
            $table->foreignId('building_id')->constrained()->restrictOnDelete();
            $table->string('purity');
            $table->unsignedInteger('count');
            $table->decimal('clock_speed', 7, 4)->default(100);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('line_extractors');
    }
};
