import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, useRef, useEffect } from 'react';
import MobileAppLayout from '@/Layouts/MobileAppLayout';
import MobileTopBar from '@/Components/Mobile/MobileTopBar';
import MobileBottomNav from '@/Components/Mobile/MobileBottomNav';
import Modal from '@/Components/Modal';
import DangerButton from '@/Components/DangerButton';
import { useToast } from '@/Contexts/ToastContext';
import { useTranslation } from '@/i18n';
import { FaChevronLeft, FaStar, FaMedal, FaBookmark, FaHeart, FaAward, FaEdit, FaCog, FaIdCard, FaArrowRight, FaTrophy, FaChartLine, FaGift, FaCamera, FaLock, FaTrash, FaSave, FaTimes, FaGraduationCap, FaBook } from 'react-icons/fa';
import { getBadgeImageUrl, getColorFromName, getInitials, getUserImageUrl } from '@/utils/imageUtils';
import StudentDigitalCard from '@/Components/Student/StudentDigitalCard';

function StudentProfileContent({ user, stats = {}, badges = [], projects = [], activities = [], school, availableSchools = [], tags = [], academicGrades = [], onImageChange, imageInputRef, imagePreview, showPasswordModal, setShowPasswordModal, showDeleteModal, setShowDeleteModal, onSchoolChange, showSchoolModal, setShowSchoolModal, selectedSchoolId, setSelectedSchoolId, showAcademicModal, setShowAcademicModal }) {
    const { t, language } = useTranslation();
    // Use real data from backend - no fallback to static data
    const displayStats = {
        points: stats?.points ?? 0,
        projects: stats?.projects ?? 0,
        badges: stats?.badges ?? 0,
        winning: stats?.winning ?? 0,
    };

    // Use real badges from backend
    const displayBadges = badges || [];

    // Use real projects from backend
    const displayProjects = projects || [];

    // Use real activities from backend
    const displayActivities = activities || [];

    const getUserImage = () => {
        if (imagePreview) return imagePreview;
        return getUserImageUrl(user);
    };

    const getBadgeIcon = (badge) => {
        // If badge has image, show it
        if (badge.image) {
            const imageUrl = getBadgeImageUrl(badge.image);
            return <img src={imageUrl} alt={badge.name_ar || badge.name} className="w-12 h-12 object-contain" />;
        }

        // Handle icon types
        if (badge.icon === '3' || badge.icon === 3) {
            return <span className="text-3xl font-black text-white">3</span>;
        }
        if (badge.icon === 'medal') {
            return <FaMedal className="text-3xl text-white" />;
        }
        if (badge.icon === 'star') {
            return <FaStar className="text-3xl text-white" />;
        }

        // Default icon
        return <FaAward className="text-3xl text-white" />;
    };

    const getBadgeBg = (color) => {
        if (color === 'purple') return 'from-purple-500 to-purple-700';
        if (color === 'green') return 'from-green-500 to-green-700';
        return 'from-blue-500 to-blue-700';
    };

    const getDot = (color) => {
        if (color === 'blue') return 'bg-blue-500';
        if (color === 'orange') return 'bg-yellow-500';
        if (color === 'green') return 'bg-green-500';
        if (color === 'red') return 'bg-red-500';
        if (color === 'yellow') return 'bg-amber-500';
        if (color === 'purple') return 'bg-purple-500';
        return 'bg-gray-400';
    };

    const formatActivityRelative = (isoString) => {
        if (!isoString) return '';
        try {
            const date = new Date(isoString);
            const now = new Date();
            const diffTime = Math.abs(now - date);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays === 0) return t('homePage.relativeDates.today');
            if (diffDays === 1) return t('homePage.relativeDates.oneDayAgo');
            if (diffDays < 7) return t('homePage.relativeDates.daysAgo', { count: diffDays });
            if (diffDays < 30) return t('homePage.relativeDates.weeksAgo', { count: Math.floor(diffDays / 7) });
            return t('homePage.relativeDates.monthsAgo', { count: Math.floor(diffDays / 30) });
        } catch {
            return '';
        }
    };

    const schoolName = school?.name || user?.school?.name || t('studentProfilePage.school.notSet');

    // Left Column Content (Header + Stats + Badges)
    const leftColumnContent = (
        <>
            {/* Header (as in screenshot) */}
            <div className="bg-white rounded-3xl shadow-sm p-4 border border-gray-100">
                <div className="flex items-start justify-between gap-4">

                    {/* Avatar */}
                    <div className="relative">
                        <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 relative">
                            {getUserImage() ? (
                                <img
                                    src={getUserImage()}
                                    alt={user?.name || 'User'}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        const fallback = e.target.nextElementSibling;
                                        if (fallback) fallback.style.display = 'flex';
                                    }}
                                />
                            ) : null}
                            <div
                                className={`w-full h-full absolute inset-0 flex items-center justify-center text-white font-bold ${getUserImage() ? 'hidden' : 'flex'}`}
                                style={{ background: `linear-gradient(135deg, ${getColorFromName(user?.name || 'User')})` }}
                            >
                                {getInitials(user?.name || 'User')}
                            </div>
                        </div>

                        {/* Online dot */}
                        <div className="absolute bottom-0 end-0 w-4 h-4 bg-green-500 border-2 border-white rounded-full" />

                        {/* Edit Image Button */}
                        <button
                            onClick={() => imageInputRef.current?.click()}
                            className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center shadow hover:bg-[#A3C042] transition"
                            aria-label={t('studentProfilePage.actions.editImage')}
                        >
                            <FaCamera className="text-sm" />
                        </button>
                    </div>

                    {/* Name + tags */}
                    <div className="flex-1">
                        <div className="text-lg font-bold text-gray-900 leading-tight">{user?.name || t('studentProfilePage.userFallback')}</div>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (setShowSchoolModal) {
                                    setShowSchoolModal(true);
                                }
                            }}
                            className="text-sm text-gray-500 mt-1 hover:text-[#A3C042] transition flex items-center gap-1 cursor-pointer"
                        >
                            {schoolName}
                            <FaEdit className="text-xs" />
                        </button>

                        {/* Grade and Section badge / edit button & Subjects link */}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (setShowAcademicModal) {
                                        setShowAcademicModal(true);
                                    }
                                }}
                                className="text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 rounded-xl px-2.5 py-1 transition inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                                title={language === 'ar' ? 'تعديل الصف والشعبة' : 'Edit grade & section'}
                            >
                                <FaGraduationCap className="text-xs text-indigo-600" />
                                {user?.grade ? (
                                    <span>
                                        {t(`academic.grades.${user.grade}`) || user.grade}
                                        {user?.section ? ` • ${t('auth.section')} ${user.section}` : ''}
                                    </span>
                                ) : (
                                    <span className="text-amber-800">
                                        {language === 'ar' ? 'تحديد الصف والشعبة' : 'Set grade & section'}
                                    </span>
                                )}
                                <FaEdit className="text-[10px] text-indigo-500 ms-0.5" />
                            </button>

                            <Link
                                href="/student/subjects"
                                className="text-xs font-semibold text-[#5a7020] bg-[#A3C042]/15 hover:bg-[#A3C042]/25 border border-[#A3C042]/30 rounded-xl px-2.5 py-1 transition inline-flex items-center gap-1.5 shadow-sm"
                            >
                                <FaBook className="text-xs text-[#708827]" />
                                <span>{language === 'ar' ? 'اختيار ومتابعة المواد' : 'Manage Subjects'}</span>
                            </Link>
                        </div>
                        {tags && tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap justify-start gap-2">
                                {tags.map((tag, index) => (
                                    <span
                                        key={index}
                                        className={`px-3 py-1 rounded-full ${tag.bgColor} ${tag.textColor} text-xs font-semibold`}
                                    >
                                        {tag.label}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Left floating actions */}
                    <div className="flex flex-col gap-3 pt-1">
                        <button
                            type="button"
                            onClick={() => setShowPasswordModal(true)}
                            className="w-11 h-11 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shadow hover:bg-blue-200 transition"
                            aria-label={t('studentProfilePage.actions.changePassword')}
                        >
                            <FaLock className="text-lg" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowDeleteModal(true)}
                            className="w-11 h-11 rounded-full bg-red-100 text-red-600 flex items-center justify-center shadow hover:bg-red-200 transition"
                            aria-label={t('studentProfilePage.actions.deleteAccount')}
                        >
                            <FaTrash className="text-lg" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Digital rewards card */}
            <StudentDigitalCard
                name={user?.name}
                membershipNumber={stats?.membershipNumber}
                points={displayStats.points}
            />

            {/* Stats */}
            <div className="bg-white rounded-3xl shadow-sm p-4 border border-gray-100">
                <div className=" font-bold text-gray-900 mb-3">{t('studentProfilePage.stats.title')}</div>
                <div className="grid grid-cols-4 gap-2 text-center">
                    <div>
                        <div className="text-lg font-extrabold text-gray-900">{displayStats.points}</div>
                        <div className="text-xs text-gray-500 mt-1">{t('common.points')}</div>
                    </div>
                    <div>
                        <div className="text-lg font-extrabold text-gray-900">{displayStats.projects}</div>
                        <div className="text-xs text-gray-500 mt-1">{t('common.projects')}</div>
                    </div>
                    <div>
                        <div className="text-lg font-extrabold text-gray-900">{displayStats.badges}</div>
                        <div className="text-xs text-gray-500 mt-1">{t('common.badges')}</div>
                    </div>
                    <div>
                        <div className="text-lg font-extrabold text-gray-900">{displayStats.winning}</div>
                        <div className="text-xs text-gray-500 mt-1">{t('studentProfilePage.stats.winning')}</div>
                    </div>
                </div>
            </div>

            {/* Student Classification */}
            {(() => {
                const points = displayStats.points;
                let classification = null;
                
                if (points >= 98 && points <= 100) {
                    classification = {
                        level: 'outstanding',
                        label: t('studentProfilePage.classification.levels.outstanding.label'),
                        range: '100-98',
                        description: t('studentProfilePage.classification.levels.outstanding.description'),
                        skill: t('studentProfilePage.classification.levels.outstanding.skill'),
                        action: t('studentProfilePage.classification.levels.outstanding.action'),
                        color: 'from-yellow-400 to-orange-500',
                        bgColor: 'bg-yellow-50',
                        borderColor: 'border-yellow-400',
                        textColor: 'text-yellow-700',
                        icon: '👑'
                    };
                } else if (points >= 90 && points <= 97) {
                    classification = {
                        level: 'distinguished',
                        label: t('studentProfilePage.classification.levels.distinguished.label'),
                        range: '97-90',
                        description: t('studentProfilePage.classification.levels.distinguished.description'),
                        skill: t('studentProfilePage.classification.levels.distinguished.skill'),
                        action: t('studentProfilePage.classification.levels.distinguished.action'),
                        color: 'from-blue-400 to-blue-600',
                        bgColor: 'bg-blue-50',
                        borderColor: 'border-blue-400',
                        textColor: 'text-blue-700',
                        icon: '⭐'
                    };
                } else if (points >= 70 && points <= 89) {
                    classification = {
                        level: 'average',
                        label: t('studentProfilePage.classification.levels.average.label'),
                        range: '89-70',
                        description: t('studentProfilePage.classification.levels.average.description'),
                        skill: t('studentProfilePage.classification.levels.average.skill'),
                        action: t('studentProfilePage.classification.levels.average.action'),
                        color: 'from-amber-400 to-yellow-500',
                        bgColor: 'bg-amber-50',
                        borderColor: 'border-amber-400',
                        textColor: 'text-amber-700',
                        icon: '📚'
                    };
                } else {
                    classification = {
                        level: 'needs_followup',
                        label: t('studentProfilePage.classification.levels.needsFollowup.label'),
                        range: t('studentProfilePage.classification.levels.needsFollowup.range'),
                        description: t('studentProfilePage.classification.levels.needsFollowup.description'),
                        skill: t('studentProfilePage.classification.levels.needsFollowup.skill'),
                        action: t('studentProfilePage.classification.levels.needsFollowup.action'),
                        color: 'from-red-400 to-red-600',
                        bgColor: 'bg-red-50',
                        borderColor: 'border-red-400',
                        textColor: 'text-red-700',
                        icon: '📋'
                    };
                }
                
                return (
                    <div className={`${classification.bgColor} rounded-3xl shadow-sm p-4 border-2 ${classification.borderColor}`}>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <span className="text-2xl">{classification.icon}</span>
                                <div className="font-bold text-lg text-gray-900">{classification.label}</div>
                            </div>
                            <div className="px-3 py-1 bg-white rounded-full text-sm font-bold text-gray-600">
                                {t('studentProfilePage.classification.rangePoints', { range: classification.range })}
                            </div>
                        </div>
                        
                        <div className="space-y-2">
                            <div className="flex items-start gap-2">
                                <span className="text-xs font-bold text-gray-500 w-16">{t('studentProfilePage.classification.labels.description')}:</span>
                                <span className={`text-sm font-medium ${classification.textColor}`}>{classification.description}</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <span className="text-xs font-bold text-gray-500 w-16">{t('studentProfilePage.classification.labels.skill')}:</span>
                                <span className="text-sm text-gray-700">{classification.skill}</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <span className="text-xs font-bold text-gray-500 w-16">{t('studentProfilePage.classification.labels.action')}:</span>
                                <span className={`text-sm font-medium ${classification.textColor}`}>{classification.action}</span>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Quick Access Buttons */}
            <div className="grid grid-cols-2 gap-3">
                {/* الإنجازات */}
                <Link
                    href="/achievements"
                    className="group relative bg-gradient-to-br from-yellow-400 via-orange-500 to-pink-500 rounded-2xl p-4 shadow-lg hover:shadow-xl transition-all transform hover:scale-105 overflow-hidden"
                >
                    <div className="absolute top-0 start-0 w-20 h-20 bg-white/20 rounded-full -ms-10 -mt-10 blur-2xl"></div>
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white/30 backdrop-blur-sm flex items-center justify-center shadow-lg">
                            <FaTrophy className="text-white text-xl" />
                        </div>
                        <div className="flex-1">
                            <div className="text-white font-bold text-sm">{t('common.achievements')}</div>
                            <div className="text-white/80 text-xs mt-0.5">{t('studentProfilePage.quickAccess.achievementsSubtitle')}</div>
                        </div>
                        <FaChevronLeft className="text-white/80 text-sm" />
                    </div>
                </Link>

                {/* النقاط */}
                <Link
                    href="/student/points"
                    className="group relative bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600 rounded-2xl p-4 shadow-lg hover:shadow-xl transition-all transform hover:scale-105 overflow-hidden"
                >
                    <div className="absolute top-0 end-0 w-20 h-20 bg-white/20 rounded-full -me-10 -mt-10 blur-2xl"></div>
                    <div className="relative flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white/30 backdrop-blur-sm flex items-center justify-center shadow-lg">
                            <FaChartLine className="text-white text-xl" />
                        </div>
                        <div className="flex-1">
                            <div className="text-white font-bold text-sm">{t('common.points')}</div>
                            <div className="text-white/80 text-xs mt-0.5">{t('studentProfilePage.quickAccess.pointsSubtitle')}</div>
                        </div>
                        <FaChevronLeft className="text-white/80 text-sm" />
                    </div>
                </Link>

                {/* بطاقة عضوية المتجر */}
                <Link
                    href="/store-membership"
                    className="group relative bg-gradient-to-br from-green-500 via-emerald-500 to-teal-600 rounded-2xl p-4 shadow-lg hover:shadow-xl transition-all transform hover:scale-105 overflow-hidden col-span-2"
                >
                    <div className="absolute top-0 start-0 w-32 h-32 bg-white/15 rounded-full -ms-16 -mt-16 blur-3xl"></div>
                    <div className="absolute bottom-0 end-0 w-24 h-24 bg-white/15 rounded-full -me-12 -mb-12 blur-2xl"></div>
                    <div className="relative flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-white/30 backdrop-blur-sm flex items-center justify-center shadow-lg">
                            <FaGift className="text-white text-2xl" />
                        </div>
                        <div className="flex-1">
                            <div className="text-white font-bold text-base">{t('studentProfilePage.quickAccess.storeMembershipTitle')}</div>
                            <div className="text-white/90 text-xs mt-1">{t('studentProfilePage.quickAccess.storeMembershipSubtitle')}</div>
                        </div>
                        <FaChevronLeft className="text-white/80 text-base" />
                    </div>
                </Link>
            </div>

        </>
    );

    // Right Column Content (Projects + Activities)
    const rightColumnContent = (
        <>
            {/* Badges */}
            <div className="bg-white rounded-3xl shadow-sm p-4 border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                    <div className=" font-bold text-gray-900">{t('studentProfilePage.sections.myBadges')}</div>
                    <Link href="/badges" className="text-[#A3C042] text-sm font-semibold">{t('common.viewAll')}</Link>
                </div>

                {displayBadges.length > 0 ? (
                    <div className="grid grid-cols-3 gap-3">
                        {displayBadges.slice(0, 3).map((badge) => (
                            <div
                                key={badge.id}
                                className={`rounded-2xl bg-gradient-to-br ${getBadgeBg(badge.color || 'blue')} p-4 text-center shadow`}
                            >
                                <div className="flex justify-center mb-2">{getBadgeIcon(badge)}</div>
                                <div className="text-white text-xs font-bold leading-tight">{badge.name_ar || badge.name}</div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4 text-gray-500 text-sm">{t('profilePage.badges.empty')}</div>
                )}
            </div>
            {/* Projects */}
            <div className="bg-white rounded-3xl shadow-sm p-4 border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                    <div className=" font-bold text-gray-900">{t('studentProfilePage.sections.myProjects')}</div>
                    <Link href="/student/projects" className="text-[#A3C042] text-sm font-semibold">{t('common.viewAll')}</Link>
                </div>

                {displayProjects.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                        {displayProjects.slice(0, 2).map((project) => (
                            <div key={project.id} className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-bold text-gray-900 line-clamp-1">{language === 'ar' ? (project.title_ar || project.title) : (project.title || project.title_ar)}</span>
                                    <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${project.status === 'approved'
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-yellow-100 text-yellow-700'
                                        }`}>
                                        {project.status === 'approved'
                                            ? t('studentProfilePage.projects.status.reviewed')
                                            : t('studentProfilePage.projects.status.underReview')}
                                    </span>
                                </div>
                                <div className="flex items-center gap-4 text-xs font-bold">
                                    <div className="flex items-center gap-1 text-yellow-600">
                                        <FaBookmark />
                                        <span className="text-gray-900">{project.flags ?? 0}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-red-600">
                                        <FaHeart />
                                        <span className="text-gray-900">{project.hearts ?? 0}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4 text-gray-500 text-sm">{t('studentProfilePage.projects.empty')}</div>
                )}
            </div>

            {/* Activities */}
            <div className="bg-white rounded-3xl shadow-sm p-4 border border-gray-100">
                <div className=" font-bold text-gray-900 mb-3">{t('studentProfilePage.sections.myActivities')}</div>
                {displayActivities.length > 0 ? (
                    <div className="space-y-3">
                        {displayActivities.slice(0, 3).map((a) => (
                            <div key={a.id} className="flex items-start gap-3">
                                <div className={`${getDot(a.color || 'blue')} w-2.5 h-2.5 rounded-full mt-2 flex-shrink-0`} />
                                <div className="flex-1">
                                    <div className="text-sm font-semibold text-gray-900">
                                        {a.kind
                                            ? t(`activityFeed.${a.kind}`, { title: a.title })
                                            : a.text}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        {a.occurred_at ? formatActivityRelative(a.occurred_at) : a.time}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4 text-gray-500 text-sm">{t('studentProfilePage.activities.empty')}</div>
                )}
            </div>
        </>
    );

    return (
        <>
            {/* Mobile View - Single Column */}
            <div className="space-y-6 md:hidden">
                {leftColumnContent}
                {rightColumnContent}
            </div>

            {/* Desktop View - Two Columns */}
            <div className="hidden md:grid md:grid-cols-2 md:gap-6 ">
                <div className="space-y-6">
                    {leftColumnContent}
                </div>
                <div className="space-y-6">
                    {rightColumnContent}
                </div>
            </div>
        </>
    );
}

export default function StudentProfile({ auth, stats = {}, badges = [], projects = [], activities = [], school = null, availableSchools = [], tags = [], academicGrades = [] }) {
    const user = auth?.user;
    const page = usePage();
    const { flash } = page.props;
    const { showSuccess, showError } = useToast();
    const { t, language } = useTranslation();
    const [imagePreview, setImagePreview] = useState(null);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showSchoolModal, setShowSchoolModal] = useState(false);
    const [showAcademicModal, setShowAcademicModal] = useState(false);
    const [selectedSchoolId, setSelectedSchoolId] = useState(school?.id || user?.school_id || null);
    const imageInputRef = useRef(null);

    const academicForm = useForm({
        grade: user?.grade || '',
        section: user?.section || '',
    });

    useEffect(() => {
        if (user) {
            academicForm.setData({
                grade: user.grade || '',
                section: user.section || '',
            });
        }
    }, [user?.grade, user?.section]);

    const handleAcademicSubmit = (e) => {
        e.preventDefault();
        academicForm.post(route('student.profile.update-academic-info'), {
            preserveScroll: true,
            onSuccess: () => {
                setShowAcademicModal(false);
                showSuccess(language === 'ar' ? 'تم تحديث الصف والشعبة بنجاح' : 'Academic info updated successfully');
            },
            onError: (errs) => {
                showError(Object.values(errs)[0] || 'حدث خطأ أثناء التحديث');
            }
        });
    };

    // Show toast notifications from flash messages
    useEffect(() => {
        if (flash?.success) {
            showSuccess(flash.success);
        }
        if (flash?.error) {
            showError(flash.error);
        }
    }, [flash, showSuccess, showError]);

    // Open school modal when linked from dashboard (?editSchool=1) and strip query from URL
    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        const params = new URLSearchParams(window.location.search);
        if (params.get('editSchool') !== '1') {
            return;
        }
        setShowSchoolModal(true);
        params.delete('editSchool');
        const qs = params.toString();
        window.history.replaceState({}, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
    }, [page.url]);

    const imageForm = useForm({
        image: null,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const deleteForm = useForm({
        password: '',
    });

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            imageForm.setData('image', file);
            setImagePreview(URL.createObjectURL(file));

            // Auto-submit image
            const formData = new FormData();
            formData.append('name', user?.name || '');
            formData.append('email', user?.email || '');
            formData.append('image', file);
            formData.append('_method', 'PATCH');

            router.post(route('profile.update'), formData, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: (page) => {
                    setImagePreview(null);
                    imageForm.reset('image');
                    // Reload auth data to get updated image
                    setTimeout(() => {
                        router.reload({
                            only: ['auth'],
                            preserveScroll: true,
                        });
                    }, 100);
                },
                onError: (errors) => {
                    if (errors.image) {
                        alert(t('profilePage.alerts.imageUploadError', { message: errors.image }));
                    }
                    setImagePreview(null);
                },
            });
        }
    };

    const handlePasswordSubmit = (e) => {
        e.preventDefault();
        passwordForm.put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => {
                passwordForm.reset();
                setShowPasswordModal(false);
                alert(t('studentProfilePage.alerts.passwordUpdated'));
            },
            onError: (errors) => {
            },
        });
    };

    const handleDeleteAccount = (e) => {
        e.preventDefault();
        if (!confirm(t('studentProfilePage.deleteConfirm'))) {
            return;
        }
        deleteForm.delete(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => {
                setShowDeleteModal(false);
            },
        });
    };

    const handleSchoolChange = (schoolId) => {
        router.post(route('student.profile.update-school'), {
            school_id: schoolId,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setShowSchoolModal(false);
                // Flash message will be shown via useEffect
                router.reload({
                    only: ['auth', 'school', 'stats'],
                    preserveScroll: false,
                });
            },
            onError: (errors) => {
                if (errors.school_id) {
                    showError(t('studentProfilePage.alerts.updateSchoolErrorWithMessage', { message: errors.school_id }));
                } else if (errors.message) {
                    showError(errors.message);
                } else {
                    showError(t('studentProfilePage.alerts.updateSchoolError'));
                }
            },
        });
    };

    return (
        <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-gray-50">
            <Head title={t('studentProfilePage.pageTitle', { appName: t('common.appName') })} />

            {/* Mobile View (MobileAppLayout as requested) */}
            <div className="block md:hidden">
                <MobileAppLayout
                    auth={auth}
                    title={t('studentProfilePage.title')}
                    activeNav="profile"
                    unreadCount={0}
                    onNotifications={() => router.visit('/profile')}
                    onBack={() => router.visit('/dashboard')}
                >
                    <StudentProfileContent
                        user={user}
                        stats={stats}
                        badges={badges}
                        projects={projects}
                        activities={activities}
                        school={school}
                        availableSchools={availableSchools}
                        tags={tags}
                        onImageChange={handleImageChange}
                        imageInputRef={imageInputRef}
                        imagePreview={imagePreview}
                        showPasswordModal={showPasswordModal}
                        setShowPasswordModal={setShowPasswordModal}
                        showDeleteModal={showDeleteModal}
                        setShowDeleteModal={setShowDeleteModal}
                        onSchoolChange={handleSchoolChange}
                        showSchoolModal={showSchoolModal}
                        setShowSchoolModal={setShowSchoolModal}
                        selectedSchoolId={selectedSchoolId}
                        setSelectedSchoolId={setSelectedSchoolId}
                    />
                    <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                    />
                </MobileAppLayout>
            </div>

            {/* Desktop View */}
            <div className="hidden md:block">
                <MobileTopBar
                    title={t('studentProfilePage.title')}
                    unreadCount={0}
                    onNotifications={() => router.visit('/profile')}
                    onBack={() => router.visit('/dashboard')}
                    rightIcon={FaCog}
                    leftIcon={FaArrowRight}
                    reverseOrder={true}
                    showLogo={false}
                />
                <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6">
                    <div className="mx-auto w-full">
                        <StudentProfileContent
                            user={user}
                            stats={stats}
                            badges={badges}
                            projects={projects}
                            activities={activities}
                            school={school}
                            availableSchools={availableSchools}
                            tags={tags}
                            onImageChange={handleImageChange}
                            imageInputRef={imageInputRef}
                            imagePreview={imagePreview}
                            showPasswordModal={showPasswordModal}
                            setShowPasswordModal={setShowPasswordModal}
                            showDeleteModal={showDeleteModal}
                            setShowDeleteModal={setShowDeleteModal}
                            onSchoolChange={handleSchoolChange}
                            showSchoolModal={showSchoolModal}
                            setShowSchoolModal={setShowSchoolModal}
                            selectedSchoolId={selectedSchoolId}
                            setSelectedSchoolId={setSelectedSchoolId}
                            academicGrades={academicGrades}
                            showAcademicModal={showAcademicModal}
                            setShowAcademicModal={setShowAcademicModal}
                        />
                        <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                        />
                    </div>
                </main>
                <MobileBottomNav active="profile" role={user?.role} isAuthed={!!user} user={user} />
            </div>

            {/* Password Change Modal */}
            <Modal show={showPasswordModal} onClose={() => setShowPasswordModal(false)} maxWidth="md">
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <FaLock />
                            {t('studentProfilePage.modals.password.title')}
                        </h2>
                        <button
                            onClick={() => setShowPasswordModal(false)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <form onSubmit={handlePasswordSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('profilePage.password.current')} *
                            </label>
                            <input
                                type="password"
                                value={passwordForm.data.current_password}
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#A3C042] focus:border-transparent"
                                required
                            />
                            {passwordForm.errors.current_password && (
                                <p className="text-red-500 text-sm mt-1">{passwordForm.errors.current_password}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('profilePage.password.new')} *
                            </label>
                            <input
                                type="password"
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#A3C042] focus:border-transparent"
                                required
                                minLength="8"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                {language === 'ar'
                                    ? 'يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل، مع حرف كبير وصغير ورقم ورمز خاص.'
                                    : 'Password must be at least 8 characters and include upper/lowercase letters, a number, and a symbol.'}
                            </p>
                            {passwordForm.errors.password && (
                                <p className="text-red-500 text-sm mt-1">{passwordForm.errors.password}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('profilePage.password.confirm')} *
                            </label>
                            <input
                                type="password"
                                value={passwordForm.data.password_confirmation}
                                onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#A3C042] focus:border-transparent"
                                required
                            />
                            {passwordForm.errors.password_confirmation && (
                                <p className="text-red-500 text-sm mt-1">{passwordForm.errors.password_confirmation}</p>
                            )}
                        </div>

                        <div className="flex items-center gap-4 pt-4">
                            <button
                                type="button"
                                onClick={() => setShowPasswordModal(false)}
                                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium transition"
                            >
                                {t('common.cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={passwordForm.processing}
                                className="flex-1 bg-[#A3C042] hover:bg-[#8CA635] text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition disabled:opacity-50"
                            >
                                <FaSave />
                                {passwordForm.processing ? t('profilePage.actions.saving') : t('profilePage.actions.updatePassword')}
                            </button>
                        </div>
                    </form>
                </div>
            </Modal>

            {/* Delete Account Modal */}
            <Modal show={showDeleteModal} onClose={() => setShowDeleteModal(false)} maxWidth="md">
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-red-600 flex items-center gap-2">
                            <FaTrash />
                            {t('profilePage.sections.deleteAccount')}
                        </h2>
                        <button
                            onClick={() => setShowDeleteModal(false)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div className="bg-red-50 border-r-4 border-red-500 p-4 rounded-lg mb-6">
                        <p className="text-red-800 font-medium mb-2">{t('profilePage.danger.warningTitle')}</p>
                        <p className="text-red-700 text-sm">
                            {t('profilePage.danger.warningBody')}
                        </p>
                    </div>

                    <form onSubmit={handleDeleteAccount} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('studentProfilePage.modals.delete.passwordToConfirm')} *
                            </label>
                            <input
                                type="password"
                                value={deleteForm.data.password}
                                onChange={(e) => deleteForm.setData('password', e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-red-400 focus:border-transparent"
                                required
                                autoFocus
                            />
                            {deleteForm.errors.password && (
                                <p className="text-red-500 text-sm mt-1">{deleteForm.errors.password}</p>
                            )}
                        </div>

                        <div className="flex items-center gap-4 pt-4">
                            <button
                                type="button"
                                onClick={() => setShowDeleteModal(false)}
                                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium transition"
                            >
                                {t('common.cancel')}
                            </button>
                            <DangerButton
                                type="submit"
                                disabled={deleteForm.processing}
                                className="flex-1"
                            >
                                {deleteForm.processing ? t('profilePage.actions.deleting') : t('profilePage.actions.confirmDeleteAccount')}
                            </DangerButton>
                        </div>
                    </form>
                </div>
            </Modal>

            {/* School Change Modal */}
            <Modal show={showSchoolModal} onClose={() => setShowSchoolModal(false)} maxWidth="md">
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <FaIdCard />
                            {t('studentProfilePage.modals.school.title')}
                        </h2>
                        <button
                            onClick={() => setShowSchoolModal(false)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('studentProfilePage.modals.school.currentSchool')}
                            </label>
                            <div className="text-base font-bold text-gray-900">{school?.name || user?.school?.name || t('studentProfilePage.school.notSet')}</div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('studentProfilePage.modals.school.chooseNew')}
                            </label>
                            <select
                                value={selectedSchoolId || ''}
                                onChange={(e) => setSelectedSchoolId(e.target.value ? parseInt(e.target.value) : null)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#A3C042] focus:border-transparent"
                            >
                                <option value="">{t('studentProfilePage.modals.school.selectPlaceholder')}</option>
                                {availableSchools.map((schoolOption) => (
                                    <option key={schoolOption.id} value={schoolOption.id}>
                                        {schoolOption.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-4 pt-4">
                            <button
                                type="button"
                                onClick={() => setShowSchoolModal(false)}
                                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium transition"
                            >
                                {t('common.cancel')}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    if (selectedSchoolId && selectedSchoolId !== (school?.id || user?.school_id)) {
                                        handleSchoolChange(selectedSchoolId);
                                    } else {
                                        alert(t('studentProfilePage.modals.school.pickDifferentSchoolAlert'));
                                    }
                                }}
                                disabled={!selectedSchoolId || selectedSchoolId === (school?.id || user?.school_id)}
                                className="flex-1 bg-[#A3C042] hover:bg-[#8CA635] text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <FaSave />
                                {t('studentProfilePage.modals.school.saveChange')}
                            </button>
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Academic Info Change Modal (Grade & Section) */}
            <Modal show={showAcademicModal} onClose={() => setShowAcademicModal(false)} maxWidth="md">
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <FaGraduationCap className="text-indigo-600" />
                            {language === 'ar' ? 'تعديل الصف والشعبة' : 'Edit Grade & Section'}
                        </h2>
                        <button
                            onClick={() => setShowAcademicModal(false)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <form onSubmit={handleAcademicSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                {language === 'ar' ? 'الصف الدراسي' : 'Grade'}
                            </label>
                            <select
                                value={academicForm.data.grade}
                                onChange={(e) => academicForm.setData('grade', e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                            >
                                <option value="">{language === 'ar' ? 'اختر الصف الدراسي' : 'Select Grade'}</option>
                                {(academicGrades || []).map((g) => (
                                    <option key={g} value={g}>
                                        {t(`academic.grades.${g}`) || g}
                                    </option>
                                ))}
                            </select>
                            {academicForm.errors.grade && (
                                <p className="text-red-500 text-xs mt-1">{academicForm.errors.grade}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                {language === 'ar' ? 'الشعبة' : 'Section'}
                            </label>
                            <input
                                type="text"
                                value={academicForm.data.section}
                                onChange={(e) => academicForm.setData('section', e.target.value)}
                                placeholder={language === 'ar' ? 'مثال: أ أو 1' : 'e.g. A or 1'}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                                maxLength={50}
                            />
                            {academicForm.errors.section && (
                                <p className="text-red-500 text-xs mt-1">{academicForm.errors.section}</p>
                            )}
                        </div>

                        <div className="flex items-center gap-3 pt-3">
                            <button
                                type="button"
                                onClick={() => setShowAcademicModal(false)}
                                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2.5 rounded-lg text-sm font-medium transition"
                            >
                                {t('common.cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={academicForm.processing}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition disabled:opacity-50"
                            >
                                <FaSave />
                                {academicForm.processing ? (language === 'ar' ? 'جارٍ الحفظ...' : 'Saving...') : (language === 'ar' ? 'حفظ التغييرات' : 'Save Changes')}
                            </button>
                        </div>
                    </form>
                </div>
            </Modal>
        </div>
    );
}
