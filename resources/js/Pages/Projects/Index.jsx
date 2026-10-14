import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { FaSearch, FaFilter, FaHeart, FaComment, FaTimes } from 'react-icons/fa';
import MobileTopBar from '@/Components/Mobile/MobileTopBar';
import MobileBottomNav from '@/Components/Mobile/MobileBottomNav';
import DesktopFooter from '@/Components/Mobile/DesktopFooter';
import { useTranslation } from '@/i18n';
import { sanitizePaginationLabel } from '@/utils/sanitizeHtml';


function parseQueryFromUrl(url) {
    if (!url || typeof url !== 'string') return { search: '', category: '' };
    const q = url.includes('?') ? url.split('?')[1] : '';
    const p = new URLSearchParams(q);
    return {
        search: p.get('search') || '',
        category: p.get('category') || '',
    };
}

/** لا نرسل category/status عند "الكل"، ونعيد page فقط عند الحاجة لتفادي بقاء رقم صفحة من فلتر سابق */
function buildProjectsQuery({ search, category, status, page = 1 }) {
    const params = {};
    const s = typeof search === 'string' ? search.trim() : '';
    const c = typeof category === 'string' ? category.trim() : '';
    const st = typeof status === 'string' ? status.trim() : '';
    if (s) params.search = s;
    if (c) params.category = c;
    if (st) params.status = st;
    if (page > 1) params.page = page;
    return params;
}

export default function ProjectsIndex({ auth, projects, userRole, viewMode = 'public', categories = [], filters = {} }) {
    const { t, language } = useTranslation();
    const page = usePage();
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('');
    const [status, setStatus] = useState('');
    const [showFilterModal, setShowFilterModal] = useState(false);
    const [filterAgeGroup, setFilterAgeGroup] = useState('');
    const [filterSchool, setFilterSchool] = useState('');
    const [filterSubject, setFilterSubject] = useState('');

    // Use DB categories when provided, otherwise fall back to defaults
    const defaultCategories = [
        { value: '', label: t('common.all') },
        { value: 'science', label: t('categories.science') },
        { value: 'technology', label: t('categories.technology') },
        { value: 'engineering', label: t('categories.engineering') },
        { value: 'mathematics', label: t('categories.mathematics') },
        { value: 'arts', label: t('categories.arts') },
        { value: 'other', label: t('categories.other') },
    ];

    // Category labels always come from i18n, keyed off the server-provided
    // `value` — the server sends localized `label` text (Arabic only), which
    // would stay untranslated when the UI language is switched to English.
    const categoriesList = categories && categories.length > 0
        ? categories.map((cat) => ({
            ...cat,
            label: cat.value === '' ? t('common.all') : t(`categories.${cat.value}`),
        }))
        : defaultCategories;

    useEffect(() => {
        const { search: s, category: c } = parseQueryFromUrl(page.url);
        setSearch(filters.search ?? s);
        setCategory(filters.category ?? c);
        setStatus(filters.status ?? '');
    }, [page.url, filters.search, filters.category, filters.status]);

    const visitProjects = useCallback((overrides = {}) => {
        const next = {
            search: overrides.search !== undefined ? overrides.search : search,
            category: overrides.category !== undefined ? overrides.category : category,
            status: overrides.status !== undefined ? overrides.status : status,
            page: overrides.page !== undefined ? overrides.page : 1,
        };
        router.get('/projects', buildProjectsQuery(next), {
            preserveState: true,
            preserveScroll: true,
        });
    }, [search, category, status]);

    const ageGroups = [
        { value: '6-9', label: t('projects.age6_9') },
        { value: '10-13', label: t('projects.age10_13') },
        { value: '14-17', label: t('projects.age14_17') },
        { value: '18+', label: t('projects.age18plus') },
    ];

    const schools = [
        { value: 'primary', label: t('projects.primarySchool') },
        { value: 'middle', label: t('projects.middleSchool') },
        { value: 'high', label: t('projects.highSchool') },
        { value: 'university', label: t('projects.university') },
    ];

    // Build subjects list from the same categories list
    const subjects = categoriesList.filter(c => c.value !== '').map(cat => ({
        value: cat.value,
        label: cat.label,
    }));

    const handleSearch = (e) => {
        e.preventDefault();
        visitProjects({ search, category, status, page: 1 });
    };

    const handleApplyFilters = () => {
        const subj = filterSubject || category;
        setCategory(subj);
        router.get('/projects', buildProjectsQuery({
            search,
            category: subj,
            status,
            page: 1,
        }), {
            preserveState: true,
            preserveScroll: true,
        });
        setShowFilterModal(false);
    };

    const handleClearFilters = () => {
        setFilterAgeGroup('');
        setFilterSchool('');
        setFilterSubject('');
        visitProjects({ page: 1 });
    };

    const getCategoryLabel = (cat) => {
        const found = categoriesList.find((c) => c.value === cat);
        return found ? found.label : t('categories.other');
    };

    const formatDate = (date) => {
        if (!date) return '';
        const d = new Date(date);
        const months = [
            t('common.january'),
            t('common.february'),
            t('common.march'),
            t('common.april'),
            t('common.may'),
            t('common.june'),
            t('common.july'),
            t('common.august'),
            t('common.september'),
            t('common.october'),
            t('common.november'),
            t('common.december'),
        ];
        return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    };

    const filteredProjects = useMemo(() => {
        return projects?.data || [];
    }, [projects?.data]);

    const ProjectsContent = ({ isDesktop = false }) => (
        <div className="space-y-4">
            {/* Search and Filter Bar */}
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => setShowFilterModal(true)}
                    className="h-10 w-10 rounded-xl bg-[#A3C042] flex items-center justify-center hover:bg-[#8CA635] transition flex-shrink-0"
                    aria-label={t('projects.filter')}
                >
                    <FaFilter className="text-white text-sm" />
                </button>
                <form onSubmit={handleSearch} className="flex-1">
                    <div className="relative">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('projects.searchPlaceholder')}
                            className="w-full h-10 ps-10 pe-4 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#A3C042]/30 focus:border-[#A3C042] text-sm"
                        />
                        <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm" />
                    </div>
                </form>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {categoriesList.map((cat) => (
                    <button
                        key={cat.value === '' ? 'all' : cat.value}
                        type="button"
                        onClick={() => {
                            setCategory(cat.value);
                            visitProjects({ category: cat.value, page: 1 });
                        }}
                        className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition ${category === cat.value
                                ? 'bg-[#A3C042] text-white'
                                : 'bg-white text-gray-700'
                            }`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Projects Count */}
            <div className="text-sm text-gray-700">
                {filteredProjects.length} {t('projects.projects')}
            </div>

            {/* Projects Grid */}
            {filteredProjects.length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                    {filteredProjects.map((project) => {
                        const isWinner = project.rating >= 4.5 || project.is_winner;
                        const categoryLabel = getCategoryLabel(project.category);
                        const projectImage = project.image || '/images/hero.png';
                        const ageRange = project.age_range || t('projects.ageUnknown');
                        const schoolName = project.school?.name || t('projects.middleSchoolDefault');
                        const teacherName = project.teacher?.name_ar || project.user?.name || t('projects.teacherNameDefault');
                        const likes = project.likes ?? 0;
                        const comments = project.comments_count ?? 0;
                        const isLiked = project.is_liked || false;
                        const displayTitle = language === 'ar' ? (project.title_ar || project.title) : (project.title || project.title_ar);

                        return (
                            <Link
                                key={project.id}
                                href={
                                    viewMode === 'teacher'
                                        ? `/teacher/projects/${project.id}`
                                        : viewMode === 'school'
                                            ? `/school/projects/${project.id}`
                                            : `/projects/${project.id}`
                                }
                                className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition"
                            >
                                <div className="relative">
                                    <img
                                        src={projectImage}
                                        alt={displayTitle}
                                        className="w-full h-32 object-cover"
                                    />
                                    {isWinner && (
                                        <div className="absolute top-2 left-2 px-2 py-1 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                                            {t('projects.winnerProject')}
                                        </div>
                                    )}
                                    <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-[10px] font-semibold border border-gray-200">
                                        {categoryLabel}
                                    </div>
                                </div>
                                <div className="p-3">
                                    <h3 className="text-sm font-bold text-gray-900 mb-2 line-clamp-2 min-h-[2.5rem]">
                                        {displayTitle || t('projects.innovationChallenge')}
                                    </h3>
                                    <div className="text-xs text-gray-600 mb-2">
                                        {ageRange} • {schoolName} • {teacherName}
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-gray-500">
                                        {likes > 0 && (
                                            <div className="flex items-center gap-1">
                                                <FaHeart className={isLiked ? 'text-red-500 fill-current' : 'text-gray-400'} />
                                                <span>{likes}</span>
                                            </div>
                                        )}
                                        {comments > 0 && (
                                            <div className="flex items-center gap-1">
                                                <FaComment className="text-gray-400" />
                                                <span>{comments}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-16">
                    <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                        <FaSearch className="text-gray-400 text-4xl" />
                    </div>
                    <p className="text-gray-400 text-sm mb-2">{t('projects.noProjects')}</p>
                    <button
                        type="button"
                        onClick={() => {
                            setFilterAgeGroup('');
                            setFilterSchool('');
                            setFilterSubject('');
                            setSearch('');
                            setCategory('');
                            router.get('/projects', buildProjectsQuery({ search: '', category: '', page: 1 }), {
                                preserveState: true,
                                preserveScroll: true,
                            });
                        }}
                        className="text-[#A3C042] text-sm font-semibold hover:text-[#8CA635]"
                    >
                        {t('projects.viewAll')}
                    </button>
                </div>
            )}

            {/* Pagination */}
            {projects?.links && projects.links.length > 3 && (
                <div className="bg-white rounded-2xl border border-gray-100 p-3">
                    <div className="flex flex-wrap gap-2 justify-center">
                        {projects.links.map((link, index) => (
                            <Link
                                key={index}
                                href={link.url || '#'}
                                className={`px-3 py-2 rounded-xl text-sm font-semibold transition ${link.active
                                        ? 'bg-[#A3C042] text-white'
                                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                                    } ${!link.url ? 'opacity-50 cursor-not-allowed' : ''}`}
                                dangerouslySetInnerHTML={{ __html: sanitizePaginationLabel(link.label) }}
                            />
                        ))}
                    </div>
                </div>
            )}

            {(viewMode === 'teacher' || viewMode === 'student' || viewMode === 'school') && (
                <div className="pt-2">
                    <button
                        type="button"
                        onClick={() => {
                            if (viewMode === 'teacher') {
                                router.visit('/teacher/projects/create');
                                return;
                            }
                            if (viewMode === 'student') {
                                router.visit('/student/projects/create');
                                return;
                            }
                            if (viewMode === 'school') {
                                router.visit('/school/projects/create');
                            }
                        }}
                        className="w-full rounded-xl bg-[#A3C042] px-4 py-3 text-sm font-bold text-white hover:bg-[#8CA635] transition"
                    >
                        {viewMode === 'teacher'
                            ? t('teacherProjectsPage.createAction')
                            : viewMode === 'student'
                                ? t('studentProjects.actions.newSubmission')
                                : t('schoolProjectsPage.actions.create')}
                    </button>
                </div>
            )}
        </div>
    );

    return (
        <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-gray-50">
            <Head title={t('projects.exploreProjects') + ' - ' + t('common.appName')} />

            {/* Mobile View */}
            <div className="block md:hidden">
                <MobileTopBar
                    title={t('common.appName')}
                    unreadCount={auth?.unreadCount || 0}
                    onNotifications={() => router.visit('/notifications')}
                    onBack={() => router.visit('/')}
                />
                <main className="px-4 pb-24 pt-4">
                    <ProjectsContent isDesktop={false} />
                </main>
                <MobileBottomNav active="explore" role={auth?.user?.role} isAuthed={!!auth?.user} user={auth?.user} />
            </div>

            {/* Desktop View */}
            <div className="hidden md:block">
                <MobileTopBar
                    title={t('common.appName')}
                    unreadCount={auth?.unreadCount || 0}
                    onNotifications={() => router.visit('/notifications')}
                    onBack={() => router.visit('/')}
                />
                <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-4">
                    <div className="mx-auto w-full max-w-4xl">
                        <ProjectsContent isDesktop={true} />
                    </div>
                </main>
                <MobileBottomNav active="explore" role={auth?.user?.role} isAuthed={!!auth?.user} user={auth?.user} />
                <DesktopFooter auth={auth} />
            </div>

            {/* Filter Modal */}
            {showFilterModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm px-4">
                    <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                            <button
                                type="button"
                                onClick={() => setShowFilterModal(false)}
                                className="text-gray-700 text-xl leading-none"
                                aria-label={t('common.close')}
                            >
                                <FaTimes />
                            </button>
                            <div className="text-sm font-extrabold text-gray-900">{t('projects.filterOptions')}</div>
                            <div className="w-6" />
                        </div>

                        {/* Modal Content */}
                        <div className="p-4 space-y-6 max-h-[70vh] overflow-y-auto">
                            {/* Age Group */}
                            <div>
                                <div className="text-sm font-bold text-gray-900 mb-3">{t('projects.ageGroup')}</div>
                                <div className="grid grid-cols-2 gap-2">
                                    {ageGroups.map((age) => (
                                        <button
                                            key={age.value}
                                            type="button"
                                            onClick={() => setFilterAgeGroup(filterAgeGroup === age.value ? '' : age.value)}
                                            className={`px-4 py-3 rounded-xl text-sm font-semibold transition ${filterAgeGroup === age.value
                                                    ? 'bg-[#eef8d6] text-[#6b7f2c] border-2 border-[#A3C042]'
                                                    : 'bg-white text-gray-700 border border-gray-200'
                                                }`}
                                        >
                                            {age.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* School */}
                            <div>
                                <div className="text-sm font-bold text-gray-900 mb-3">{t('projects.school')}</div>
                                <div className="grid grid-cols-2 gap-2">
                                    {schools.map((school) => (
                                        <button
                                            key={school.value}
                                            type="button"
                                            onClick={() => setFilterSchool(filterSchool === school.value ? '' : school.value)}
                                            className={`px-4 py-3 rounded-xl text-sm font-semibold transition ${filterSchool === school.value
                                                    ? 'bg-[#eef8d6] text-[#6b7f2c] border-2 border-[#A3C042]'
                                                    : 'bg-white text-gray-700 border border-gray-200'
                                                }`}
                                        >
                                            {school.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Subject/Category */}
                            <div>
                                <div className="text-sm font-bold text-gray-900 mb-3">{t('projects.category')}</div>
                                <div className="grid grid-cols-2 gap-2">
                                    {categoriesList.filter(c => c.value !== '').map((cat) => (
                                        <button
                                            key={cat.value}
                                            type="button"
                                            onClick={() => {
                                                const newCategory = category === cat.value ? '' : cat.value;
                                                setCategory(newCategory);
                                                setFilterSubject(newCategory);
                                            }}
                                            className={`px-4 py-3 rounded-xl text-sm font-semibold transition ${category === cat.value
                                                    ? 'bg-[#eef8d6] text-[#6b7f2c] border-2 border-[#A3C042]'
                                                    : 'bg-white text-gray-700 border border-gray-200'
                                                }`}
                                        >
                                            {cat.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-4 py-3 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleApplyFilters}
                                className="w-full rounded-xl bg-[#A3C042] py-3 text-sm font-bold text-white hover:bg-[#8CA635] transition"
                            >
                                {t('projects.applyFilters')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
