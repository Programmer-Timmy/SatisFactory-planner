<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('factories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('image_path')->nullable();
            $table->timestamps();
        });

        Schema::create('factory_members', function (Blueprint $table) {
            $table->foreignId('factory_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role');
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('hidden_at')->nullable();
            $table->timestamp('last_visited_at')->nullable();
            $table->string('layout')->default('cards');
            $table->primary(['factory_id', 'user_id']);
        });

        Schema::create('power_plants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('factory_id')->constrained()->cascadeOnDelete();
            $table->foreignId('building_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('count');
            $table->decimal('clock_speed', 7, 4)->default(100);
        });

        Schema::create('production_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('factory_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('line_goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('production_line_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->restrictOnDelete();
            $table->decimal('rate', 12, 4);
            $table->unsignedInteger('position')->default(0);
        });

        Schema::create('production_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('production_line_id')->constrained()->cascadeOnDelete();
            $table->foreignId('recipe_id')->constrained()->restrictOnDelete();
            $table->decimal('rate', 12, 4);
            $table->decimal('clock_speed', 7, 4)->default(100);
            $table->unsignedTinyInteger('somersloops')->default(0);
            $table->boolean('is_built')->default(false);
            $table->boolean('is_tested')->default(false);
            $table->unsignedInteger('position')->default(0);
        });

        Schema::create('line_imports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('importing_line_id')->constrained('production_lines')->cascadeOnDelete();
            $table->foreignId('exporting_line_id')->constrained('production_lines')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->restrictOnDelete();
            $table->decimal('rate', 12, 4);
            $table->unique(['importing_line_id', 'exporting_line_id', 'item_id']);
        });

        Schema::create('line_extra_power', function (Blueprint $table) {
            $table->id();
            $table->foreignId('production_line_id')->constrained()->cascadeOnDelete();
            $table->foreignId('building_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('count');
            $table->decimal('clock_speed', 7, 4)->default(100);
        });
    }

    public function down(): void
    {
        foreach (['line_extra_power', 'line_imports', 'production_steps', 'line_goals', 'production_lines', 'power_plants', 'factory_members', 'factories'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
