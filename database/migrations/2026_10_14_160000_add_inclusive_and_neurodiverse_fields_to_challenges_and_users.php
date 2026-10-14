<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. تحديث جدول التحديات لإضافة حقول التمايز والدمج
        Schema::table('challenges', function (Blueprint $table) {
            $table->json('target_audiences')->nullable()->after('age_group');
            $table->json('participation_modes')->nullable()->after('target_audiences');
            $table->json('submission_modalities')->nullable()->after('participation_modes');
            $table->json('accessibility_requirements')->nullable()->after('submission_modalities');
            $table->string('inclusive_readiness', 20)->nullable()->default('yes')->after('accessibility_requirements');
            $table->json('simplified_steps')->nullable()->after('inclusive_readiness');
            $table->string('support_level_required', 30)->nullable()->default('medium')->after('simplified_steps');
            $table->json('assigned_student_ids')->nullable()->after('support_level_required');
        });

        // 2. تحديث جدول المستخدمين لدعم الملف الأكاديمي والحسي لطلاب الهمم وصعوبات التعلم
        Schema::table('users', function (Blueprint $table) {
            $table->json('special_needs_profile')->nullable()->after('innovator_classification');
            $table->json('sensory_preferences')->nullable()->after('special_needs_profile');
        });

        // 3. تحديث جدول تسليمات التحدي لحساب الاستقلالية والنمو المتعدد الوسائط
        Schema::table('challenge_submissions', function (Blueprint $table) {
            $table->string('submission_modality', 50)->nullable()->after('files');
            $table->string('actual_support_level', 30)->nullable()->after('submission_modality');
            $table->json('ai_initial_evaluation')->nullable()->after('feedback');
            $table->decimal('growth_score', 5, 2)->nullable()->after('rating');
            $table->text('growth_analysis')->nullable()->after('growth_score');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('challenges', function (Blueprint $table) {
            $table->dropColumn([
                'target_audiences',
                'participation_modes',
                'submission_modalities',
                'accessibility_requirements',
                'inclusive_readiness',
                'simplified_steps',
                'support_level_required',
                'assigned_student_ids',
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'special_needs_profile',
                'sensory_preferences',
            ]);
        });

        Schema::table('challenge_submissions', function (Blueprint $table) {
            $table->dropColumn([
                'submission_modality',
                'actual_support_level',
                'ai_initial_evaluation',
                'growth_score',
                'growth_analysis',
            ]);
        });
    }
};
