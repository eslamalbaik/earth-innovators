<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('initiatives') || Schema::hasColumn('initiatives', 'benefit_details_en')) {
            return;
        }

        Schema::table('initiatives', function (Blueprint $table) {
            $table->text('benefit_details_en')->nullable()->after('benefit_details');
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('initiatives', 'benefit_details_en')) {
            Schema::table('initiatives', function (Blueprint $table) {
                $table->dropColumn('benefit_details_en');
            });
        }
    }
};
