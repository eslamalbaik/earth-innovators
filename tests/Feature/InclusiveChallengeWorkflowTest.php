<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InclusiveChallengeWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_can_create_inclusive_challenge_with_all_special_needs_fields(): void
    {
        Storage::fake('public');

        $school = User::factory()->create([
            'role' => 'school',
        ]);

        $teacher = User::factory()->create([
            'role' => 'teacher',
            'school_id' => $school->id,
        ]);

        $studentA = User::factory()->create([
            'role' => 'student',
            'school_id' => $school->id,
            'special_needs_profile' => ['category' => 'autism', 'support_level' => 'medium'],
        ]);

        $payload = [
            'title' => 'Design a Sensory Garden Model',
            'title_ar' => 'تصميم مجسم حديقة حسية',
            'objective' => 'Foster creativity for neurodiverse learners',
            'objective_ar' => 'تعزيز الإبداع والمهارات الحركية لطلاب التوحد',
            'description' => 'Create a miniature calm garden using materials around you.',
            'description_ar' => 'صمم حديقة هادئة ومريحة باستخدام أدوات ومواد بسيطة من حولك.',
            'instructions' => 'Follow the 5 simple steps',
            'instructions_ar' => 'اتبع الخطوات الخمس المبسطة',
            'challenge_type' => 'artistic_creative',
            'category' => 'arts',
            'age_group' => '6-9',
            'difficulty' => 'easy',
            'start_date' => now()->format('Y-m-d'),
            'deadline' => now()->addDays(14)->format('Y-m-d'),
            'status' => 'active',
            'points_reward' => 50,
            'target_audiences' => ['autism', 'learning_difficulties', 'kids_6_9'],
            'participation_modes' => ['independent', 'with_teacher'],
            'submission_modalities' => ['drawing', 'model_photo', 'audio'],
            'accessibility_requirements' => ['visual_instructions', 'short_steps', 'calm_environment', 'no_writing_required'],
            'inclusive_readiness' => 'yes',
            'simplified_steps' => [
                'think' => 'تخيل نباتات وألوان هادئة تحبها 🧠',
                'make'  => 'ارسم الحديقة أو اصنعها من الكرتون 🛠️',
                'test'  => 'تأكد من أن الألوان متناسقة ومريحة 🔬',
                'photo' => 'التقط صورة لعملك الفني الرائع 📸',
                'send'  => 'شارك عملك مع المعلم 🚀',
            ],
            'support_level_required' => 'medium',
            'assigned_student_ids' => [$studentA->id],
        ];

        $response = $this
            ->actingAs($teacher)
            ->post(route('teacher.challenges.store'), $payload);

        $response->assertRedirect(route('teacher.challenges.index'));

        $this->assertDatabaseHas('challenges', [
            'title_ar' => 'تصميم مجسم حديقة حسية',
            'inclusive_readiness' => 'yes',
            'support_level_required' => 'medium',
        ]);

        $challenge = Challenge::where('title_ar', 'تصميم مجسم حديقة حسية')->first();
        $this->assertNotNull($challenge);
        $this->assertContains('autism', $challenge->target_audiences);
        $this->assertContains('drawing', $challenge->submission_modalities);
        $this->assertContains('calm_environment', $challenge->accessibility_requirements);
        $this->assertSame('تخيل نباتات وألوان هادئة تحبها 🧠', $challenge->simplified_steps['think']);
        $this->assertEquals([$studentA->id], $challenge->assigned_student_ids);
    }

    public function test_ai_adapt_endpoint_returns_inclusive_recommendations(): void
    {
        $school = User::factory()->create([
            'role' => 'school',
        ]);

        $teacher = User::factory()->create([
            'role' => 'teacher',
            'school_id' => $school->id,
        ]);

        $response = $this
            ->actingAs($teacher)
            ->postJson(route('teacher.challenges.ai-adapt'), [
                'title_ar' => 'تحدي بناء برج مقاوم للرياح',
                'description_ar' => 'استخدم أوراق وكرتون لبناء برج ثابت',
            ]);

        $response->assertOk();
        $response->assertJsonStructure([
            'success',
            'data' => [
                'title_ar',
                'title',
                'description_ar',
                'description',
                'objective_ar',
                'objective',
                'instructions_ar',
                'instructions',
                'category',
                'challenge_type',
                'simplified_steps' => ['think', 'make', 'test', 'photo', 'send'],
                'recommended_accessibility',
                'recommended_submission_modalities',
                'support_level_required',
                'inclusive_readiness',
            ],
        ]);
    }

    public function test_ai_adapt_can_generate_project_from_custom_idea(): void
    {
        $school = User::factory()->create([
            'role' => 'school',
        ]);

        $teacher = User::factory()->create([
            'role' => 'teacher',
            'school_id' => $school->id,
        ]);

        $response = $this
            ->actingAs($teacher)
            ->postJson(route('teacher.challenges.ai-adapt'), [
                'idea' => 'فرز النفايات وإعادة التدوير لطلاب طيف التوحد',
            ]);

        $response->assertOk();
        $data = $response->json('data');
        $this->assertNotEmpty($data['title_ar']);
        $this->assertNotEmpty($data['description_ar']);
        $this->assertNotEmpty($data['objective_ar']);
        $this->assertIsArray($data['simplified_steps']);
        $this->assertArrayHasKey('think', $data['simplified_steps']);
        $this->assertArrayHasKey('make', $data['simplified_steps']);
        $this->assertArrayHasKey('test', $data['simplified_steps']);
        $this->assertArrayHasKey('photo', $data['simplified_steps']);
        $this->assertArrayHasKey('send', $data['simplified_steps']);
    }

    public function test_student_can_submit_multi_modal_solution_with_support_level_and_ai_evaluation(): void
    {
        Storage::fake('public');

        $school = User::factory()->create([
            'role' => 'school',
        ]);

        $student = User::factory()->create([
            'role' => 'student',
            'school_id' => $school->id,
            'special_needs_profile' => [
                'category' => 'autism',
                'support_level' => 'medium',
            ],
        ]);

        $challenge = Challenge::factory()->create([
            'school_id' => $school->id,
            'status' => 'active',
            'start_date' => now()->subDay(),
            'deadline' => now()->addDays(5),
            'target_audiences' => ['autism', 'all'],
            'submission_modalities' => ['drawing', 'model_photo'],
            'simplified_steps' => [
                'think' => 'فكر',
                'make' => 'اصنع',
                'test' => 'جرب',
                'photo' => 'صور',
                'send' => 'أرسل',
            ],
        ]);

        $response = $this
            ->actingAs($student)
            ->post(route('student.challenges.submit', $challenge), [
                'answer' => 'هذه رسمة الحديقة الملونة التي قمت برسمها',
                'comment' => 'قمت بتنفيذ العمل بمساعدة بسيطة من والدتي',
                'submission_modality' => 'drawing',
                'actual_support_level' => 'light',
                'files' => [
                    UploadedFile::fake()->image('my_garden_drawing.png'),
                ],
            ]);

        $submission = ChallengeSubmission::where('challenge_id', $challenge->id)
            ->where('student_id', $student->id)
            ->first();

        $this->assertNotNull($submission);
        $response->assertRedirect(route('student.challenges.submissions.show', [$challenge, $submission]));

        $this->assertSame('drawing', $submission->submission_modality);
        $this->assertSame('light', $submission->actual_support_level);
        $this->assertNotNull($submission->ai_initial_evaluation);
        $this->assertNotNull($submission->growth_score);
        $this->assertGreaterThanOrEqual(10.0, (float) $submission->growth_score);
    }

    public function test_assigned_challenge_restricts_unassigned_students(): void
    {
        $school = User::factory()->create([
            'role' => 'school',
        ]);

        $studentAssigned = User::factory()->create([
            'role' => 'student',
            'school_id' => $school->id,
        ]);

        $studentUnassigned = User::factory()->create([
            'role' => 'student',
            'school_id' => $school->id,
        ]);

        $challenge = Challenge::factory()->create([
            'school_id' => $school->id,
            'status' => 'active',
            'start_date' => now()->subDay(),
            'deadline' => now()->addDays(5),
            'assigned_student_ids' => [$studentAssigned->id],
        ]);

        // Student A (assigned) can view
        $resA = $this->actingAs($studentAssigned)->get(route('student.challenges.show', $challenge));
        $resA->assertOk();

        // Student B (not assigned) gets 403 Forbidden
        $resB = $this->actingAs($studentUnassigned)->get(route('student.challenges.show', $challenge));
        $resB->assertForbidden();
    }
}
