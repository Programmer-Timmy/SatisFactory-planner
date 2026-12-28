<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->precision(6);
    }

    public function down(): void
    {
        $this->precision(0);
    }

    private function precision(int $precision): void
    {
        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            Schema::table('production_lines', fn (Blueprint $table) => $table->timestamp('updated_at', $precision)->nullable()->change());
        }
    }
};
