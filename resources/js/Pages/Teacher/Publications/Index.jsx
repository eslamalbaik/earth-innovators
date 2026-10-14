import DashboardLayout from '../../../Layouts/DashboardLayout';
import { Head, Link } from '@inertiajs/react';
import React from 'react';
import { FaBook, FaPlus, FaEye, FaClock, FaCheckCircle, FaTimesCircle, FaEdit, FaNewspaper, FaFileAlt } from 'react-icons/fa';
import { useTranslation } from '@/i18n';
import { toHijriDate } from '@/utils/dateUtils';
import { sanitizePaginationLabel } from '@/utils/sanitizeHtml';

export default function TeacherPublications({ publications, auth }) {
    const { t, language } = useTranslation();
    const [activeTab, setActiveTab] = React.useState('all');

    const statusLabels = {
        pending: { label: t('teacherPublicationsPage.statuses.pending'), color: 'bg-yellow-100 text-yellow-700 border-yellow-300', icon: FaClock },
        approved: { label: t('teacherPublicationsPage.statuses.approved'), color: 'bg-green-100 text-green-700 border-green-300', icon: FaCheckCircle },
        rejected: { label: t('teacherPublicationsPage.statuses.rejected'), color: 'bg-red-100 text-red-700 border-red-300', icon: FaTimesCircle },
    };

    const getPublicationTitle = (publication) => (
        language === 'ar'
            ? (publication.title_ar || publication.title)
            : (publication.title || publication.title_ar)
    );

    const formatDate = (value) => {
        if (!value) return '-';

        if (language === 'ar') {
            return toHijriDate(value, false, language);
        }

        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        }).format(new Date(value));
    };

    const getTypeLabel = (type) => {
        const key = `teacherPublicationsPage.types.${type}`;
        const translated = t(key);
        return translated === key ? type : translated;
    };

    return (
        <DashboardLayout header={t('teacherPublicationsPage.title')}>
            <Head title={t('teacherPublicationsPage.pageTitle', { appName: t('common.appName') })} />

            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">{t('teacherPublicationsPage.subtitle')}</h2>
                <Link
                    href="/teacher/publications/create"
                    className="bg-[#A3C042] text-white px-6 py-3 rounded-lg font-semibold transition duration-300 flex items-center gap-2 shadow-md hover:shadow-xl"
                >
                    <FaPlus />
                    {t('teacherPublicationsPage.createAction')}
                </Link>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-[#A3C042]/10 to-legacy-blue/10">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <FaBook className="text-[#A3C042]" />
                        {t('teacherPublicationsPage.listTitle', { count: publications?.total || 0 })}
                    </h3>
                </div>
                
                <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2 overflow-x-auto no-scrollbar bg-gray-50/50">
                    {[
                        { id: 'all', label: t('common.all'), icon: <FaBook /> },
                        { id: 'magazine', label: t('teacherPublicationsPage.types.magazine'), icon: <FaNewspaper /> },
                        { id: 'booklet', label: t('teacherPublicationsPage.types.booklet'), icon: <FaBook /> },
                        { id: 'report', label: t('teacherPublicationsPage.types.report'), icon: <FaFileAlt /> },
                        { id: 'article', label: t('teacherPublicationsPage.types.article'), icon: <FaFileAlt /> },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                                activeTab === tab.id
                                    ? 'bg-[#A3C042] text-white shadow-sm'
                                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            {tab.icon}
                            {tab.label}
                            <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] ${
                                activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                            }`}>
                                {tab.id === 'all' 
                                    ? publications.data.length 
                                    : publications.data.filter(p => p.type === tab.id).length
                                }
                            </span>
                        </button>
                    ))}
                </div>

                <div className="p-6">
                    {publications.data && publications.data.length > 0 ? (
                        <div className="space-y-4">
                            {publications.data
                                .filter(p => activeTab === 'all' || p.type === activeTab)
                                .map((publication) => {
                                const StatusIcon = statusLabels[publication.status]?.icon || FaClock;
                                return (
                                    <div key={publication.id} className="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-3">
                                                    <h4 className="text-xl font-bold text-gray-900">{getPublicationTitle(publication)}</h4>
                                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusLabels[publication.status]?.color || statusLabels.pending.color}`}>
                                                        <StatusIcon className="inline text-xs ms-1" />
                                                        {statusLabels[publication.status]?.label || t('teacherPublicationsPage.statuses.pending')}
                                                    </span>
                                                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-300">
                                                        {getTypeLabel(publication.type)}
                                                    </span>
                                                </div>
                                                {publication.description && (
                                                    <p className="text-gray-700 mb-3 line-clamp-2">{publication.description}</p>
                                                )}
                                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                                    {publication.school && (
                                                        <>
                                                            <span><strong>{t('teacherPublicationsPage.schoolLabel')}:</strong> {publication.school.name}</span>
                                                            <span>•</span>
                                                        </>
                                                    )}
                                                    <span>{t('teacherPublicationsPage.submittedAtLabel')}: {formatDate(publication.created_at)}</span>
                                                    {publication.approved_at && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{t('teacherPublicationsPage.approvalDateLabel')}: {formatDate(publication.approved_at)}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 ms-6">
                                                <Link
                                                    href={`/teacher/publications/${publication.id}`}
                                                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition flex items-center gap-2"
                                                >
                                                    <FaEye />
                                                    {t('teacherPublicationsPage.viewAction')}
                                                </Link>
                                                {publication.status === 'pending' && (
                                                    <Link
                                                        href={`/teacher/publications/${publication.id}/edit`}
                                                        className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-4 py-2 rounded-lg font-medium transition flex items-center gap-2"
                                                    >
                                                        <FaEdit />
                                                        {t('teacherPublicationsPage.editAction')}
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <FaBook className="text-6xl text-gray-300 mx-auto mb-4" />
                            <p className="text-gray-600 text-lg mb-4">{t('teacherPublicationsPage.empty')}</p>
                            <Link
                                href="/teacher/publications/create"
                                className="inline-block bg-[#A3C042] text-white px-6 py-3 rounded-lg font-semibold transition"
                            >
                                <FaPlus className="inline me-2" />
                                {t('teacherPublicationsPage.createAction')}
                            </Link>
                        </div>
                    )}

                    {publications.links && publications.links.length > 3 && (
                        <div className="mt-6 flex justify-center">
                            <div className="flex gap-2">
                                {publications.links.map((link, index) => (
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
