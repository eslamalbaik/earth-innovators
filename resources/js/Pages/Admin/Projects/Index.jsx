import DashboardLayout from '@/Layouts/DashboardLayout';
import AgentAttribution from '@/Components/Innovation/AgentAttribution';
import { Head, Link, router, useForm } from '@inertiajs/react';
import ProjectMediaUploader from '@/Components/Projects/ProjectMediaUploader';
import { firstMediaError, getProjectMediaList } from '@/utils/projectMedia';
import { useState, useCallback, useMemo } from 'react';
import { useConfirmDialog } from '@/Contexts/ConfirmContext';
import { useTranslation } from '@/i18n';
import {
    FaSearch,
    FaFilter,
    FaEye,
    FaEdit,
    FaTrash,
    FaPlus,
    FaSave,
    FaTimes,
    FaRobot,
    FaSpinner
} from 'react-icons/fa';
import { sanitizePaginationLabel } from '@/utils/sanitizeHtml';


export default function AdminProjectsIndex({ projects, stats, filters, users, schools, teachers }) {
    const { confirm } = useConfirmDialog();
    const { t, language } = useTranslation();
    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || '');
    const [category, setCategory] = useState(filters?.category || '');
    const [showEditModal, setShowEditModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [projectToEdit, setProjectToEdit] = useState(null);
    const [isLoadingProject, setIsLoadingProject] = useState(false);

    // AI project assistant (create modal)
    const [aiIdea, setAiIdea] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiImagePreview, setAiImagePreview] = useState(null);

    // الصور والفيديوهات الحالية للمشروع في نافذة التعديل
    const [editExistingMedia, setEditExistingMedia] = useState([]);

    // PERFORMANCE: Optimistic UI state for instant feedback
    const [optimisticProjects, setOptimisticProjects] = useState(null);
    const [deletingIds, setDeletingIds] = useState(new Set());

    // رفع الملفات يتطلب POST مع _method=put (PHP لا يملأ $_FILES في PUT)
    const { data: editData, setData: setEditData, post: updateProject, processing: editProcessing, errors: editErrors, reset: resetEditForm } = useForm({
        _method: 'put',
        title: '',
        title_ar: '',
        description: '',
        description_ar: '',
        category: '',
        curriculum_type: '',
        school_id: '',
        for_all_schools: false,
        status: 'pending',
        media: [],
        media_links: [],
        remove_media: [],
    });

    const { data: createData, setData: setCreateData, post: createProject, processing: createProcessing, errors: createErrors, reset: resetCreateForm } = useForm({
        title: '',
        title_ar: '',
        description: '',
        description_ar: '',
        category: 'other',
        curriculum_type: '',
        school_id: '',
        for_all_schools: false,
        status: 'pending',
        files: [],
        images: [],
        media: [],
        media_links: [],
        is_ai_generated: false,
    });

    /**
     * PERFORMANCE OPTIMIZED: Filter with partial reload
     * Only refreshes projects and filters, preserving other component state
     */
    const handleFilter = useCallback(() => {
        router.get(route('admin.projects.index'), {
            search: search || undefined,
            status: status || undefined,
            category: category || undefined,
        }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['projects', 'filters'], // PARTIAL RELOAD: Only refresh projects and filters
        });
    }, [search, status, category]);

    /**
     * PERFORMANCE OPTIMIZED: Memoized edit handler
     * Uses project data directly when available instead of fetching
     */
    const handleEdit = useCallback(async (project) => {
        setIsLoadingProject(true);
        setProjectToEdit(project);
        try {
            // PERFORMANCE: Try to use existing data first, only fetch if needed
            if (project.title && project.description) {
                // Use existing project data
                setEditData({
                    title: project.title || '',
                    title_ar: project.title_ar || '',
                    description: project.description || '',
                    description_ar: project.description_ar || '',
                    category: project.category || '',
                    curriculum_type: project.curriculum_type || '',
                    school_id: project.school_id || '',
                    for_all_schools: !project.school_id,
                    status: project.status || 'pending',
                    _method: 'put',
                    media: [],
                    media_links: [],
                    remove_media: [],
                });
                setEditExistingMedia(getProjectMediaList(project));
                setShowEditModal(true);
                setIsLoadingProject(false);
                return;
            }

            // Only fetch if data is missing
            const response = await fetch(route('admin.projects.edit', project.id));
            const data = await response.json();
            setEditData({
                title: data.project.title || '',
                title_ar: data.project.title_ar || '',
                description: data.project.description || '',
                description_ar: data.project.description_ar || '',
                category: data.project.category || '',
                curriculum_type: data.project.curriculum_type || '',
                school_id: data.project.school_id || '',
                for_all_schools: !data.project.school_id,
                status: data.project.status || 'pending',
                _method: 'put',
                media: [],
                media_links: [],
                remove_media: [],
            });
            setEditExistingMedia(getProjectMediaList(data.project));
            setShowEditModal(true);
        } catch (error) {
            alert(t('adminProjectsIndexPage.alerts.loadProjectError'));
        } finally {
            setIsLoadingProject(false);
        }
    }, [setEditData, t]);

    const handleEditSubmit = useCallback((e) => {
        e.preventDefault();
        if (!projectToEdit) return;

        updateProject(route('admin.projects.update', projectToEdit.id), {
            forceFormData: true,
            preserveState: true,
            preserveScroll: true,
            only: ['projects', 'stats'], // PARTIAL RELOAD: Only refresh projects and stats
            onSuccess: () => {
                setShowEditModal(false);
                setProjectToEdit(null);
                resetEditForm();
            },
        });
    }, [projectToEdit, updateProject, resetEditForm]);

    /**
     * توليد تفاصيل المشروع بالذكاء الاصطناعي
     */
    const handleAIGenerate = useCallback(async () => {
        if (!aiIdea) {
            alert(t('teacherProjectsCreatePage.aiAssistant.ideaRequired'));
            return;
        }

        setIsGenerating(true);
        try {
            const axios = (await import('axios')).default;
            const response = await axios.post(route('admin.projects.generate'), { idea: aiIdea });
            const result = response.data;

            setCreateData((prev) => ({
                ...prev,
                title: result.title || prev.title,
                title_ar: result.title_ar || prev.title_ar,
                description: result.description || prev.description,
                description_ar: result.description_ar || prev.description_ar,
                category: result.category || prev.category,
                images: result.image_url ? [result.image_url] : prev.images,
                is_ai_generated: true,
            }));

            setAiImagePreview(result.image_url || null);
        } catch (error) {
            alert(error.response?.data?.error || t('teacherProjectsCreatePage.aiAssistant.error'));
        } finally {
            setIsGenerating(false);
        }
    }, [aiIdea, setCreateData]);

    /**
     * PERFORMANCE OPTIMIZED: Create submit with partial reload
     */
    const handleCreateSubmit = useCallback((e) => {
        e.preventDefault();
        createProject(route('admin.projects.store'), {
            forceFormData: true,
            preserveState: true,
            preserveScroll: true,
            only: ['projects', 'stats'], // PARTIAL RELOAD
            onSuccess: () => {
                setShowCreateModal(false);
                resetCreateForm();
                setAiIdea('');
                setAiImagePreview(null);
            },
        });
    }, [createProject, resetCreateForm]);

    /**
     * PERFORMANCE: Memoized modal close handlers
     */
    const closeEditModal = useCallback(() => {
        setShowEditModal(false);
        setProjectToEdit(null);
        resetEditForm();
    }, [resetEditForm]);

    const closeCreateModal = useCallback(() => {
        setShowCreateModal(false);
        resetCreateForm();
        setAiIdea('');
        setAiImagePreview(null);
    }, [resetCreateForm]);

    /**
     * PERFORMANCE OPTIMIZED: Optimistic delete with instant UI feedback
     * Removes item from UI immediately, then syncs with server
     */
    const handleDelete = useCallback(async (project) => {
        const confirmed = await confirm({
            title: t('adminProjectsIndexPage.deleteConfirm.title'),
            message: t('adminProjectsIndexPage.deleteConfirm.message', { title: language === 'ar' ? (project.title_ar || project.title) : (project.title || project.title_ar) }),
            confirmText: t('common.delete'),
            cancelText: t('common.cancel'),
            variant: 'danger',
        });

        if (!confirmed) {
            return;
        }

        // INSTANT UI UPDATE: Remove from local state immediately
        const projectsData = projects?.data || [];
        setOptimisticProjects(projectsData.filter(p => p.id !== project.id));
        setDeletingIds(prev => new Set([...prev, project.id]));

        // Server sync: Use partial reload to only refresh projects and stats
        router.delete(route('admin.projects.destroy', project.id), {
            preserveState: true,
            preserveScroll: true,
            only: ['projects', 'stats'], // PARTIAL RELOAD: Only refresh these props
            onSuccess: () => {
                setDeletingIds(prev => {
                    const next = new Set(prev);
                    next.delete(project.id);
                    return next;
                });
                setOptimisticProjects(null);
            },
            onError: () => {
                // Revert optimistic update on error
                setOptimisticProjects(null);
                setDeletingIds(prev => {
                    const next = new Set(prev);
                    next.delete(project.id);
                    return next;
                });
            },
        });
    }, [projects, confirm, t]);

    /**
     * PERFORMANCE: Memoize status badge helper to prevent recreation on each render
     */
    const getStatusBadge = useCallback((status) => {
        const statusMap = {
            approved: { bg: 'bg-green-100', text: 'text-green-800', labelKey: 'adminProjectsIndexPage.status.approved' },
            pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', labelKey: 'adminProjectsIndexPage.status.pending' },
            rejected: { bg: 'bg-red-100', text: 'text-red-800', labelKey: 'adminProjectsIndexPage.status.rejected' },
        };
        const statusConfig = statusMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
        return (
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusConfig.bg} ${statusConfig.text}`}>
                {statusConfig.labelKey ? t(statusConfig.labelKey) : statusConfig.label}
            </span>
        );
    }, [t]);

    /**
     * PERFORMANCE: Use optimistic state if available, otherwise use server data
     * This provides instant UI feedback while server processes the request
     */
    const projectsData = useMemo(() => {
        if (optimisticProjects !== null) {
            return optimisticProjects;
        }
        return projects?.data || [];
    }, [optimisticProjects, projects]);

    return (
        <DashboardLayout header={t('adminProjectsIndexPage.title')}>
            <Head title={t('adminProjectsIndexPage.pageTitle', { appName: t('common.appName') })} />

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">{t('adminProjectsIndexPage.stats.total')}</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.total || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">{t('adminProjectsIndexPage.stats.approved')}</p>
                    <p className="text-3xl font-bold text-green-600">{stats.approved || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">{t('adminProjectsIndexPage.stats.pending')}</p>
                    <p className="text-3xl font-bold text-yellow-600">{stats.pending || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">{t('adminProjectsIndexPage.stats.rejected')}</p>
                    <p className="text-3xl font-bold text-red-600">{stats.rejected || 0}</p>
                </div>
            </div>

            {/* Filters and Actions */}
            <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900">{t('adminProjectsIndexPage.searchAndFilter')}</h2>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-6 py-2 bg-[#A3C042] hover:bg-[#8CA635] text-white font-semibold rounded-lg flex items-center gap-2"
                    >
                        <FaPlus />
                        {t('adminProjectsIndexPage.actions.addNew')}
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">{t('common.search')}</label>
                        <div className="relative">
                            <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('adminProjectsIndexPage.placeholders.search')}
                                className="w-full ps-10 pe-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">{t('common.status')}</label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="">{t('common.all')}</option>
                            <option value="approved">{t('adminProjectsIndexPage.status.approved')}</option>
                            <option value="pending">{t('adminProjectsIndexPage.status.pending')}</option>
                            <option value="rejected">{t('adminProjectsIndexPage.status.rejected')}</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">{t('adminProjectsIndexPage.fields.category')}</label>
                        <input
                            type="text"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            placeholder={t('adminProjectsIndexPage.placeholders.category')}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                    <div className="flex items-end">
                        <button
                            onClick={handleFilter}
                            className="w-full bg-[#A3C042] hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center gap-2"
                        >
                            <FaFilter />
                            {t('common.filter')}
                        </button>
                    </div>
                </div>
            </div>

            {/* Projects Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className=" py-4 px-6 text-sm font-semibold text-gray-700">{t('adminProjectsIndexPage.table.project')}</th>
                                <th className=" py-4 px-6 text-sm font-semibold text-gray-700">{t('adminProjectsIndexPage.table.publisher')}</th>
                                <th className=" py-4 px-6 text-sm font-semibold text-gray-700">{t('adminProjectsIndexPage.table.school')}</th>
                                <th className=" py-4 px-6 text-sm font-semibold text-gray-700">{t('common.status')}</th>
                                <th className=" py-4 px-6 text-sm font-semibold text-gray-700">{t('adminProjectsIndexPage.table.createdAt')}</th>
                                <th className=" py-4 px-6 text-sm font-semibold text-gray-700">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {projectsData && projectsData.length > 0 ? (
                                projectsData.map((project) => {
                                    const isDeleting = deletingIds.has(project.id);
                                    return (
                                        <tr
                                            key={project.id}
                                            className={`hover:bg-gray-50 transition-colors ${isDeleting ? 'opacity-50 pointer-events-none' : ''}`}
                                        >
                                            <td className="py-4 px-6">
                                                <div>
                                                    <Link
                                                        href={route('admin.projects.show', project.id)}
                                                        className="font-semibold text-blue-600 hover:text-blue-800"
                                                    >
                                                        {language === 'ar' ? (project.title_ar || project.title) : (project.title || project.title_ar)}
                                                    </Link>
                                                    {project.category && (
                                                        <p className="text-sm text-gray-500 mt-1">{project.category}</p>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">{project.student_name}</p>
                                                    <p className="text-xs text-gray-500">{project.student_email}</p>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-sm text-gray-700">{project.school_name}</td>
                                            <td className="py-4 px-6">{getStatusBadge(project.status)}</td>
                                            <td className="py-4 px-6 text-sm text-gray-700">{project.created_at}</td>
                                            <td className="py-4 px-6">
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        href={route('admin.projects.show', project.id)}
                                                        className="text-blue-600 hover:text-blue-800 p-2 rounded-lg hover:bg-blue-50 transition"
                                                        title={t('common.viewDetails')}
                                                    >
                                                        <FaEye />
                                                    </Link>
                                                    <button
                                                        onClick={() => handleEdit(project)}
                                                        disabled={isLoadingProject}
                                                        className="text-yellow-600 hover:text-yellow-800 p-2 rounded-lg hover:bg-yellow-50 transition disabled:opacity-50"
                                                        title={t('common.edit')}
                                                    >
                                                        <FaEdit />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(project)}
                                                        disabled={isDeleting}
                                                        className={`text-red-600 hover:text-red-800 p-2 rounded-lg hover:bg-red-50 transition ${isDeleting ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                        title={isDeleting ? t('adminProjectsIndexPage.actions.deleting') : t('common.delete')}
                                                    >
                                                        {isDeleting ? (
                                                            <span className="animate-spin text-xs">⏳</span>
                                                        ) : (
                                                            <FaTrash />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-gray-500">
                                        {t('adminProjectsIndexPage.emptyState')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {projects.links && projects.links.length > 3 && (
                    <div className="px-6 py-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                            <div className="text-sm text-gray-700">
                                {t('adminProjectsIndexPage.pagination.showing', {
                                    from: projects.from,
                                    to: projects.to,
                                    total: projects.total,
                                })}
                            </div>
                            <div className="flex gap-2">
                                {projects.links.map((link, index) => (
                                    <Link
                                        key={index}
                                        href={link.url || '#'}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium ${link.active
                                            ? 'bg-[#A3C042] text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            } ${!link.url ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        dangerouslySetInnerHTML={{ __html: sanitizePaginationLabel(link.label) }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Edit Modal */}
            {showEditModal && projectToEdit && (
                <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white rounded-xl shadow-lg p-6 max-w-3xl w-full my-8 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-2xl font-bold text-gray-900">{t('adminProjectsIndexPage.modals.edit.title')}</h3>
                            <button
                                onClick={closeEditModal}
                                className="text-gray-400 hover:text-gray-600 transition"
                            >
                                <FaTimes className="text-xl" />
                            </button>
                        </div>

                        <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('adminProjectsIndexPage.modals.projectInfoTitle')}</h2>

                        <form onSubmit={handleEditSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Arabic Title */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.titleArLabel')}
                                    </label>
                                    <input
                                        type="text"
                                        value={editData.title_ar}
                                        onChange={(e) => setEditData('title_ar', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.title_ar ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {editErrors.title_ar && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.title_ar}</p>
                                    )}
                                </div>

                                {/* English Title */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.titleEnLabel')}
                                    </label>
                                    <input
                                        type="text"
                                        value={editData.title}
                                        onChange={(e) => setEditData('title', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.title ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {editErrors.title && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.title}</p>
                                    )}
                                </div>

                                {/* Arabic Description */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.descriptionArLabel')}
                                    </label>
                                    <textarea
                                        value={editData.description_ar}
                                        onChange={(e) => setEditData('description_ar', e.target.value)}
                                        rows="4"
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.description_ar ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {editErrors.description_ar && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.description_ar}</p>
                                    )}
                                </div>

                                {/* English Description */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.descriptionEnLabel')}
                                    </label>
                                    <textarea
                                        value={editData.description}
                                        onChange={(e) => setEditData('description', e.target.value)}
                                        rows="4"
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.description ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {editErrors.description && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.description}</p>
                                    )}
                                </div>

                                {/* الفئة */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('adminProjectsIndexPage.fields.category')}
                                    </label>
                                    <select
                                        value={editData.category}
                                        onChange={(e) => setEditData('category', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.category ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                    >
                                        <option value="">{t('common.selectOption')}</option>
                                        <option value="science">{t('common.categories.science')}</option>
                                        <option value="technology">{t('common.categories.technology')}</option>
                                        <option value="engineering">{t('common.categories.engineering')}</option>
                                        <option value="mathematics">{t('common.categories.mathematics')}</option>
                                        <option value="arts">{t('common.categories.arts')}</option>
                                        <option value="other">{t('common.categories.other')}</option>
                                    </select>
                                    {editErrors.category && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.category}</p>
                                    )}
                                </div>

                                {/* نوع المنهاج */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('adminProjectsIndexPage.fields.curriculumType')}
                                    </label>
                                    <select
                                        value={editData.curriculum_type}
                                        onChange={(e) => setEditData('curriculum_type', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.curriculum_type ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                    >
                                        <option value="">{t('common.selectOption')}</option>
                                        <option value="بريطانية">{t('common.curricula.british')}</option>
                                        <option value="أمريكية">{t('common.curricula.american')}</option>
                                        <option value="IB">{t('common.curricula.ib')}</option>
                                        <option value="التربية والتعليم">{t('common.curricula.uaeMinistry')}</option>
                                    </select>
                                    {editErrors.curriculum_type && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.curriculum_type}</p>
                                    )}
                                </div>

                                {/* الحالة */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('common.status')} <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editData.status}
                                        onChange={(e) => setEditData('status', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.status ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    >
                                        <option value="pending">{t('adminProjectsIndexPage.status.pending')}</option>
                                        <option value="approved">{t('adminProjectsIndexPage.status.approved')}</option>
                                        <option value="rejected">{t('adminProjectsIndexPage.status.rejected')}</option>
                                    </select>
                                    {editErrors.status && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.status}</p>
                                    )}
                                </div>

                                {/* المؤسسة التعليمية */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('adminProjectsIndexPage.fields.school')}
                                    </label>
                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={editData.for_all_schools}
                                                onChange={(e) => {
                                                    setEditData('for_all_schools', e.target.checked);
                                                    if (e.target.checked) {
                                                        setEditData('school_id', '');
                                                    }
                                                }}
                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-gray-700">{t('adminProjectsIndexPage.fields.availableToAllSchools')}</span>
                                        </label>
                                        {!editData.for_all_schools && (
                                            <select
                                                value={editData.school_id}
                                                onChange={(e) => setEditData('school_id', e.target.value)}
                                                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editErrors.school_id ? 'border-red-500' : 'border-gray-300'
                                                    }`}
                                            >
                                                <option value="">{t('adminProjectsIndexPage.placeholders.selectSchool')}</option>
                                                {schools && schools.map((school) => (
                                                    <option key={school.id} value={school.id}>
                                                        {school.name}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                        {editData.for_all_schools && (
                                            <p className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
                                                {t('adminProjectsIndexPage.schoolAvailability.allSchools')}
                                            </p>
                                        )}
                                        {!editData.for_all_schools && editData.school_id && (
                                            <p className="text-sm text-green-600 bg-green-50 p-3 rounded-lg">
                                                {t('adminProjectsIndexPage.schoolAvailability.selectedSchool')}
                                            </p>
                                        )}
                                    </div>
                                    {editErrors.school_id && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.school_id}</p>
                                    )}
                                    {editErrors.for_all_schools && (
                                        <p className="mt-1 text-sm text-red-600">{editErrors.for_all_schools}</p>
                                    )}
                                </div>

                            </div>

                            {/* صور وفيديوهات المشروع */}
                            <ProjectMediaUploader
                                files={editData.media}
                                onChange={(media) => setEditData('media', media)}
                                links={editData.media_links}
                                onLinksChange={(links) => setEditData('media_links', links)}
                                existing={editExistingMedia}
                                onRemoveExisting={(item) => {
                                    setEditExistingMedia((prev) => prev.filter((media) => media !== item));
                                    setEditData('remove_media', [...(editData.remove_media || []), item]);
                                }}
                                error={firstMediaError(editErrors)}
                            />

                            {/* Actions */}
                            <div className="flex items-center gap-4 pt-6 border-t border-gray-200">
                                <button
                                    type="submit"
                                    disabled={editProcessing}
                                    className="px-6 py-2 bg-[#A3C042] hover:bg-blue-700 text-white font-semibold rounded-lg flex items-center gap-2 disabled:opacity-50"
                                >
                                    <FaSave />
                                    {editProcessing ? t('adminProjectsIndexPage.actions.updating') : t('adminProjectsIndexPage.actions.update')}
                                </button>
                                <button
                                    type="button"
                                    onClick={closeEditModal}
                                    className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg flex items-center gap-2"
                                >
                                    <FaTimes />
                                    {t('common.cancel')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Create Modal */}
            {showCreateModal && (
                <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white rounded-xl shadow-lg p-6 max-w-3xl w-full my-8 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-2xl font-bold text-gray-900">{t('adminProjectsIndexPage.modals.create.title')}</h3>
                            <button
                                onClick={closeCreateModal}
                                className="text-gray-400 hover:text-gray-600 transition"
                            >
                                <FaTimes className="text-xl" />
                            </button>
                        </div>

                        <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('adminProjectsIndexPage.modals.projectInfoTitle')}</h2>

                        <form onSubmit={handleCreateSubmit} className="space-y-6">
                            {/* مساعد الذكاء الاصطناعي */}
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100 flex flex-col md:flex-row md:items-center gap-4 justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <FaRobot className="text-blue-600 text-xl" />
                                        <h3 className="font-bold text-blue-800 text-base">{t('teacherProjectsCreatePage.aiAssistant.title')}</h3>
                                    </div>
                                    <p className="text-sm text-blue-600">
                                        {t('teacherProjectsCreatePage.aiAssistant.description')}
                                    </p>
                                    <AgentAttribution agentKey="content_generation" className="mb-3" />
                                </div>
                                <div className="flex-1 flex gap-2 w-full md:w-auto">
                                    <input
                                        type="text"
                                        value={aiIdea}
                                        onChange={(e) => setAiIdea(e.target.value)}
                                        placeholder={t('teacherProjectsCreatePage.aiAssistant.placeholder')}
                                        className="flex-1 text-sm rounded-lg border-blue-200 focus:border-blue-400 focus:ring-blue-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAIGenerate}
                                        disabled={isGenerating || !aiIdea}
                                        className="bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition flex justify-center items-center gap-2 whitespace-nowrap"
                                    >
                                        {isGenerating ? (
                                            <><FaSpinner className="animate-spin" /> {t('teacherProjectsCreatePage.aiAssistant.generating')}</>
                                        ) : (
                                            <><FaRobot /> {t('teacherProjectsCreatePage.aiAssistant.generateButton')}</>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {createData.is_ai_generated && (
                                <div className="flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700">
                                    <FaRobot className="text-indigo-500" />
                                    {t('teacherProjectsCreatePage.aiAssistant.disclosureNotice')}
                                </div>
                            )}

                            {aiImagePreview && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{t('adminProjectsIndexPage.aiCoverImageLabel')}</label>
                                    <img
                                        src={aiImagePreview}
                                        alt={t('adminProjectsIndexPage.aiCoverImageLabel')}
                                        className="w-full max-w-sm h-40 object-cover rounded-lg border border-gray-300"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Arabic Title */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.titleArLabel')}
                                    </label>
                                    <input
                                        type="text"
                                        value={createData.title_ar}
                                        onChange={(e) => setCreateData('title_ar', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.title_ar ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {createErrors.title_ar && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.title_ar}</p>
                                    )}
                                </div>

                                {/* English Title */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.titleEnLabel')}
                                    </label>
                                    <input
                                        type="text"
                                        value={createData.title}
                                        onChange={(e) => setCreateData('title', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.title ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {createErrors.title && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.title}</p>
                                    )}
                                </div>

                                {/* Arabic Description */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.descriptionArLabel')}
                                    </label>
                                    <textarea
                                        value={createData.description_ar}
                                        onChange={(e) => setCreateData('description_ar', e.target.value)}
                                        rows="4"
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.description_ar ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {createErrors.description_ar && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.description_ar}</p>
                                    )}
                                </div>

                                {/* English Description */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('teacherProjectsCreatePage.form.descriptionEnLabel')}
                                    </label>
                                    <textarea
                                        value={createData.description}
                                        onChange={(e) => setCreateData('description', e.target.value)}
                                        rows="4"
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.description ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    />
                                    {createErrors.description && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.description}</p>
                                    )}
                                </div>

                                {/* الفئة */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('adminProjectsIndexPage.fields.category')}
                                    </label>
                                    <select
                                        value={createData.category}
                                        onChange={(e) => setCreateData('category', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.category ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                    >
                                        <option value="">{t('common.selectOption')}</option>
                                        <option value="science">{t('common.categories.science')}</option>
                                        <option value="technology">{t('common.categories.technology')}</option>
                                        <option value="engineering">{t('common.categories.engineering')}</option>
                                        <option value="mathematics">{t('common.categories.mathematics')}</option>
                                        <option value="arts">{t('common.categories.arts')}</option>
                                        <option value="other">{t('common.categories.other')}</option>
                                    </select>
                                    {createErrors.category && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.category}</p>
                                    )}
                                </div>

                                {/* نوع المنهاج */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('adminProjectsIndexPage.fields.curriculumType')}
                                    </label>
                                    <select
                                        value={createData.curriculum_type}
                                        onChange={(e) => setCreateData('curriculum_type', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.curriculum_type ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                    >
                                        <option value="">{t('common.selectOption')}</option>
                                        <option value="بريطانية">{t('common.curricula.british')}</option>
                                        <option value="أمريكية">{t('common.curricula.american')}</option>
                                        <option value="IB">{t('common.curricula.ib')}</option>
                                        <option value="التربية والتعليم">{t('common.curricula.uaeMinistry')}</option>
                                    </select>
                                    {createErrors.curriculum_type && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.curriculum_type}</p>
                                    )}
                                </div>

                                {/* الحالة */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('common.status')} <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createData.status}
                                        onChange={(e) => setCreateData('status', e.target.value)}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.status ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        required
                                    >
                                        <option value="pending">{t('adminProjectsIndexPage.status.pending')}</option>
                                        <option value="approved">{t('adminProjectsIndexPage.status.approved')}</option>
                                        <option value="rejected">{t('adminProjectsIndexPage.status.rejected')}</option>
                                    </select>
                                    {createErrors.status && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.status}</p>
                                    )}
                                </div>

                                {/* المؤسسة التعليمية */}
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('adminProjectsIndexPage.fields.school')}
                                    </label>
                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={createData.for_all_schools}
                                                onChange={(e) => {
                                                    setCreateData('for_all_schools', e.target.checked);
                                                    if (e.target.checked) {
                                                        setCreateData('school_id', '');
                                                    }
                                                }}
                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-gray-700">{t('adminProjectsIndexPage.fields.availableToAllSchools')}</span>
                                        </label>
                                        {!createData.for_all_schools && (
                                            <select
                                                value={createData.school_id}
                                                onChange={(e) => setCreateData('school_id', e.target.value)}
                                                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${createErrors.school_id ? 'border-red-500' : 'border-gray-300'
                                                    }`}
                                            >
                                                <option value="">{t('adminProjectsIndexPage.placeholders.selectSchool')}</option>
                                                {schools && schools.map((school) => (
                                                    <option key={school.id} value={school.id}>
                                                        {school.name}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                        {createData.for_all_schools && (
                                            <p className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
                                                {t('adminProjectsIndexPage.schoolAvailability.allSchools')}
                                            </p>
                                        )}
                                        {!createData.for_all_schools && createData.school_id && (
                                            <p className="text-sm text-green-600 bg-green-50 p-3 rounded-lg">
                                                {t('adminProjectsIndexPage.schoolAvailability.selectedSchool')}
                                            </p>
                                        )}
                                    </div>
                                    {createErrors.school_id && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.school_id}</p>
                                    )}
                                    {createErrors.for_all_schools && (
                                        <p className="mt-1 text-sm text-red-600">{createErrors.for_all_schools}</p>
                                    )}
                                </div>

                            </div>

                            {/* صور وفيديوهات المشروع (يدوياً أو بعد التوليد بالذكاء الاصطناعي) */}
                            <ProjectMediaUploader
                                files={createData.media}
                                onChange={(media) => setCreateData('media', media)}
                                links={createData.media_links}
                                onLinksChange={(links) => setCreateData('media_links', links)}
                                existing={createData.images || []}
                                onRemoveExisting={(item) => {
                                    setCreateData('images', (createData.images || []).filter((image) => image !== item));
                                    if (item === aiImagePreview) {
                                        setAiImagePreview(null);
                                    }
                                }}
                                error={firstMediaError(createErrors)}
                            />

                            {/* Actions */}
                            <div className="flex items-center gap-4 pt-6 border-t border-gray-200">
                                <button
                                    type="submit"
                                    disabled={createProcessing}
                                    className="px-6 py-2 bg-[#A3C042] hover:bg-[#8CA635] text-white font-semibold rounded-lg flex items-center gap-2 disabled:opacity-50"
                                >
                                    <FaSave />
                                    {createProcessing ? t('adminProjectsIndexPage.actions.saving') : t('common.save')}
                                </button>
                                <button
                                    type="button"
                                    onClick={closeCreateModal}
                                    className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg flex items-center gap-2"
                                >
                                    <FaTimes />
                                    {t('common.cancel')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}

