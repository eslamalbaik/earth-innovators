import StudentLayout from '@/Layouts/StudentLayout';
import { Head, Link, router, usePage, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from '@/i18n';
import Modal from '@/Components/Modal';
import {
    FaBook,
    FaPlus,
    FaTimes,
    FaGraduationCap,
    FaUsers,
    FaSearch,
    FaTrash,
    FaEdit,
    FaSave,
} from 'react-icons/fa';

export default function StudentSubjects({ studentSubjects, allSubjects, grades = [] }) {
    const { t, language } = useTranslation();
    const { auth } = usePage().props;
    const user = auth?.user;
    const [showAddModal, setShowAddModal] = useState(false);
    const [showAcademicModal, setShowAcademicModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [subjectToDelete, setSubjectToDelete] = useState(null);

    const academicForm = useForm({
        grade: user?.grade || '',
        section: user?.section || '',
    });

    const handleAcademicSubmit = (e) => {
        e.preventDefault();
        academicForm.post(route('student.profile.update-academic-info'), {
            preserveScroll: true,
            onSuccess: () => {
                setShowAcademicModal(false);
            },
        });
    };

    // Filter available subjects for adding
    const availableSubjects = allSubjects.filter(subject =>
        !subject.is_added &&
        (subject.name_ar.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (subject.name_en && subject.name_en.toLowerCase().includes(searchTerm.toLowerCase())))
    );

    const handleAddSubject = (subjectId) => {
        router.post('/student/subjects', { subject_id: subjectId }, {
            preserveState: true,
            onSuccess: () => {
                setShowAddModal(false);
                setSearchTerm('');
            }
        });
    };

    const handleRemoveSubject = (subject) => {
        setSubjectToDelete(subject);
        setShowDeleteConfirm(true);
    };

    const handleDeleteConfirm = () => {
        if (subjectToDelete) {
            router.delete(`/student/subjects/${subjectToDelete.id}`, {
                preserveState: true,
                onSuccess: () => {
                    setShowDeleteConfirm(false);
                    setSubjectToDelete(null);
                },
            });
        }
    };

    return (
        <StudentLayout title={t('studentSubjectsPage.title')} activeNav="home">
            <Head title={t('studentSubjectsPage.pageTitle', { appName: t('common.appName') })} />
            <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">{t('studentSubjectsPage.heading')}</h2>
                    <p className="text-gray-600 mt-1">{t('studentSubjectsPage.subheading')}</p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition shadow-lg hover:shadow-xl"
                >
                    <FaPlus />
                    {t('studentSubjectsPage.addSubject')}
                </button>
            </div>

            {/* Student Academic Info Banner */}
            <div className="bg-gradient-to-r from-indigo-50 via-white to-purple-50 border border-indigo-100 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xl shadow-md flex-shrink-0">
                        <FaGraduationCap />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-gray-700">
                                {language === 'ar' ? 'صفك وشعبتك الدراسية:' : 'Your Grade & Section:'}
                            </span>
                            {user?.grade ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                                    {t(`academic.grades.${user.grade}`) || user.grade}
                                    {user?.section ? ` • ${t('auth.section')} ${user.section}` : ''}
                                </span>
                            ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                    {language === 'ar' ? 'لم يتم التحديد بعد' : 'Not specified yet'}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                            {language === 'ar'
                                ? 'يمكنك تحديث صفك وشعبتك واختيار موادك الدراسية في أي وقت بكل سهولة.'
                                : 'Update your grade, section, and choose your academic subjects anytime.'}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setShowAcademicModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 transition shadow-sm"
                >
                    <FaEdit />
                    <span>{user?.grade ? (language === 'ar' ? 'تعديل الصف والشعبة' : 'Edit Grade & Section') : (language === 'ar' ? 'تحديد الصف والشعبة' : 'Set Grade & Section')}</span>
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-white rounded-xl shadow-lg p-6 border-r-4 border-blue-500">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 mb-1">{t('studentSubjectsPage.stats.subjectsCount')}</p>
                            <p className="text-3xl font-bold text-gray-900">{studentSubjects.length}</p>
                        </div>
                        <div className="p-3 bg-blue-100 rounded-full">
                            <FaBook className="text-2xl text-blue-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-lg p-6 border-r-4 border-green-500">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 mb-1">{t('studentSubjectsPage.stats.totalTeachers')}</p>
                            <p className="text-3xl font-bold text-green-600">
                                {studentSubjects.reduce((sum, subject) => sum + (subject.teacher_count || 0), 0)}
                            </p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-full">
                            <FaUsers className="text-2xl text-green-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-lg p-6 border-r-4 border-purple-500">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600 mb-1">{t('studentSubjectsPage.stats.availableSubjects')}</p>
                            <p className="text-3xl font-bold text-purple-600">{availableSubjects.length}</p>
                        </div>
                        <div className="p-3 bg-purple-100 rounded-full">
                            <FaGraduationCap className="text-2xl text-purple-600" />
                        </div>
                    </div>
                </div>
            </div>

            {studentSubjects.length === 0 ? (
                <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                    <FaBook className="mx-auto text-6xl mb-4 text-gray-300" />
                    <p className="text-xl text-gray-500 mb-2">{t('studentSubjectsPage.empty.title')}</p>
                    <p className="text-sm text-gray-400 mb-6">{t('studentSubjectsPage.empty.description')}</p>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-3 rounded-lg font-medium inline-flex items-center gap-2 transition"
                    >
                        <FaPlus />
                        {t('studentSubjectsPage.empty.action')}
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                    {studentSubjects.map((subject) => (
                        <div
                            key={subject.id}
                            className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-100"
                        >
                            <div className="relative h-48 bg-gradient-to-br from-blue-400 to-purple-500">
                                {subject.image && (
                                    <img
                                        src={subject.image}
                                        alt={subject.name_ar}
                                        className="w-full h-full object-cover"
                                    />
                                )}
                                <div className="absolute inset-0 bg-black/20"></div>
                                <div className="absolute bottom-4 right-4">
                                    <button
                                        onClick={() => handleRemoveSubject(subject)}
                                        className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg transition"
                                        title={t('studentSubjectsPage.deleteSubject')}
                                    >
                                        <FaTrash className="text-sm" />
                                    </button>
                                </div>
                            </div>

                            <div className="p-6">
                                <h3 className="text-xl font-bold text-gray-900 mb-2">
                                    {subject.name_ar}
                                </h3>
                                {subject.name_en && (
                                    <p className="text-sm text-gray-500 mb-3">{subject.name_en}</p>
                                )}
                                {subject.description_ar && (
                                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                                        {subject.description_ar}
                                    </p>
                                )}
                                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                                    <div className="flex items-center gap-2 text-gray-600">
                                        <FaUsers className="text-sm" />
                                        <span className="text-sm font-medium">
                                            {t('studentSubjectsPage.teacherCount', { count: subject.teacher_count || 0 })}
                                        </span>
                                    </div>
                                    <Link
                                        href={`/teachers?subject=${encodeURIComponent(subject.name_ar)}`}
                                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                                    >
                                        {t('studentSubjectsPage.viewTeachers')}
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                        {/* Modal Header */}
                        <div className="bg-gradient-to-r from-yellow-400 to-yellow-500 p-6 flex items-center justify-between">
                            <h3 className="text-2xl font-bold text-white">{t('studentSubjectsPage.addModal.title')}</h3>
                            <button
                                onClick={() => {
                                    setShowAddModal(false);
                                    setSearchTerm('');
                                }}
                                className="text-white hover:text-gray-100 transition"
                            >
                                <FaTimes className="text-xl" />
                            </button>
                        </div>

                        <div className="p-4 border-b border-gray-200">
                            <div className="relative">
                                <FaSearch className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder={t('studentSubjectsPage.addModal.searchPlaceholder')}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full ps-12 pe-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4">
                            {availableSubjects.length === 0 ? (
                                <div className="text-center py-12">
                                    <FaBook className="mx-auto text-4xl mb-4 text-gray-300" />
                                    <p className="text-gray-500">
                                        {searchTerm ? t('common.noResults') : t('studentSubjectsPage.addModal.noAvailableSubjects')}
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {availableSubjects.map((subject) => (
                                        <div
                                            key={subject.id}
                                            className="border border-gray-200 rounded-lg p-4 hover:border-yellow-400 hover:shadow-md transition cursor-pointer"
                                            onClick={() => handleAddSubject(subject.id)}
                                        >
                                            <div className="flex items-start gap-3">
                                                {subject.image && (
                                                    <img
                                                        src={subject.image}
                                                        alt={subject.name_ar}
                                                        className="w-16 h-16 rounded-lg object-cover"
                                                    />
                                                )}
                                                <div className="flex-1">
                                                    <h4 className="font-bold text-gray-900 mb-1">
                                                        {subject.name_ar}
                                                    </h4>
                                                    {subject.description_ar && (
                                                        <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                                                            {subject.description_ar}
                                                        </p>
                                                    )}
                                                    <div className="flex items-center gap-4 text-xs text-gray-500">
                                                        <span className="flex items-center gap-1">
                                                            <FaUsers />
                                                            {t('studentSubjectsPage.teacherCount', { count: subject.teacher_count || 0 })}
                                                        </span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleAddSubject(subject.id);
                                                    }}
                                                    className="bg-yellow-500 hover:bg-yellow-600 text-white p-2 rounded-full transition"
                                                    title={t('common.add')}
                                                >
                                                    <FaPlus />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showDeleteConfirm && subjectToDelete && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                        <div className="p-6">
                            <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full">
                                <FaTrash className="text-2xl text-red-600" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 text-center mb-2">{t('studentSubjectsPage.deleteConfirm.title')}</h2>
                            <p className="text-gray-600 text-center mb-6">
                                {t('studentSubjectsPage.deleteConfirm.message', { name: subjectToDelete.name_ar })}
                            </p>
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={handleDeleteConfirm}
                                    className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-lg transition"
                                >
                                    {t('common.delete')}
                                </button>
                                <button
                                    onClick={() => {
                                        setShowDeleteConfirm(false);
                                        setSubjectToDelete(null);
                                    }}
                                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-3 rounded-lg transition"
                                >
                                    {t('common.cancel')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Academic Info Modal (Grade & Section) */}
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
                                {(grades || []).map((g) => (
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
        </StudentLayout>
    );
}
