<?php

namespace App\Http\Controllers\School;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\User;
use App\Services\ProjectMediaService;
use App\Services\ProjectService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class SchoolProjectController extends Controller
{
    public function __construct(
        private ProjectService $projectService,
        private ProjectMediaService $mediaService
    ) {}
    // عرض المشاريع المعلقة للمراجعة
    public function pending(Request $request)
    {
        $school = Auth::user();

        $projects = $this->projectService->getSchoolPendingProjects(
            $school->canAccessAllSchoolData() ? 0 : $school->id,
            $request->get('search'),
            $request->get('category'),
            15
        )->withQueryString();

        return Inertia::render('School/Projects/Pending', [
            'projects' => $projects,
        ]);
    }

    // عرض جميع مشاريع المدرسة
    public function index(Request $request)
    {
        $school = Auth::user();

        $projects = $this->projectService->getSchoolProjects(
            $school->canAccessAllSchoolData() ? 0 : $school->id,
            $request->get('search'),
            $request->get('status'),
            $request->get('category'),
            15
        )->withQueryString();

        return Inertia::render('School/Projects/Index', [
            'projects' => $projects,
            'auth' => [
                'user' => $school,
            ],
        ]);
    }

    // إنشاء مشروع جديد من قبل المدرسة
    public function create()
    {
        return Inertia::render('School/Projects/Create');
    }

    /**
     * توليد أفكار ووصف المشروع بالذكاء الاصطناعي
     */
    public function generate(Request $request, \App\Services\AIEngine\GeminiClient $deepSeekClient)
    {
        $request->validate([
            'idea' => 'required|string|max:500',
        ]);

        $idea = $request->input('idea');

        // التوليد قد يستغرق وقتاً طويلاً بسبب إعادة المحاولة التلقائية في
        // GeminiClient، بينما max_execution_time الافتراضي على السيرفر أقل من ذلك.
        set_time_limit(300);

        try {
            $aiResponse = $deepSeekClient->chatWithJson([
                \App\Services\AIEngine\GeminiClient::systemMessage(
                    'أنت مستشار تخطيط مشاريع تعليمية وابتكارية. '
                    . 'بناءً على الفكرة أو الوصف القصير الذي تقدمه المدرسة، قم بإنشاء تفاصيل مشروع كاملة وجاهزة للنشر باللغتين العربية والإنجليزية. '
                    . 'اقترح عبارة بحث دقيقة من 3 إلى 5 كلمات وصفية باللغة الإنجليزية تصف بالتحديد المشهد البصري لهذا المشروع تحديداً (وليست كلمة عامة مثل innovation أو education)، لاستخدامها في البحث عن صورة غلاف مطابقة من Unsplash. '
                    . 'اختر القيم الإلزامية التالية من الخيارات المتاحة حصراً باللغة الإنجليزية: '
                    . 'category: (science, technology, engineering, mathematics, arts, other). '
                    . 'grade: (grade_1, grade_2, grade_3, grade_4, grade_5, grade_6, grade_7, grade_8, grade_9, grade_10, grade_11, grade_12). '
                    . 'subject: (math, arabic, english, social_studies, arts_subject, sports, engineering_subject, science_subject, technology_subject, physics_chem_bio). '
                    . 'instructional_approach: (play_based, problem_based, pbl, transformative, accelerated, improvement). '
                    . 'أجب بصيغة JSON فقط مع الحقول التالية: '
                    . 'title (عنوان احترافي وجذاب للمشروع بالإنجليزية), title_ar (نفس العنوان بالعربية), '
                    . 'description (وصف مفصل وشامل للمشروع بالإنجليزية يشمل الأهداف والخطوات، لا يقل عن 150 كلمة), '
                    . 'description_ar (نفس الوصف بالعربية بنفس مستوى التفصيل), '
                    . 'category (قيمة واحدة من الخيارات المتاحة), '
                    . 'grade (قيمة واحدة من الخيارات المتاحة), '
                    . 'subject (قيمة واحدة من الخيارات المتاحة), '
                    . 'instructional_approach (قيمة واحدة من الخيارات المتاحة), '
                    . 'image_keyword (عبارة بحث دقيقة من 3 إلى 5 كلمات وصفية بالإنجليزية خاصة بمحتوى هذا المشروع تحديداً، وليست كلمة عامة).'
                ),
                \App\Services\AIEngine\GeminiClient::userMessage("فكرة المشروع: " . $idea),
            ]);

            if (!$aiResponse) {
                return response()->json(['error' => 'فشل في توليد محتوى المشروع من الذكاء الاصطناعي.'], 500);
            }

            // Fallbacks for structure
            $title = $aiResponse['title'] ?? $idea;
            $title_ar = $aiResponse['title_ar'] ?? $title;
            $description = $aiResponse['description'] ?? $idea;
            $description_ar = $aiResponse['description_ar'] ?? $description;
            $category = $aiResponse['category'] ?? 'other';
            $grade = $aiResponse['grade'] ?? 'grade_1';
            $subject = $aiResponse['subject'] ?? 'science_subject';
            $instructionalApproach = $aiResponse['instructional_approach'] ?? 'pbl';
            $keyword = $aiResponse['image_keyword'] ?? 'innovation education';

            // Validate arrays
            $allowedCategories = ['science', 'technology', 'engineering', 'mathematics', 'arts', 'other'];
            if (!in_array(strtolower($category), $allowedCategories)) {
                $category = 'other';
            }

            $allowedGrades = ['grade_1', 'grade_2', 'grade_3', 'grade_4', 'grade_5', 'grade_6', 'grade_7', 'grade_8', 'grade_9', 'grade_10', 'grade_11', 'grade_12'];
            if (!in_array(strtolower($grade), $allowedGrades)) {
                $grade = 'grade_1';
            }

            $allowedSubjects = ['math', 'arabic', 'english', 'social_studies', 'arts_subject', 'sports', 'engineering_subject', 'science_subject', 'technology_subject', 'physics_chem_bio'];
            if (!in_array(strtolower($subject), $allowedSubjects)) {
                $subject = 'science_subject';
            }

            $allowedApproaches = ['play_based', 'problem_based', 'pbl', 'transformative', 'accelerated', 'improvement'];
            if (!in_array(strtolower($instructionalApproach), $allowedApproaches)) {
                $instructionalApproach = 'pbl';
            }

            // Fetch image from Unsplash
            $imageUrl = null;
            $unsplashAccessKey = config('services.unsplash.access_key');
            if ($unsplashAccessKey) {
                $unsplashResponse = \Illuminate\Support\Facades\Http::get('https://api.unsplash.com/search/photos', [
                    'query' => $keyword,
                    'client_id' => $unsplashAccessKey,
                    'per_page' => 1,
                    'orientation' => 'landscape'
                ]);

                if ($unsplashResponse->successful()) {
                    $results = $unsplashResponse->json('results');
                    if (!empty($results)) {
                        $imageUrl = $results[0]['urls']['regular'] ?? null;
                    }
                }
            }

            return response()->json([
                'title' => $title,
                'title_ar' => $title_ar,
                'description' => $description,
                'description_ar' => $description_ar,
                'category' => strtolower($category),
                'grade' => strtolower($grade),
                'subject' => strtolower($subject),
                'instructional_approach' => strtolower($instructionalApproach),
                'image_url' => $imageUrl
            ]);

        } catch (\Exception $e) {
            \Log::error('Error generating AI project: ' . $e->getMessage());
            return response()->json(['error' => 'حدث خطأ غير متوقع أثناء توليد تفاصيل المشروع.'], 500);
        }
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'title_ar' => 'required|string|max:255',
            'description' => 'required|string',
            'description_ar' => 'required|string',
            'category' => 'required|in:science,technology,engineering,mathematics,arts,other',
            'files' => 'nullable|array',
            'files.*' => 'file|max:10240',
            'images' => 'nullable|array',
            'images.*' => 'image|max:5120',
            'thumbnail' => 'required|image|max:5120',
            'project_document' => 'nullable|file|max:10240|mimes:pdf,doc,docx',
            'report' => 'nullable|string',
        ] + ProjectMediaService::rules(), ProjectMediaService::messages());

        $school = Auth::user();

        $project = Project::create([
            'user_id' => $school->id,
            'school_id' => $school->id,
            'title' => $validated['title'],
            'title_ar' => $validated['title_ar'],
            'description' => $validated['description'],
            'description_ar' => $validated['description_ar'],
            'category' => $validated['category'],
            'status' => 'approved',
            'approved_by' => $school->id,
            'approved_at' => now(),
            'report' => $validated['report'] ?? null,
        ]);

        // تهيئة المصفوفات
        $files = [];
        $images = [];

        // رفع الملفات
        if ($request->hasFile('files')) {
            $firstDocumentPath = null;
            foreach ($request->file('files') as $file) {
                $path = $file->store('projects/files', 'public');
                if (!$firstDocumentPath) {
                    $firstDocumentPath = $path;
                }
                $files[] = $path;
            }
            if ($firstDocumentPath && !$project->project_document) {
                $project->project_document = $firstDocumentPath;
            }
        }

        // رفع الصور الإضافية
        if ($request->hasFile('images')) {
            $firstImagePath = null;
            foreach ($request->file('images') as $image) {
                $path = $image->store('projects/images', 'public');
                if (!$firstImagePath) {
                    $firstImagePath = $path;
                }
                $images[] = $path;
            }
            if (!$project->thumbnail && $firstImagePath) {
                $project->thumbnail = $firstImagePath;
            }
        }

        // رفع thumbnail
        if ($request->hasFile('thumbnail')) {
            if ($project->thumbnail) {
                Storage::disk('public')->delete($project->thumbnail);
            }
            $project->thumbnail = $request->file('thumbnail')->store('projects/thumbnails', 'public');
            // إضافة thumbnail إلى قائمة الصور
            $images[] = $project->thumbnail;
        }

        // رفع project_document
        if ($request->hasFile('project_document')) {
            if ($project->project_document) {
                Storage::disk('public')->delete($project->project_document);
            }
            $project->project_document = $request->file('project_document')->store('projects/documents', 'public');
        }

        // تعيين الملفات والصور (حتى لو كانت فارغة)
        $project->files = $files;
        $project->images = $images;

        // صور وفيديوهات المشروع (متاحة في الإنشاء اليدوي وبالذكاء الاصطناعي)
        $this->mediaService->apply($project, ProjectMediaService::uploadsFrom($request, 'media'), [], $validated['media_links'] ?? []);

        $project->save();

        // مسح كاش المشاريع للمدرسة
        $this->projectService->clearProjectCache(schoolId: $school->id);

        // إرسال إشعار لجميع الطلاب في المدرسة
        \App\Jobs\SendNewProjectNotification::dispatch($project);

        return redirect()->route('school.projects.index')
            ->with('success', [
                'key' => 'toastMessages.schoolProjectCreatedSuccess',
            ]);
    }

    // قبول مشروع
    public function approve(Project $project)
    {
        $school = Auth::user();

        // إعادة تحميل المشروع للتأكد من الحصول على أحدث البيانات
        $project->refresh();
        $project->load(['user', 'teacher', 'school']);

        // الحصول على قائمة طلاب المدرسة (مطابق لمنطق getSchoolPendingProjects)
        $students = User::where('school_id', $school->id)->where('role', 'student')->pluck('id')->toArray();

        // التحقق من الصلاحية: إما مشروع طالب أو مشروع معلم مرسل لهذه المدرسة
        // يجب أن يكون منطق التحقق مطابقاً تماماً لمنطق getSchoolPendingProjects
        $isStudentProject = in_array($project->user_id, $students);

        // للمشاريع من المعلمين: التحقق من أن teacher_id موجود و school_id مطابق
        // هذا مطابق تماماً لشرط getSchoolPendingProjects: whereNotNull('teacher_id') && where('school_id', $schoolId)
        $isTeacherProject = $project->teacher_id !== null && (int) $project->school_id === (int) $school->id;

        // Logging للتشخيص
        Log::info('Project approval attempt', [
            'project_id' => $project->id,
            'project_status' => $project->status,
            'project_school_id' => $project->school_id,
            'current_school_id' => $school->id,
            'project_teacher_id' => $project->teacher_id,
            'project_user_id' => $project->user_id,
            'isStudentProject' => $isStudentProject,
            'isTeacherProject' => $isTeacherProject,
            'students' => $students,
        ]);

        if (!$school->canAccessAllSchoolData() && ((!$isStudentProject && !$isTeacherProject) || $project->status !== 'pending')) {
            Log::warning('Project approval denied', [
                'project_id' => $project->id,
                'reason' => !$isStudentProject && !$isTeacherProject ? 'not_authorized' : 'not_pending',
                'status' => $project->status,
            ]);
            abort(403, __('messages.msg_140'));
        }

        // تحديث المشروع
        $updated = $project->update([
            'status' => 'approved',
            'approved_by' => $school->id,
            'approved_at' => now(),
            'school_id' => $school->id, // التأكد من تعيين school_id
        ]);

        if (!$updated) {
            Log::error('Failed to update project status', [
                'project_id' => $project->id,
                'school_id' => $school->id,
            ]);
            return redirect()->back()->with('error', __('messages.msg_139'));
        }

        // تحديث المشروع للتأكد من الحفظ
        $project->refresh();
        $project->load(['school', 'teacher', 'user']);

        // التحقق من أن المشروع تم قبوله بشكل صحيح
        if ($project->status !== 'approved') {
            Log::error('Project status not updated correctly', [
                'project_id' => $project->id,
                'status' => $project->status,
                'expected' => 'approved',
            ]);
            return redirect()->back()->with('error', __('messages.msg_139'));
        }

        Log::info('Project approved successfully', [
            'project_id' => $project->id,
            'status' => $project->status,
            'school_id' => $project->school_id,
            'approved_by' => $project->approved_by,
        ]);

        // مسح كاش المشاريع للمدرسة
        $this->projectService->clearProjectCache(schoolId: $school->id);

        // إرسال حدث قبول المشروع
        \App\Events\ProjectApproved::dispatch($project);

        // إرسال إشعار لجميع الطلاب والمعلمين في المدرسة عند قبول المشروع
        \App\Jobs\SendNewProjectNotification::dispatch($project);

        // منح نقاط للطالب أو المعلم
        $pointsService = app(\App\Services\PointsService::class);
        $user = $project->user;
        
        if ($user && $user->role === 'student') {
            $pointsToAdd = 10; // نقاط عند قبول المشروع
            // Use PointsService for proper integration
            $pointsService->awardPoints(
                $user->id,
                $pointsToAdd,
                'project_approval',
                $project->id,
                "Project approved: {$project->title}",
                "تم قبول المشروع: {$project->title}"
            );

            // Note: PointsService handles Point::create and user->increment automatically

            $project->update(['points_earned' => $pointsToAdd]);
        } elseif ($project->teacher_id) {
            // منح نقاط للمعلم أيضاً
            $teacher = User::find($project->teacher_id);
            if ($teacher) {
                $pointsToAdd = 15; // نقاط أكثر للمعلم
                
                // Use PointsService for proper integration
                $pointsService->awardPoints(
                    $teacher->id,
                    $pointsToAdd,
                    'teacher_project_approval',
                    $project->id,
                    "Teacher project approved: {$project->title}",
                    "موافقة على مشروع المعلم: {$project->title}"
                );
            }
        }

        return redirect()->back()->with('success', [
            'key' => 'toastMessages.schoolProjectApprovedSuccess',
        ]);
    }

    // رفض مشروع
    public function reject(Request $request, Project $project)
    {
        $school = Auth::user();
        $students = User::where('school_id', $school->id)->where('role', 'student')->pluck('id');

        // التحقق من الصلاحية: إما مشروع طالب أو مشروع معلم مرسل لهذه المدرسة
        $isStudentProject = in_array($project->user_id, $students->toArray());
        $isTeacherProject = $project->teacher_id !== null && (int) $project->school_id === (int) $school->id;

        if (!$school->canAccessAllSchoolData() && ((!$isStudentProject && !$isTeacherProject) || $project->status !== 'pending')) {
            abort(403, __('messages.msg_141'));
        }

        $project->update([
            'status' => 'rejected',
            'approved_by' => $school->id,
            'approved_at' => now(),
        ]);

        // مسح كاش المشاريع للمدرسة
        $this->projectService->clearProjectCache(schoolId: $school->id);

        // إرسال حدث رفض المشروع
        \App\Events\ProjectRejected::dispatch($project);

        return redirect()->back()->with('success', [
            'key' => 'toastMessages.schoolProjectRejectedSuccess',
        ]);
    }

    // عرض تفاصيل المشروع
    public function show(Project $project)
    {
        $school = Auth::user();
        $students = User::where('school_id', $school->id)->where('role', 'student')->pluck('id');

        // التحقق من الصلاحية
        if (!$school->canAccessAllSchoolData() && !in_array($project->user_id, $students->toArray()) && (int) $project->school_id !== (int) $school->id) {
            abort(403, __('messages.msg_115'));
        }

        $project->load('user', 'challenges', 'school', 'approver');

        return Inertia::render('School/Projects/Show', [
            'project' => $project,
        ]);
    }

    // تعديل مشروع
    public function edit(Project $project)
    {
        $school = Auth::user();
        $students = User::where('school_id', $school->id)->where('role', 'student')->pluck('id')->toArray();

        // التحقق من الصلاحية: إما مشروع المدرسة مباشرة أو مشروع طالب في المدرسة أو مشروع معلم في المدرسة
        $isSchoolProject = (int) $project->school_id === (int) $school->id && (int) $project->user_id === (int) $school->id;
        $isStudentProject = in_array($project->user_id, $students) && (int) $project->school_id === (int) $school->id;
        $isTeacherProject = $project->teacher_id !== null && (int) $project->school_id === (int) $school->id;
        if (!$school->canAccessAllSchoolData() && !$isSchoolProject && !$isStudentProject && !$isTeacherProject) {
            abort(403, __('messages.msg_142'));
        }

        return Inertia::render('School/Projects/Edit', [
            'project' => $project,
        ]);
    }

    // تحديث مشروع
    public function update(Request $request, Project $project)
    {
        $school = Auth::user();
        $students = User::where('school_id', $school->id)->where('role', 'student')->pluck('id')->toArray();

        // التحقق من الصلاحية: إما مشروع المدرسة مباشرة أو مشروع طالب في المدرسة أو مشروع معلم في المدرسة
        $isSchoolProject = (int) $project->school_id === (int) $school->id && (int) $project->user_id === (int) $school->id;
        $isStudentProject = in_array($project->user_id, $students) && (int) $project->school_id === (int) $school->id;
        $isTeacherProject = $project->teacher_id !== null && (int) $project->school_id === (int) $school->id;
        if (!$school->canAccessAllSchoolData() && !$isSchoolProject && !$isStudentProject && !$isTeacherProject) {
            abort(403, __('messages.msg_142'));
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'title_ar' => 'required|string|max:255',
            'description' => 'required|string',
            'description_ar' => 'required|string',
            'category' => 'required|in:science,technology,engineering,mathematics,arts,other',
            'files' => 'nullable|array',
            'files.*' => 'file|max:10240',
            'images' => 'nullable|array',
            'images.*' => 'image|max:5120',
            'thumbnail' => 'nullable|image|max:5120',
            'project_document' => 'nullable|file|max:10240|mimes:pdf,doc,docx',
            'remove_thumbnail' => 'nullable|boolean',
            'remove_project_document' => 'nullable|boolean',
            'report' => 'nullable|string',
            'existing_files' => 'nullable|array',
            'existing_files.*' => 'string',
            'existing_images' => 'nullable|array',
            'existing_images.*' => 'string',
        ] + ProjectMediaService::rules(), ProjectMediaService::messages());

        $project->update([
            'title' => $validated['title'],
            'title_ar' => $validated['title_ar'],
            'description' => $validated['description'],
            'description_ar' => $validated['description_ar'],
            'category' => $validated['category'],
            'report' => $validated['report'] ?? null,
        ]);

        // العناصر المطلوب حذفها: صراحةً عبر remove_media[]، أو (للتوافق مع
        // الواجهات القديمة) أي ملف/صورة لم يعد ضمن existing_files/existing_images
        // عندما يُرسل الحقل.
        $toRemove = $validated['remove_media'] ?? [];
        if ($request->has('existing_files')) {
            $keep = $this->mediaService->normalizeList($validated['existing_files'] ?? []);
            $toRemove = array_merge($toRemove, array_diff($this->mediaService->rawList($project, 'files'), $keep));
        }
        if ($request->has('existing_images')) {
            $keep = $this->mediaService->normalizeList($validated['existing_images'] ?? []);
            $toRemove = array_merge($toRemove, array_diff($this->mediaService->rawList($project, 'images'), $keep));
        }

        $this->mediaService->apply(
            $project,
            ProjectMediaService::uploadsFrom($request, 'files', 'images', 'media'),
            $toRemove,
            $validated['media_links'] ?? []
        );

        $rawThumbnail = $project->getAttributes()['thumbnail'] ?? null;
        if ($request->boolean('remove_thumbnail') && !$request->hasFile('thumbnail') && $rawThumbnail) {
            // إزالة الغلاف من المعرض أيضاً، ثم تركه فارغاً كما طلب المستخدم
            $this->mediaService->apply($project, [], [$rawThumbnail]);
            if (str_starts_with($rawThumbnail, 'projects/thumbnails/')) {
                Storage::disk('public')->delete($rawThumbnail);
            }
            $project->thumbnail = null;
        }

        if ($request->hasFile('thumbnail')) {
            $this->mediaService->replaceThumbnail($project, $request->file('thumbnail'));
        }

        $rawDocument = $project->getAttributes()['project_document'] ?? null;
        if ($request->boolean('remove_project_document') && !$request->hasFile('project_document') && $rawDocument) {
            if (str_starts_with($rawDocument, 'projects/documents/')) {
                Storage::disk('public')->delete($rawDocument);
            }
            $project->project_document = null;
        }

        if ($request->hasFile('project_document')) {
            if ($rawDocument && str_starts_with($rawDocument, 'projects/documents/')) {
                Storage::disk('public')->delete($rawDocument);
            }
            $project->project_document = $request->file('project_document')->store('projects/documents', 'public');
        } elseif (!$request->boolean('remove_project_document')) {
            $this->mediaService->fillDocumentFallback($project);
        }

        $project->save();

        // مسح كاش المشاريع للمدرسة
        $this->projectService->clearProjectCache(schoolId: $school->id);

        return redirect()->route('school.projects.index')
            ->with('success', [
                'key' => 'toastMessages.schoolProjectUpdatedSuccess',
            ]);
    }

    // حذف مشروع
    public function destroy(Project $project)
    {
        $school = Auth::user();
        $students = User::where('school_id', $school->id)->where('role', 'student')->pluck('id')->toArray();

        // التحقق من الصلاحية: إما مشروع المدرسة مباشرة أو مشروع طالب في المدرسة أو مشروع معلم في المدرسة
        $isSchoolProject = (int) $project->school_id === (int) $school->id && (int) $project->user_id === (int) $school->id;
        $isStudentProject = in_array($project->user_id, $students) && (int) $project->school_id === (int) $school->id;
        $isTeacherProject = $project->teacher_id !== null && (int) $project->school_id === (int) $school->id;

        if (!$school->canAccessAllSchoolData() && !$isSchoolProject && !$isStudentProject && !$isTeacherProject) {
            abort(403, __('messages.msg_143'));
        }

        // حذف الملفات
        if ($project->files) {
            foreach ($project->files as $file) {
                Storage::disk('public')->delete($file);
            }
        }

        if ($project->images) {
            foreach ($project->images as $image) {
                Storage::disk('public')->delete($image);
            }
        }
        if ($project->thumbnail) {
            Storage::disk('public')->delete($project->thumbnail);
        }
        if ($project->project_document) {
            Storage::disk('public')->delete($project->project_document);
        }

        $project->delete();

        // مسح كاش المشاريع للمدرسة
        $this->projectService->clearProjectCache(schoolId: $school->id);

        return redirect()->route('school.projects.index')
            ->with('success', [
                'key' => 'toastMessages.schoolProjectDeletedSuccess',
            ]);
    }
}
