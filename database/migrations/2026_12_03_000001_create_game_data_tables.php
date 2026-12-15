<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->string('class_name')->unique();
            $table->string('name');
            $table->string('form');
        });

        Schema::create('buildings', function (Blueprint $table) {
            $table->id();
            $table->string('class_name')->unique();
            $table->string('name');
            $table->decimal('power_used', 12, 4)->default(0);
            $table->decimal('power_generation', 12, 4)->default(0);
        });

        Schema::create('recipes', function (Blueprint $table) {
            $table->id();
            $table->string('class_name');
            $table->string('name');
            $table->boolean('is_alternate')->default(false);
            $table->foreignId('building_id')->constrained()->cascadeOnDelete();
            $table->unique(['class_name', 'building_id']);
        });

        Schema::create('recipe_ingredients', function (Blueprint $table) {
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount_per_min', 12, 4);
            $table->primary(['recipe_id', 'item_id']);
        });

        Schema::create('recipe_products', function (Blueprint $table) {
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount_per_min', 12, 4);
            $table->unsignedTinyInteger('position');
            $table->primary(['recipe_id', 'item_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recipe_products');
        Schema::dropIfExists('recipe_ingredients');
        Schema::dropIfExists('recipes');
        Schema::dropIfExists('buildings');
        Schema::dropIfExists('items');
    }
};
