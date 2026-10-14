import DashboardLayout from '@/Layouts/DashboardLayout';
import { useTranslation } from '@/i18n';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { FaClock, FaCheckCircle, FaTimesCircle, FaEye, FaSearch } from 'react-icons/fa';
import TextInput from '@/Components/TextInput';
import SelectInput from '@/Components/SelectInput';
import PrimaryButton from '@/Components/PrimaryButton';
import { toHijriDate } from '@/utils/dateUtils';
import { sanitizePaginationLabel } from '@/utils/sanitizeHtml';
import { useConfirmDialog } from '@/Contexts/ConfirmContext';

const getInitialQueryValue = (key) => {
    if (typeof window === 'undefined') {
        return '';
    }

    return new URLSearchParams(window.location.search).get(key) || '';
};

const categoryColors = {
    science: 'bg-blue-100 text-blue-700 border-blue-300',
    technology: 'bg-purple-100 text-purple-700 border-purple-300',
    engineering: 'bg-orange-100 text-orange-700 border-orange-300',
    mathematics: 'bg-green-100 text-green-700 border-green-300',
    arts: 'bg-pink-100 text-pink-700 border-pink-300',
    other: 'bg-gray-100 text-gray-700 border-gray-300',
};

const categoryKeys = ['science', 'technology', 'engineering', 'mathematics', 'arts', 'other'];

export default function PendingProjects({ projects, auth }) {
    const { t, language } = useTranslation();
    const { confirm } = useConfirmDialog();
    const { data, setData, get } = useForm({
        search: getInitialQueryValue('search'),
        category: getInitialQueryValue('category'),
    });

    const getCategoryLabel = (category) => t(`schoolPendingProjectsPage.categories.${category || 'other'}`);

    const getProjectTitle = (project) => (
        language === 'ar'
            ? (project.title_ar || project.title)
            : (project.title || project.title_ar)
    );

    const getProjectDescription = (project) => (
        language === 'ar'
            ? (project.description_ar || project.description)
            : (project.description || project.description_ar)
    );

    const handleSearch = (e) => {
        e.preventDefault();
        get('/school/projects/pending', {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const handleApprove = async (projectId, projectTitle) => {
        const confirmed = await confirm({
            title: t('schoolPendingProjectsPage.approveConfirm.title'),
            message: t('schoolPendingProjectsPage.approveConfirm.message', { title: projectTitle }),
            confirmText: t('schoolPendingProjectsPage.approveConfirm.confirmText'),
            cancelText: t('common.cancel'),
            variant: 'info',
        });

        if (confirmed) {
            router.post(`/school/projects/${projectId}/approve`, {}, {
                preserveScroll: true,
            });
        }
    };

    const handleReject = async (projectId, projectTitle) => {
        const confirmed = await confirm({
            title: t('schoolPendingProjectsPage.rejectConfirm.title'),
            message: t('schoolPendingProjectsPage.rejectConfirm.message', { title: projectTitle }),
            confirmText: t('schoolPendingProjectsPage.rejectConfirm.confirmText'),
            cancelText: t('common.cancel'),
            variant: 'warning',
        });

        if (confirmed) {
            router.post(`/school/projects/${projectId}/reject`, {}, {
                preserveScroll: true,
            });
        }
    };

    const pageTitle = t('schoolPendingProjectsPage.pageTitle', {
        appName: t('common.appName'),
    });

    return (
        <DashboardLayout auth={auth} header={t('schoolPendingProjectsPage.title')}>
            <Head title={pageTitle} />

            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                <form onSubmit={handleSearch} className="flex gap-4">
                    <div className="flex-1">
                        <TextInput
                            type="text"
                            placeholder={t('schoolPendingProjectsPage.searchPlaceholder')}
                            value={data.search}
                            onChange={(e) => setData('search', e.target.value)}
                            className="w-full"
                        />
                    </div>
                    <div className="w-48">
                        <SelectInput
                            value={data.category}
                            onChange={(e) => setData('category', e.target.value)}
                        >
                            <option value="">{t('schoolPendingProjectsPage.filters.allCategories')}</option>
                            {categoryKeys.map((category) => (
                                <option key={category} value={category}>
                                    {getCategoryLabel(category)}
                                </option>
                            ))}
                        </SelectInput>
                    </div>
                    <PrimaryButton type="submit">
                        <FaSearch className="inline me-2" />
                        {t('schoolPendingProjectsPage.actions.search')}
                    </PrimaryButton>
                </form>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-[#A3C042]/10 to-legacy-blue/10">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <FaClock className="text-[#A3C042]" />
                        {t('schoolPendingProjectsPage.listTitle', { count: projects.total || 0 })}
                    </h3>
                </div>
                <div className="p-6">
                    {projects.data && projects.data.length > 0 ? (
                        <div className="space-y-4">
                            {projects.data.map((project) => {
                                const title = getProjectTitle(project);
                                const description = getProjectDescription(project);

                                return (
                                    <div key={project.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-3">
                                                    <h4 className="text-xl font-bold text-gray-900">{title}</h4>
                                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${categoryColors[project.category] || categoryColors.other}`}>
                                                        {getCategoryLabel(project.category || 'other')}
                                                    </span>
                                                </div>
                                                <p className="text-gray-700 mb-2 line-clamp-2">{description}</p>
                                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                                    {project.school && (
                                                        <>
                                                            <span>
                                                                <strong>{t('schoolPendingProjectsPage.details.school')}:</strong> {project.school.name}
                                                            </span>
                                                            <span>•</span>
                                                        </>
                                                    )}
                                                    {project.teacher ? (
                                                        <>
                                                            <span>
                                                                <strong>{t('schoolPendingProjectsPage.details.teacher')}:</strong>{' '}
                                                                {project.teacher.name_ar || project.teacher.user?.name || t('schoolPendingProjectsPage.unknown')}
                                                            </span>
                                                            <span>•</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span>
                                                                <strong>{t('schoolPendingProjectsPage.details.student')}:</strong>{' '}
                                                                {project.user?.name || project.student_name || t('schoolPendingProjectsPage.unknown')}
                                                            </span>
                                                            <span>•</span>
                                                        </>
                                                    )}
                                                    <span>
                                                        {t('schoolPendingProjectsPage.details.submissionDate')}: {toHijriDate(project.created_at, false, language)}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 ms-6">
                                                <Link
                                                    href={`/school/projects/${project.id}`}
                                                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition duration-300 flex items-center gap-2"
                                                >
                                                    <FaEye />
                                                    {t('schoolPendingProjectsPage.actions.view')}
                                                </Link>
                                                <button
                                                    onClick={() => handleApprove(project.id, title)}
                                                    className="bg-[#A3C042] hover:bg-primary-600 text-white px-4 py-2 rounded-lg font-medium transition duration-300 flex items-center gap-2 shadow-md"
                                                >
                                                    <FaCheckCircle />
                                                    {t('schoolPendingProjectsPage.actions.approve')}
                                                </button>
                                                <button
                                                    onClick={() => handleReject(project.id, title)}
                                                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition duration-300 flex items-center gap-2 shadow-md"
                                                >
                                                    <FaTimesCircle />
                                                    {t('schoolPendingProjectsPage.actions.reject')}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <FaClock className="text-6xl text-gray-300 mx-auto mb-4" />
                            <p className="text-gray-600 text-lg">{t('schoolPendingProjectsPage.empty')}</p>
                        </div>
                    )}

                    {projects.links && projects.links.length > 3 && (
                        <div className="mt-6 flex justify-center">
                            <div className="flex gap-2">
                                {projects.links.map((link, index) => (
                                    <Link
                                        key={index}
                                        href={link.url || '#'}
                                        className={`px-4 py-2 rounded-lg font-medium transition ${link.active
                                            ? 'bg-[#A3C042] text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            } ${!link.url ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        dangerouslySetInnerHTML={{ __html: sanitizePaginationLabel(link.label) }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
