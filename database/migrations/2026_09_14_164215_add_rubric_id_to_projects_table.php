<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('projects', 'rubric_id')) {
            return;
        }

        Schema::table('projects', function (Blueprint $table) {
            $table->foreignId('rubric_id')->nullable()->after('teacher_id')
                ->constrained('rubrics')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropConstrainedForeignId('rubric_id');
        });
    }
};
