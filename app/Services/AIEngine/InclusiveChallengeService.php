<?php

namespace App\Services\AIEngine;

use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use Illuminate\Support\Facades\Log;

/**
 * خدمة الذكاء الاصطناعي للتحديات الدامجة وتسهيل التعلم
 * تتيح تكييف التحديات تلقائياً لطلاب التوحد وصعوبات التعلم،
 * وتوفر تقييماً أولياً مشجعاً ومقاييس للنمو والاستقلالية.
 */
class InclusiveChallengeService
{
    public function __construct(
        private ?GeminiClient $client = null,
    ) {
        $this->client = $client ?? app(GeminiClient::class);
    }

    /**
     * تكييف وإنشاء التحدي/المشروع بالذكاء الاصطناعي ليصبح دامجاً ومناسباً لطلاب التوحد وصعوبات التعلم
     */
    public function adaptChallenge(array $data): array
    {
        $idea = trim($data['idea'] ?? '');
        $title = $data['title_ar'] ?? $data['title'] ?? ($idea ?: 'تحدي ابتكار بيئي مصغر');
        $description = $data['description_ar'] ?? $data['description'] ?? '';
        $instructions = $data['instructions_ar'] ?? $data['instructions'] ?? '';

        $fallbackProjects = [
            [
                'title_ar' => 'روبوت النظافة الصديق للبيئة 🤖',
                'title' => 'Eco-Friendly Cleaning Robot',
                'objective_ar' => 'تحفيز الطفل على ابتكار نموذج لروبوت بسيط يساعد في جمع وفرز النفايات المنزلية باستخدام خامات بسيطة.',
                'objective' => 'Encourage the child to create a simple robot model to help collect and sort household waste.',
                'description_ar' => 'مشروع ممتع ومبتكر مصمم خصيصاً ليناسب الأطفال بمختلف قدراتهم. يقوم الطفل بصنع مجسم روبوت لطيف يساعده في غرفته لفرز الأوراق والبلاستيك، مع التعبير عن فكرته بالرسم أو التسجيل الصوتي أو الصور.',
                'description' => 'A fun and engaging inclusive project where the child builds a friendly robot model using everyday recycled materials.',
                'instructions_ar' => '1. اجمع كرتونة صغيرة أو علب بلاستيكية فارغة. 2. زيّن الروبوت بألوان وعيون جميلة. 3. التقط صورة أو ارسم فكرتك أو سجل مقطعاً صوتياً وأنت تشرحه.',
                'instructions' => '1. Collect clean recycled items. 2. Assemble your friendly robot. 3. Share a photo, drawing, or voice note.',
                'category' => 'engineering',
                'challenge_type' => 'creative',
            ],
            [
                'title_ar' => 'حديقتي الصغيرة المبتكرة 🌱',
                'title' => 'My Mini Innovation Garden',
                'objective_ar' => 'استكشاف الطبيعة وزراعة نبتة بسيطة في كوب معاد تدويره ومتابعة نموها بحواس الطفل المختلفة.',
                'objective' => 'Explore nature by planting a small seed in a recycled container and observing its growth.',
                'description_ar' => 'تحدٍ حسي وتعليمي رائع يتيح للطفل لمس التربة وزراعة بذرة صغيرة وتزيين وعائها، مما يمنحه شعوراً بالإنجاز والهدوء.',
                'description' => 'A calming sensory STEM challenge where the child plants a seed in a decorated recycled container.',
                'instructions_ar' => '1. أحضر كوباً فارغاً وقليلاً من التراب وبذوراً سريعة النمو مثل العدس أو الحلبة. 2. اسقِ النبتة قليلاً وضعها في ضوء الشمس. 3. صوّر نبتتك وشاركنا إياها.',
                'instructions' => '1. Prepare a cup with soil and quick-growing seeds. 2. Water gently. 3. Take a picture of your green creation.',
                'category' => 'science',
                'challenge_type' => 'applied',
            ],
            [
                'title_ar' => 'جسر الألوان الخشبي القوي 🌉',
                'title' => 'Strong Colorful Wooden Bridge',
                'objective_ar' => 'بناء جسر مبتكر من أعواد المثلجات أو المعكرونة يربط بين كتابين وتجربة وزنه بسيارة لعبة.',
                'objective' => 'Build a creative miniature bridge using ice cream sticks or cardboard to hold a toy.',
                'description_ar' => 'تحدٍ هندسي حركي ممتع يعزز التركيز وحل المشكلات لدى الطفل بطريقة مرئية وملموسة خالية من التعقيد.',
                'description' => 'A tactile engineering challenge where children construct a simple bridge and test it with toys.',
                'instructions_ar' => '1. ضع كتابين متباعدين. 2. استخدم الأعواد أو الورق المقوى لبناء الجسر. 3. ضع لعبة صغيرة عليه وتأكد من ثباته.',
                'instructions' => '1. Place two books apart. 2. Span the gap with sticks or card. 3. Test with a toy vehicle and take a photo.',
                'category' => 'engineering',
                'challenge_type' => 'applied',
            ],
        ];

        // اختيار قالب احتياطي غني
        $selectedFallback = $fallbackProjects[array_rand($fallbackProjects)];
        if ($idea) {
            $selectedFallback['title_ar'] = 'مشروع: ' . $idea . ' 🌟';
            $selectedFallback['title'] = 'Project: ' . $idea;
            $selectedFallback['description_ar'] = "مشروع تطبيقي ممتع حول فكرة ({$idea})، تم تكييفه وتسهيل خطواته ليكون مناسباً ومحفزاً للأطفال بمختلف مستوياتهم.";
            $selectedFallback['description'] = "An engaging inclusive project tailored around {$idea}.";
        }

        $fallback = array_merge($selectedFallback, [
            'simplified_steps' => [
                'think' => 'ما المشكلة التي نريد حلها؟ تخيل فكرة بسيطة وسهلة 🧠',
                'make'  => 'استخدم الأدوات المتاحة حولك لتصنع نموذجاً أو ترسم فكرتك 🛠️',
                'test'  => 'جرّب ما صنعته وتأكد من أنه يعمل بشكل رائع 🔬',
                'photo' => 'التقط صورة واضحة أو ارسم أو سجّل صوتك وأنت تشرحه 📸',
                'send'  => 'اضغط زر الإرسال وشارك إبداعك معنا ليراك الجميع 🚀',
            ],
            'recommended_accessibility' => [
                'visual_instructions',
                'short_steps',
                'extra_time',
                'allow_retry',
                'no_writing_required',
                'calm_environment',
                'picture_instructions',
            ],
            'recommended_submission_modalities' => [
                'drawing',
                'image',
                'audio',
                'model_photo',
                'video',
            ],
            'target_audiences' => [
                'autism',
                'learning_difficulties',
                'all',
            ],
            'support_level_required' => 'medium',
            'inclusive_readiness' => 'yes',
        ]);

        if (!$this->client || app()->environment('testing')) {
            return $fallback;
        }

        try {
            $promptContext = $idea ? "فكرة المعلم: {$idea}" : "العنوان: {$title}\nالوصف: {$description}\nالتعليمات: {$instructions}";
            $prompt = <<<PROMPT
أنت خبير تربوي ومستشار STEM في التربية الخاصة وتصميم المشاريع الدامجة للأطفال ذوي التوحد وصعوبات التعلم.
المطلوب: إنشاء وتكييف مشروع/تحدٍ مدرسي كامل ليكون متاحاً وسهلاً وممتعاً لطفل من ذوي التوحد أو صعوبات التعلم.

{$promptContext}

قم بتوليد JSON صالح ومكتمل بالحقول التالية حصراً بدون أي نصوص ماركداون إضافية:
{
  "title_ar": "عنوان حماسي ومبسط بالعربية مع إيموجي لطيف",
  "title": "Inspiring Short Title in English",
  "objective_ar": "هدف تعليمي واضح ومحدد للمشروع بالعربية في جملة أو جملتين",
  "objective": "Clear educational objective in English",
  "description_ar": "وصف مفصل ومبسط ومشجع للمشروع يوضح للطفل والمعلم ما سيصنعه",
  "description": "Engaging, supportive description in English",
  "instructions_ar": "1. الخطوة الأولى... 2. الخطوة الثانية... 3. الخطوة الثالثة...",
  "instructions": "1. Step one... 2. Step two... 3. Step three...",
  "category": "science",
  "challenge_type": "creative",
  "simplified_steps": {
    "think": "ماذا يفكر؟ جملة واحدة واضحة ومبسطة جداً",
    "make": "ماذا يصنع أو يرسم؟ جملة واحدة بالأدوات البسيطة",
    "test": "كيف يجرب ما صنعه؟ جملة واحدة واضحة",
    "photo": "كيف يصور أو يسجل صوته؟ جملة واحدة",
    "send": "اضغط زر التسليم وشارك إبداعك 🚀"
  },
  "recommended_accessibility": ["visual_instructions", "short_steps", "extra_time", "allow_retry", "no_writing_required", "picture_instructions", "calm_environment"],
  "recommended_submission_modalities": ["drawing", "image", "audio", "model_photo", "video"],
  "target_audiences": ["autism", "learning_difficulties", "all"],
  "support_level_required": "medium",
  "inclusive_readiness": "yes"
}
اختر category حصراً من: science, technology, engineering, mathematics, arts, other.
اختر challenge_type حصراً من: creative, applied, cognitive, collaborative.
PROMPT;

            $response = $this->client->chatWithJson([
                GeminiClient::systemMessage('أنت مستشار تربوي خبير في الذكاء الاصطناعي والتعليم الدامج. أجب بصيغة JSON فقط.'),
                GeminiClient::userMessage($prompt),
            ], temperature: 0.3);

            if (is_array($response) && isset($response['title_ar'])) {
                return array_merge($fallback, $response);
            }
        } catch (\Throwable $e) {
            Log::warning('AI Inclusive Challenge Adaptation failed, using fallback: ' . $e->getMessage());
        }

        return $fallback;
    }

    /**
     * تقييم ذكي أولي لتسليمات أصحاب الهمم والتوحد (Quill AI initial evaluation)
     */
    public function evaluateSubmission(ChallengeSubmission $submission): array
    {
        $challenge = $submission->challenge;
        $student = $submission->student;
        $modality = $submission->submission_modality ?? 'multi';
        $actualSupport = $submission->actual_support_level ?? 'medium';

        // حساب تقريبي للنمو مقارنة بآخر تسليم سابق
        $previousSubmission = ChallengeSubmission::where('student_id', $submission->student_id)
            ->where('id', '<', $submission->id)
            ->latest()
            ->first();

        $supportLevelRank = [
            'intensive'   => 1,
            'medium'      => 2,
            'light'       => 3,
            'independent' => 4,
        ];

        $growthBonus = 10.0;
        if ($previousSubmission) {
            $prevRank = $supportLevelRank[$previousSubmission->actual_support_level ?? 'medium'] ?? 2;
            $currentRank = $supportLevelRank[$actualSupport] ?? 2;
            if ($currentRank > $prevRank) {
                $growthBonus += 8.0; // تطور رائع في الاستقلالية
            }
        }

        $evaluation = [
            'initial_score' => 85,
            'growth_score' => round($growthBonus, 1),
            'independence_transition' => [
                'current' => $actualSupport,
                'previous' => $previousSubmission?->actual_support_level ?? 'none',
                'is_progression' => $previousSubmission ? (($supportLevelRank[$actualSupport] ?? 2) >= ($supportLevelRank[$previousSubmission->actual_support_level ?? 'medium'] ?? 2)) : true,
            ],
            'feedback_ar' => "عمل إبداعي متميز! تم استخدام وسيلة تسليم مناسبة ({$modality}) مع إظهار تركيز عالٍ في مراحل التنفيذ.",
            'encouragement_phrase' => 'مبتكرنا الرائع، خطوة ممتازة نحو الاستقلالية والإبداع! 🌟',
            'suggested_badge' => 'مستكشف الاستقلالية 🏅',
        ];

        if ($this->client && !empty($submission->answer) && !app()->environment('testing')) {
            try {
                $aiEval = $this->client->chatWithJson([
                    GeminiClient::systemMessage('أنت مقيّم تربوي محفز لطلاب الهمم وصعوبات التعلم. قيّم المشاركة بإيجابية وشغف وقدم JSON.'),
                    GeminiClient::userMessage("العنوان: {$challenge->title_ar}\nإجابة الطالب: {$submission->answer}\nمستوى الدعم: {$actualSupport}"),
                ], temperature: 0.3);

                if (is_array($aiEval) && isset($aiEval['feedback_ar'])) {
                    $evaluation['feedback_ar'] = $aiEval['feedback_ar'];
                }
            } catch (\Throwable $e) {
                Log::info('AI evaluation fallback used: ' . $e->getMessage());
            }
        }

        return $evaluation;
    }
}
