<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CustomRole;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class UserManagementController extends Controller
{
    /**
     * عرض قائمة المستخدمين
     */
    public function index(Request $request)
    {
        $users = User::select('id', 'name', 'email', 'phone', 'role', 'custom_role_id', 'school_id', 'points', 'created_at')
            ->with(['school:id,name', 'customRole:id,name_ar'])
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->search;
                $q->where(function ($query) use ($s) {
                    $query->where('id', 'like', "%{$s}%")
                        ->orWhere('name', 'like', "%{$s}%")
                        ->orWhere('email', 'like', "%{$s}%")
                        ->orWhere('phone', 'like', "%{$s}%");
                });
            })
            ->when($request->filled('role') && $request->role !== 'all', function ($q) use ($request) {
                $q->where('role', $request->role);
            })
            ->when($request->filled('custom_role_id'), function ($q) use ($request) {
                $q->where('custom_role_id', $request->custom_role_id);
            })
            ->orderBy('id', 'desc')
            ->paginate(20)
            ->withQueryString()
            ->through(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role,
                    'role_label' => $user->roleLabel(),
                    'custom_role_id' => $user->custom_role_id,
                    'school_id' => $user->school_id,
                    'school_name' => $user->school->name ?? '—',
                    'points' => $user->points ?? 0,
                    'account_type' => $user->account_type ?? 'regular',
                    'membership_type' => $user->membership_type,
                    'created_at' => $user->created_at->format('Y-m-d H:i'),
                ];
            });
            
        // PERFORMANCE: Cache stats for 5 minutes
        $stats = \Illuminate\Support\Facades\Cache::remember('admin_users_stats', 300, function () {
            return [
                'total' => User::count(),
                'admins' => User::where('role', 'admin')->count(),
                'teachers' => User::where('role', 'teacher')->count(),
                'students' => User::where('role', 'student')->count(),
                'schools' => User::where('role', 'school')->count(),
                'system_supervisors' => User::where('role', 'system_supervisor')->count(),
                'school_support_coordinators' => User::where('role', 'school_support_coordinator')->count(),
                'project_accounts' => User::where('account_type', 'project')->count(),
            ];
        });

        // Get schools for edit modal
        $schools = User::where('role', 'school')
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        $customRoles = CustomRole::active()->get(['id', 'name_ar', 'base_role']);

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'stats' => $stats,
            'schools' => $schools,
            'customRoles' => $customRoles,
            'filters' => $request->only(['search', 'role', 'custom_role_id'])
        ]);
    }

    /**
     * عرض نموذج إنشاء مستخدم جديد
     */
    public function create()
    {
        $schools = User::where('role', 'school')
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/Users/Create', [
            'schools' => $schools,
        ]);
    }

    /**
     * حفظ مستخدم جديد
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'phone' => 'nullable|string|max:20',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'required|in:admin,teacher,student,school,system_supervisor,school_support_coordinator,educational_institution',
            'custom_role_id' => 'nullable|exists:custom_roles,id',
            'school_id' => 'nullable|exists:users,id',
            'points' => 'nullable|integer|min:0',
            'account_type' => 'nullable|in:regular,project',
            'membership_type' => 'nullable|in:basic,subscription',
        ]);

        $user = new User();
        $user->forceFill([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'custom_role_id' => $this->resolveCustomRoleId($validated['custom_role_id'] ?? null, $validated['role']),
            'school_id' => $validated['school_id'] ?? null,
            'points' => $validated['points'] ?? 0,
            'account_type' => $validated['account_type'] ?? 'regular',
            'membership_type' => $validated['membership_type'] ?? null,
            'email_verified_at' => now(),
        ]);
        $user->save();

        return redirect()
            ->route('admin.users.index')
            ->with('success', __('messages.msg_063'));
    }

    /**
     * تتحقق أن الدور المخصص المُختار يطابق الدور الأساسي المُختار، وإلا تتجاهله.
     */
    private function resolveCustomRoleId(?int $customRoleId, string $role): ?int
    {
        if (!$customRoleId) {
            return null;
        }

        $customRole = CustomRole::find($customRoleId);

        return $customRole && $customRole->base_role === $role ? $customRole->id : null;
    }

    /**
     * عرض تفاصيل مستخدم
     */
    public function show(User $user)
    {
        $user->load('school:id,name');

        // Get user contributions
        $contributions = $this->getUserContributions($user);

        return Inertia::render('Admin/Users/Show', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'school' => $user->school ? [
                    'id' => $user->school->id,
                    'name' => $user->school->name,
                ] : null,
                'school_id' => $user->school_id,
                'points' => $user->points ?? 0,
                'image' => $user->image,
                'account_type' => $user->account_type ?? 'regular',
                'membership_type' => $user->membership_type,
                'created_at' => $user->created_at->format('Y-m-d H:i'),
                'email_verified_at' => $user->email_verified_at?->format('Y-m-d H:i'),
            ],
            'contributions' => $contributions,
        ]);
    }

    /**
     * الحصول على مساهمات المستخدم
     */
    private function getUserContributions(User $user): array
    {
        // Projects (for students)
        $projects = \App\Models\Project::where('user_id', $user->id)
            ->selectRaw('
                COUNT(*) as total,
                SUM(CASE WHEN status = "approved" THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN status = "pending" THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = "rejected" THEN 1 ELSE 0 END) as rejected
            ')
            ->first();

        // Publications (for teachers and schools)
        $publications = \App\Models\Publication::where('author_id', $user->id)
            ->selectRaw('
                COUNT(*) as total,
                SUM(CASE WHEN status = "approved" THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN status = "pending" THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = "rejected" THEN 1 ELSE 0 END) as rejected,
                SUM(views) as total_views,
                SUM(likes_count) as total_likes
            ')
            ->first();

        // Badges
        $badges = \App\Models\UserBadge::where('user_id', $user->id)
            ->with('badge:id,name,name_ar,image')
            ->select('id', 'badge_id', 'created_at')
            ->latest()
            ->limit(10)
            ->get()
            ->map(function ($userBadge) {
                return [
                    'id' => $userBadge->id,
                    'badge' => [
                        'id' => $userBadge->badge->id ?? null,
                        'name' => $userBadge->badge->name_ar ?? $userBadge->badge->name ?? 'غير معروف',
                        'image' => $userBadge->badge->image ?? null,
                    ],
                    'earned_at' => $userBadge->created_at->format('Y-m-d'),
                ];
            });

        $totalBadges = \App\Models\UserBadge::where('user_id', $user->id)->count();

        // Teacher projects (if user is a teacher)
        $teacherProjects = [];
        if ($user->role === 'teacher') {
            $teacher = \App\Models\Teacher::where('user_id', $user->id)->first();
            if ($teacher) {
                $teacherProjects = \App\Models\Project::where('teacher_id', $teacher->id)
                    ->selectRaw('
                        COUNT(*) as total,
                        SUM(CASE WHEN status = "approved" THEN 1 ELSE 0 END) as approved
                    ')
                    ->first();
            }
        }

        // Challenges (if user created any)
        $challenges = \App\Models\Challenge::where('created_by', $user->id)
            ->selectRaw('
                COUNT(*) as total,
                SUM(CASE WHEN status = "active" THEN 1 ELSE 0 END) as active,
                SUM(CASE WHEN status = "completed" THEN 1 ELSE 0 END) as completed
            ')
            ->first();

        return [
            'projects' => [
                'total' => (int) ($projects->total ?? 0),
                'approved' => (int) ($projects->approved ?? 0),
                'pending' => (int) ($projects->pending ?? 0),
                'rejected' => (int) ($projects->rejected ?? 0),
            ],
            'publications' => [
                'total' => (int) ($publications->total ?? 0),
                'approved' => (int) ($publications->approved ?? 0),
                'pending' => (int) ($publications->pending ?? 0),
                'rejected' => (int) ($publications->rejected ?? 0),
                'total_views' => (int) ($publications->total_views ?? 0),
                'total_likes' => (int) ($publications->total_likes ?? 0),
            ],
            'badges' => [
                'total' => $totalBadges,
                'list' => $badges,
            ],
            'teacher_projects' => $teacherProjects ? [
                'total' => (int) ($teacherProjects->total ?? 0),
                'approved' => (int) ($teacherProjects->approved ?? 0),
            ] : null,
            'challenges' => [
                'total' => (int) ($challenges->total ?? 0),
                'active' => (int) ($challenges->active ?? 0),
                'completed' => (int) ($challenges->completed ?? 0),
            ],
        ];
    }

    /**
     * عرض نموذج تعديل مستخدم
     */
    public function edit(User $user)
    {
        $schools = User::where('role', 'school')
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        $customRoles = CustomRole::active()->get(['id', 'name_ar', 'base_role']);

        return Inertia::render('Admin/Users/Edit', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'custom_role_id' => $user->custom_role_id,
                'school_id' => $user->school_id,
                'points' => $user->points ?? 0,
                'image' => $user->image,
                'account_type' => $user->account_type ?? 'regular',
                'membership_type' => $user->membership_type,
            ],
            'schools' => $schools,
            'customRoles' => $customRoles,
        ]);
    }

    /**
     * تحديث مستخدم
     * PERFORMANCE OPTIMIZED: Support partial reloads
     */
    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'phone' => 'nullable|string|max:20',
            'password' => 'nullable|string|min:8|confirmed',
            'role' => 'required|in:admin,teacher,student,school,system_supervisor,school_support_coordinator,educational_institution',
            'custom_role_id' => 'nullable|exists:custom_roles,id',
            'school_id' => 'nullable|exists:users,id',
            'points' => 'nullable|integer|min:0',
            'account_type' => 'nullable|in:regular,project',
            'membership_type' => 'nullable|in:basic,subscription',
        ]);

        $updateData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'role' => $validated['role'],
            'custom_role_id' => $this->resolveCustomRoleId($validated['custom_role_id'] ?? null, $validated['role']),
            'school_id' => $validated['school_id'] ?? null,
            'points' => $validated['points'] ?? 0,
            'account_type' => $validated['account_type'] ?? $user->account_type ?? 'regular',
            'membership_type' => $validated['membership_type'] ?? $user->membership_type,
        ];

        if (!empty($validated['password'])) {
            $updateData['password'] = Hash::make($validated['password']);
        }

        if (
            in_array($validated['role'], ['admin', 'system_supervisor', 'school_support_coordinator'], true)
            && $user->email_verified_at === null
        ) {
            $updateData['email_verified_at'] = now();
        }

        $user->update($updateData);
        
        // Clear cached stats since user was updated
        \Illuminate\Support\Facades\Cache::forget('admin_users_stats');

        // If Inertia request (partial reload), return JSON response
        if ($request->wantsJson() || $request->header('X-Inertia')) {
            return back()->with('success', __('messages.msg_064'));
        }

        return redirect()
            ->route('admin.users.index')
            ->with('success', __('messages.msg_064'));
    }

    /**
     * حذف مستخدم
     * PERFORMANCE OPTIMIZED: Support partial reloads
     */
    public function destroy(User $user)
    {
        // منع حذف المستخدم الحالي
        if ($user->id === auth()->id()) {
            return back()->with('error', __('messages.msg_021'));
        }

        $user->delete();

        // If Inertia request (partial reload), return JSON response
        if (request()->wantsJson() || request()->header('X-Inertia')) {
            return back()->with('success', __('messages.msg_065'));
        }

        return redirect()
            ->route('admin.users.index')
            ->with('success', __('messages.msg_065'));
    }

    /**
     * تحديث دور المستخدم (للتوافق مع الكود القديم)
     */
    public function updateRole(Request $request, User $user)
    {
        $request->validate([
            'role' => 'required|in:admin,teacher,student,school,system_supervisor,school_support_coordinator,educational_institution'
        ]);
        
        $user->update(['role' => $request->role]);
        
        return back()->with('success', __('messages.msg_066'));
    }

    /**
     * حذف متعدد للمستخدمين
     */
    public function bulkDelete(Request $request)
    {
        $validated = $request->validate([
            'user_ids' => 'required|array',
            'user_ids.*' => 'required|integer|exists:users,id',
        ]);

        $currentUserId = auth()->id();
        $userIds = array_filter($validated['user_ids'], function ($id) use ($currentUserId) {
            return $id != $currentUserId; // منع حذف المستخدم الحالي
        });

        if (empty($userIds)) {
            return back()->with('error', __('messages.msg_021'));
        }

        $deletedCount = User::whereIn('id', $userIds)->delete();

        return redirect()
            ->route('admin.users.index')
            ->with('success', __('messages.msg_067'));
    }

    /**
     * تصدير بيانات المستخدمين إلى Excel
     */
    public function export(Request $request)
    {
        $users = User::select('id', 'name', 'email', 'phone', 'role', 'custom_role_id', 'school_id', 'points', 'account_type', 'membership_type', 'created_at')
            ->with(['school:id,name', 'customRole:id,name_ar'])
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->search;
                $q->where(function ($query) use ($s) {
                    $query->where('id', 'like', "%{$s}%")
                        ->orWhere('name', 'like', "%{$s}%")
                        ->orWhere('email', 'like', "%{$s}%")
                        ->orWhere('phone', 'like', "%{$s}%");
                });
            })
            ->when($request->filled('role') && $request->role !== 'all', function ($q) use ($request) {
                $q->where('role', $request->role);
            })
            ->orderBy('id', 'desc')
            ->get()
            ->map(function ($user) {
                return [
                    'ID' => $user->id,
                    'الاسم' => $user->name,
                    'البريد الإلكتروني' => $user->email,
                    'الهاتف' => $user->phone ?? '—',
                    'الدور' => $user->roleLabel(),
                    'المدرسة' => $user->school->name ?? '—',
                    'النقاط' => $user->points ?? 0,
                    'تاريخ التسجيل' => $user->created_at->format('Y-m-d H:i'),
                ];
            });

        // Create CSV content
        $filename = 'users_export_' . date('Y-m-d_His') . '.csv';
        
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ];

        // Add BOM for UTF-8 to ensure Excel displays Arabic correctly
        $output = "\xEF\xBB\xBF";
        
        // Add headers
        if ($users->isNotEmpty()) {
            $output .= implode(',', array_keys($users->first())) . "\n";
        }

        // Add data rows
        foreach ($users as $user) {
            $row = array_map(function ($value) {
                // Escape commas and quotes in CSV
                $value = str_replace('"', '""', $value);
                return '"' . $value . '"';
            }, array_values($user));
            $output .= implode(',', $row) . "\n";
        }

        return response($output, 200, $headers);
    }
}
