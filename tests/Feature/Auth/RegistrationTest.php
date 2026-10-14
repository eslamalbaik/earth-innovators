<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register(): void
    {
        $school = User::factory()->create([
            'role' => 'school',
            'name' => 'Test School',
        ]);

        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role' => 'student',
            'school_id' => $school->id,
            'grade' => 'grade_1',
            'section' => 'A',
            'subjects' => ['math'],
            'consent_ai_processing' => true,
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertSame($school->id, User::where('email', 'test@example.com')->value('school_id'));
    }

    public function test_student_can_register_without_grade_section_or_subjects(): void
    {
        $school = User::factory()->create([
            'role' => 'school',
            'name' => 'Al Amal School',
        ]);

        $response = $this->post('/register', [
            'name' => 'Fast Student',
            'email' => 'fast.student@example.com',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
            'role' => 'student',
            'school_id' => $school->id,
            'consent_ai_processing' => true,
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));

        $user = User::where('email', 'fast.student@example.com')->first();
        $this->assertNotNull($user);
        $this->assertNull($user->grade);
        $this->assertNull($user->section);
    }

    public function test_student_can_update_academic_info_after_registration(): void
    {
        $student = User::factory()->create([
            'role' => 'student',
            'grade' => null,
            'section' => null,
        ]);

        $response = $this->actingAs($student)->post(route('student.profile.update-academic-info'), [
            'grade' => 'grade_10',
            'section' => 'A-1',
        ]);

        $response->assertSessionHas('success');
        $student->refresh();
        $this->assertSame('grade_10', $student->grade);
        $this->assertSame('A-1', $student->section);
    }
}
