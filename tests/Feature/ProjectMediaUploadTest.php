<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * رفع وتعديل صور وفيديوهات المشاريع لكل الأدوار (معلم / مدرسة / أدمن).
 */
class ProjectMediaUploadTest extends TestCase
{
    use RefreshDatabase;

    private function rawList(Project $project, string $attribute): array
    {
        $raw = $project->fresh()->getRawOriginal($attribute);

        return is_string($raw) ? (json_decode($raw, true) ?? []) : ($raw ?? []);
    }

    private function fakeVideo(string $name = 'clip.mp4'): UploadedFile
    {
        return UploadedFile::fake()->create($name, 800, 'video/mp4');
    }

    private function makeTeacher(): array
    {
        $school = User::factory()->create(['role' => 'school', 'membership_type' => 'basic']);
        $teacherUser = User::factory()->create([
            'role' => 'teacher',
            'school_id' => $school->id,
            'membership_type' => 'basic',
        ]);
        $teacher = Teacher::factory()->create(['user_id' => $teacherUser->id]);

        return [$school, $teacherUser, $teacher];
    }

    public function test_teacher_can_create_project_with_images_and_videos(): void
    {
        Storage::fake('public');
        [$school, $teacherUser] = $this->makeTeacher();

        $this->actingAs($teacherUser)
            ->post('/teacher/projects', [
                'title' => 'Media Project',
                'title_ar' => 'مشروع وسائط',
                'description' => 'Description',
                'description_ar' => 'وصف',
                'category' => 'science',
                'school_id' => $school->id,
                'thumbnail' => UploadedFile::fake()->image('cover.jpg'),
                'media' => [
                    UploadedFile::fake()->image('photo.png'),
                    $this->fakeVideo(),
                ],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('teacher.projects.index'));

        $project = Project::firstOrFail();
        $images = $this->rawList($project, 'images');
        $files = $this->rawList($project, 'files');

        $this->assertCount(2, $images); // الغلاف + الصورة
        $this->assertCount(1, $files);
        $this->assertStringStartsWith('projects/videos/', $files[0]);
        foreach (array_merge($images, $files) as $path) {
            $this->assertStringNotContainsString('http', $path);
            Storage::disk('public')->assertExists($path);
        }
    }

    public function test_teacher_can_edit_project_media(): void
    {
        Storage::fake('public');
        [$school, $teacherUser, $teacher] = $this->makeTeacher();

        Storage::disk('public')->put('projects/images/old.jpg', 'x');
        Storage::disk('public')->put('projects/videos/old.mp4', 'x');

        $project = Project::create([
            'user_id' => $teacherUser->id,
            'teacher_id' => $teacher->id,
            'school_id' => $school->id,
            'title' => 'T',
            'title_ar' => 'ت',
            'description' => 'D',
            'description_ar' => 'و',
            'category' => 'science',
            'status' => 'pending',
            'images' => ['projects/images/old.jpg'],
            'files' => ['projects/videos/old.mp4'],
            'thumbnail' => 'projects/images/old.jpg',
        ]);

        // الواجهة ترسل روابط /media/ كما تصلها من الـ accessor
        $this->actingAs($teacherUser)
            ->post("/teacher/projects/{$project->id}", [
                '_method' => 'PUT',
                'title' => 'T2',
                'title_ar' => 'ت2',
                'description' => 'D2',
                'description_ar' => 'و2',
                'category' => 'science',
                'school_id' => $school->id,
                'remove_media' => [url('/media/projects/videos/old.mp4')],
                'media' => [$this->fakeVideo('new.mp4'), UploadedFile::fake()->image('new.png')],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('teacher.projects.index'));

        $images = $this->rawList($project, 'images');
        $files = $this->rawList($project, 'files');

        $this->assertContains('projects/images/old.jpg', $images);
        $this->assertCount(2, $images);
        $this->assertCount(1, $files);
        $this->assertStringStartsWith('projects/videos/', $files[0]);
        $this->assertNotSame('projects/videos/old.mp4', $files[0]);
        Storage::disk('public')->assertMissing('projects/videos/old.mp4');
        $this->assertSame('ت2', $project->fresh()->title_ar);
    }

    public function test_school_can_create_and_edit_project_media(): void
    {
        Storage::fake('public');
        $school = User::factory()->create(['role' => 'school', 'membership_type' => 'basic']);

        $this->actingAs($school)
            ->post('/school/projects', [
                'title' => 'School Project',
                'title_ar' => 'مشروع مدرسة',
                'description' => 'D',
                'description_ar' => 'و',
                'category' => 'arts',
                'thumbnail' => UploadedFile::fake()->image('cover.jpg'),
                'media' => [$this->fakeVideo()],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('school.projects.index'));

        $project = Project::firstOrFail();
        $files = $this->rawList($project, 'files');
        $this->assertCount(1, $files);
        $this->assertStringStartsWith('projects/videos/', $files[0]);

        $this->actingAs($school)
            ->post("/school/projects/{$project->id}", [
                '_method' => 'PUT',
                'title' => 'School Project 2',
                'title_ar' => 'مشروع مدرسة 2',
                'description' => 'D',
                'description_ar' => 'و',
                'category' => 'arts',
                'remove_media' => [$project->fresh()->files[0]],
                'media' => [UploadedFile::fake()->image('extra.png')],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('school.projects.index'));

        $this->assertSame([], $this->rawList($project, 'files'));
        $images = $this->rawList($project, 'images');
        $this->assertCount(2, $images); // الغلاف + الصورة الجديدة
        foreach ($images as $path) {
            $this->assertStringNotContainsString('http', $path);
        }
    }

    public function test_admin_can_upload_media_and_edit_without_wiping_existing(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->post('/admin/projects', [
                'title' => 'AI Project',
                'title_ar' => 'مشروع ذكاء اصطناعي',
                'description' => 'D',
                'description_ar' => 'و',
                'category' => 'technology',
                'status' => 'approved',
                'for_all_schools' => '1',
                'is_ai_generated' => '1',
                'images' => ['https://images.unsplash.com/photo-123'],
                'media' => [UploadedFile::fake()->image('a.png'), $this->fakeVideo()],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.projects.index'));

        $project = Project::firstOrFail();
        $images = $this->rawList($project, 'images');
        $files = $this->rawList($project, 'files');

        $this->assertSame('https://images.unsplash.com/photo-123', $images[0]);
        $this->assertCount(2, $images);
        $this->assertCount(1, $files);
        $this->assertStringStartsWith('projects/videos/', $files[0]);

        // تعديل بدون أي وسائط: يجب ألا تُمسح الصور والفيديوهات الحالية
        $update = [
            '_method' => 'put',
            'title' => 'AI Project 2',
            'title_ar' => 'مشروع 2',
            'description' => 'D',
            'description_ar' => 'و',
            'category' => 'technology',
            'status' => 'approved',
            'for_all_schools' => '1',
        ];

        $this->actingAs($admin)
            ->post("/admin/projects/{$project->id}", $update)
            ->assertSessionHasNoErrors();

        $this->assertSame($images, $this->rawList($project, 'images'));
        $this->assertSame($files, $this->rawList($project, 'files'));

        // حذف الفيديو وإضافة فيديو جديد
        $this->actingAs($admin)
            ->post("/admin/projects/{$project->id}", $update + [
                'remove_media' => [$project->fresh()->files[0]],
                'media' => [$this->fakeVideo('second.mp4')],
            ])
            ->assertSessionHasNoErrors();

        $newFiles = $this->rawList($project, 'files');
        $this->assertCount(1, $newFiles);
        $this->assertNotSame($files[0], $newFiles[0]);
        Storage::disk('public')->assertMissing($files[0]);
    }

    public function test_unsupported_media_type_is_rejected(): void
    {
        Storage::fake('public');
        [$school, $teacherUser] = $this->makeTeacher();

        $this->actingAs($teacherUser)
            ->post('/teacher/projects', [
                'title' => 'Bad',
                'title_ar' => 'سيء',
                'description' => 'D',
                'description_ar' => 'و',
                'category' => 'science',
                'school_id' => $school->id,
                'thumbnail' => UploadedFile::fake()->image('cover.jpg'),
                'media' => [UploadedFile::fake()->create('virus.exe', 10, 'application/x-msdownload')],
            ])
            ->assertSessionHasErrors('media.0');

        $this->assertSame(0, Project::count());
    }

    public function test_admin_can_add_and_remove_video_links(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);
        $base = [
            'title' => 'Link Project',
            'title_ar' => 'مشروع رابط',
            'description' => 'D',
            'description_ar' => 'و',
            'category' => 'technology',
            'status' => 'approved',
            'for_all_schools' => '1',
        ];

        $this->actingAs($admin)
            ->post('/admin/projects', $base + [
                'media_links' => ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
            ])
            ->assertSessionHasNoErrors();

        $project = Project::firstOrFail();
        $this->assertSame(['https://www.youtube.com/watch?v=dQw4w9WgXcQ'], $this->rawList($project, 'files'));

        $this->actingAs($admin)
            ->post("/admin/projects/{$project->id}", $base + [
                '_method' => 'put',
                'remove_media' => ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
                'media_links' => ['https://vimeo.com/123456789'],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(['https://vimeo.com/123456789'], $this->rawList($project, 'files'));
    }

    public function test_teacher_can_add_video_link_and_invalid_link_is_rejected(): void
    {
        Storage::fake('public');
        [$school, $teacherUser] = $this->makeTeacher();
        $payload = [
            'title' => 'Teacher Link',
            'title_ar' => 'رابط معلم',
            'description' => 'D',
            'description_ar' => 'و',
            'category' => 'science',
            'school_id' => $school->id,
            'thumbnail' => UploadedFile::fake()->image('cover.jpg'),
        ];

        $this->actingAs($teacherUser)
            ->post('/teacher/projects', $payload + ['media_links' => ['javascript:alert(1)']])
            ->assertSessionHasErrors('media_links.0');
        $this->assertSame(0, Project::count());

        $this->actingAs($teacherUser)
            ->post('/teacher/projects', $payload + ['media_links' => ['https://youtu.be/dQw4w9WgXcQ']])
            ->assertSessionHasNoErrors();

        $this->assertContains('https://youtu.be/dQw4w9WgXcQ', $this->rawList(Project::firstOrFail(), 'files'));
    }
}
