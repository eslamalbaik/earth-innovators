<?php

namespace Database\Seeders;

use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class InclusiveChallengesDemoSeeder extends Seeder
{
    public function run(): void
    {
        // 1. استدعاء المعلم والمدرسة
        $school = User::where('email', 'school@demo.com')->first() ?? User::firstOrCreate(
            ['email' => 'school@demo.com'],
            [
                'name' => 'مدرسة الأمل النموذجية',
                'password' => Hash::make('password'),
                'role' => 'school',
                'membership_type' => 'subscription',
                'institution' => 'مدرسة الأمل النموذجية',
            ]
        );

        $teacher = User::where('email', 'teacher1@demo.com')->first() ?? User::firstOrCreate(
            ['email' => 'teacher1@demo.com'],
            [
                'name' => 'الأستاذ أحمد المنصوري',
                'password' => Hash::make('password'),
                'role' => 'teacher',
                'school_id' => $school->id,
                'membership_type' => 'subscription',
            ]
        );

        // 2. إعداد طلاب مع ملفات الدمج (توحد وصعوبات تعلم)
        $studentAutism = User::updateOrCreate(
            ['email' => 'student.autism@demo.com'],
            [
                'name' => 'عمر خالد (مسار طيف التوحد)',
                'password' => Hash::make('password'),
                'role' => 'student',
                'school_id' => $school->id,
                'teacher_id' => $teacher->id,
                'membership_type' => 'basic',
                'year' => 4,
                'grade' => '4',
                'section' => 'A',
                'points' => 120,
                'special_needs_profile' => [
                    'category' => 'autism',
                    'title' => 'طيف التوحد',
                    'support_level' => 'medium',
                    'notes' => 'يفضل التوجيهات المصورة، التعليمات ذات الخطوات القصيرة، وبيئة العمل الهادئة.',
                ],
                'sensory_preferences' => [
                    'visual_guide' => true,
                    'calm_environment' => true,
                    'reduced_stimuli' => true,
                    'audio_enabled' => true,
                ],
            ]
        );

        $studentLearning = User::updateOrCreate(
            ['email' => 'student.learning@demo.com'],
            [
                'name' => 'سارة الشامسي (صعوبات تعلم)',
                'password' => Hash::make('password'),
                'role' => 'student',
                'school_id' => $school->id,
                'teacher_id' => $teacher->id,
                'membership_type' => 'basic',
                'year' => 5,
                'grade' => '5',
                'section' => 'B',
                'points' => 95,
                'special_needs_profile' => [
                    'category' => 'learning_difficulties',
                    'title' => 'صعوبات القراءة والكتابة',
                    'support_level' => 'light',
                    'notes' => 'تفضل التسجيل الصوتي أو الرسم بدلاً من كتابة المقالات المطولة.',
                ],
            ]
        );

        // تحديث student1 من الحسابات التجريبية الافتراضية ليكون أيضاً ضمن مسار التوحد
        $defaultStudent1 = User::where('email', 'student1@demo.com')->first();
        if ($defaultStudent1) {
            $defaultStudent1->update([
                'special_needs_profile' => [
                    'category' => 'autism',
                    'title' => 'طيف التوحد',
                    'support_level' => 'medium',
                ],
            ]);
        }

        // 3. إنشاء تحديات دامجة تجريبية جاهزة للتجربة الفورية
        $challenge = Challenge::updateOrCreate(
            ['title_ar' => 'تحدي تصميم حديقة حسية هادئة 🌿'],
            [
                'created_by' => $teacher->id,
                'school_id' => $school->id,
                'title' => 'Calm Sensory Garden Challenge',
                'title_ar' => 'تحدي تصميم حديقة حسية هادئة 🌿',
                'objective' => 'Design a relaxing sensory space model with natural items.',
                'objective_ar' => 'تصميم مجسم أو رسمة لحديقة حسية تساعد على الهدوء والتركيز وتعتمد على ملامس وألوان مريحة.',
                'description' => 'A hands-on, creative challenge for neurodiverse innovators.',
                'description_ar' => 'تحدٍ تفاعلي مخصص لأبطالنا المبتكرين. استخدم خيالك لتصميم بيئة حسية جميلة تساعد على الراحة والسكينة باستخدام الورق أو الكرتون أو الرسم.',
                'instructions' => 'Follow the 5 simple steps: Think, Make, Test, Photo, Send.',
                'instructions_ar' => 'اتبع الخطوات الخمس السهلة: فكر في الفكرة، اصنع أو ارسم، جرب عملك، التقط صورة واضحة، وأرسلها للمعلم.',
                'challenge_type' => 'artistic_creative',
                'category' => 'arts',
                'age_group' => '6-9',
                'difficulty' => 'easy',
                'start_date' => now()->subDays(2),
                'deadline' => now()->addDays(20),
                'status' => 'active',
                'points_reward' => 50,
                'max_participants' => 30,
                'target_audiences' => ['autism', 'learning_difficulties', 'kids_6_9', 'all'],
                'participation_modes' => ['independent', 'with_teacher', 'with_parent'],
                'submission_modalities' => ['drawing', 'model_photo', 'image', 'audio', 'video'],
                'accessibility_requirements' => [
                    'visual_instructions',
                    'short_steps',
                    'extra_time',
                    'allow_retry',
                    'no_writing_required',
                    'calm_environment',
                    'picture_instructions',
                ],
                'inclusive_readiness' => 'yes',
                'simplified_steps' => [
                    'think' => 'ما هي النباتات والألوان والأشياء الهادئة التي تحب وجودها في حديقتك؟ 🧠',
                    'make'  => 'استخدم الألوان لرسم الحديقة، أو اصنع مجسماً صغيراً من علب الكرتون والصلصال 🛠️',
                    'test'  => 'انظر إلى ما صنعته وتأكد من أنه يشعرك بالراحة والسرور 🔬',
                    'photo' => 'التقط صورة واضحة ومشرقة لمجسمك أو سجّل مقطعاً صوتياً تشرح فيه فكرتك 📸',
                    'send'  => 'اضغط زر الإرسال لتنضم مشاركتك إلى معرض المبتكرين ويراها معلمك 🚀',
                ],
                'support_level_required' => 'medium',
                'assigned_student_ids' => array_filter([$studentAutism->id, $studentLearning->id, $defaultStudent1?->id]),
            ]
        );

        // 4. تسليم سابق للطالب لعرض مؤشر النمو والتطور في الاستقلالية
        ChallengeSubmission::updateOrCreate(
            [
                'challenge_id' => $challenge->id,
                'student_id' => $studentAutism->id,
            ],
            [
                'answer' => 'رسمت حديقة باللون الأخضر والأزرق وبها ركن هادئ للقراءة ومجسم شجرة من الورق الملون.',
                'comment' => 'قمت بابتكار الفكرة ورسمت أجزاءها بمساعدة بسيطة من المعلم.',
                'submission_modality' => 'drawing',
                'actual_support_level' => 'light',
                'status' => 'reviewed',
                'rating' => 9.5,
                'points_earned' => 50,
                'growth_score' => 18.5,
                'ai_initial_evaluation' => [
                    'initial_score' => 92,
                    'growth_score' => 18.5,
                    'independence_transition' => [
                        'current' => 'light',
                        'previous' => 'intensive',
                        'is_progression' => true,
                    ],
                    'feedback_ar' => 'تطور استثنائي في الاستقلالية والتعبير الفني! انتقل الطالب من الاعتماد الكامل إلى تنفيذ العمل بمساعدة خفيفة فقط.',
                    'encouragement_phrase' => 'أنت مبتكر حقيقي ومستكشف شجاع 🌟',
                    'suggested_badge' => 'وسام الاستقلالية الذهبي 🏅',
                ],
                'feedback' => 'عمل رائع جداً يا عمر! ألوان مبهجة وفكرة الحديقة الحسية ملهمة ومبتكرة.',
                'reviewed_by' => $teacher->id,
                'submitted_at' => now()->subDay(),
                'reviewed_at' => now()->subHours(5),
            ]
        );
    }
}
