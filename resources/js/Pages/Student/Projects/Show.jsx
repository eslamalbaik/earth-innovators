import { Head, Link, useForm, router } from '@inertiajs/react';
import ProjectVideoGallery from '@/Components/Projects/ProjectVideoGallery';
import MobileAppLayout from '@/Layouts/MobileAppLayout';
import MobileTopBar from '@/Components/Mobile/MobileTopBar';
import MobileBottomNav from '@/Components/Mobile/MobileBottomNav';
import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { toHijriDate, toGregorianDate } from '@/utils/dateUtils';
import { useToast } from '@/Contexts/ToastContext';
import { useTranslation } from '@/i18n';
import {
    FaArrowLeft,
    FaUpload,
    FaCloudUploadAlt,
    FaTrash,
    FaFile,
    FaSpinner,
    FaComment,
    FaReply,
    FaEdit,
    FaTimes,
    FaUser,
    FaCalendar,
    FaEye,
    FaStar,
    FaAward,
    FaSchool,
    FaCheckCircle
} from 'react-icons/fa';
import TextInput from '../../../Components/TextInput';
import InputLabel from '../../../Components/InputLabel';
import InputError from '../../../Components/InputError';
import PrimaryButton from '../../../Components/PrimaryButton';
import AiDisclosureBadge from '@/Components/Innovation/AiDisclosureBadge';
import AgentAttribution from '@/Components/Innovation/AgentAttribution';

export default function StudentProjectShow({ auth, project, existingSubmission, initialTab = 'details', backTo = '/student/projects' }) {
    const { t, language } = useTranslation();
    const displayTitle = language === 'ar' ? (project.title_ar || project.title) : (project.title || project.title_ar);
    const displayDescription = language === 'ar' ? (project.description_ar || project.description) : (project.description || project.description_ar);
    const [activeTab, setActiveTab] = useState(initialTab); // 'details', 'submit', 'comments'
    const [fileList, setFileList] = useState([]);
    const [dragActive, setDragActive] = useState(false);
    const [replyingTo, setReplyingTo] = useState(null);
    const [commentText, setCommentText] = useState('');
    const [commentParentId, setCommentParentId] = useState(null);
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const fileInputRef = useRef(null);
    const commentTextareaRef = useRef(null);
    const { showSuccess, showError } = useToast();
    const attachmentsTitle = language === 'ar' ? 'الملفات المرفقة' : 'Attached files';
    const fileLabel = language === 'ar' ? 'ملف' : 'File';


    const submissionForm = useForm({
        files: [],
        comment: existingSubmission?.comment ?? '',
    });

    const canEditSubmission = !existingSubmission || existingSubmission.status === 'submitted';

    useEffect(() => {
        submissionForm.setData('comment', existingSubmission?.comment ?? '');
    }, [existingSubmission?.id, existingSubmission?.comment]);

    useEffect(() => {
        setActiveTab(initialTab);
    }, [initialTab]);

    const handleFiles = (files) => {
        if (!canEditSubmission) {
            return;
        }
        const fileArray = Array.from(files);
        const validFiles = fileArray.filter(file => {
            const maxSize = 10 * 1024 * 1024; // 10 MB
            const validTypes = [
                'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
                'video/mp4', 'video/avi', 'video/mov',
                'application/pdf', 'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'application/zip', 'application/x-rar-compressed'
            ];

            if (file.size > maxSize) {
                alert(t('studentProjectShowPage.errors.fileTooLarge', { name: file.name, maxMb: 10 }));
                return false;
            }

            if (!validTypes.includes(file.type)) {
                alert(t('studentProjectShowPage.errors.fileTypeNotSupported', { name: file.name }));
                return false;
            }

            return true;
        });

        setFileList(prev => [...prev, ...validFiles.map(file => ({
            file,
            id: Date.now() + Math.random(),
            name: file.name,
            size: file.size,
            type: file.type,
        }))]);

        const currentFiles = submissionForm.data.files || [];
        submissionForm.setData('files', [...currentFiles, ...validFiles]);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
        }
    };

    const removeFile = (fileId) => {
        setFileList(prev => {
            const filtered = prev.filter(f => f.id !== fileId);
            const filesToKeep = filtered.map(f => f.file);
            submissionForm.setData('files', filesToKeep);
            return filtered;
        });
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    };

    const submitProject = (e) => {
        e.preventDefault();
        if (!canEditSubmission) {
            showError(t('studentProjectShowPage.messages.cannotEditAfterReview'), {
                title: t('common.error'),
            });
            return;
        }

        const isUpdate = Boolean(existingSubmission);

        const onSuccess = () => {
            setFileList([]);
            submissionForm.setData('files', []);
            showSuccess(
                isUpdate
                    ? t('studentProjectShowPage.toasts.updateSuccess')
                    : t('studentProjectShowPage.toasts.submitSuccess'),
                {
                    title: t('common.success'),
                    autoDismiss: 5000,
                }
            );
            setActiveTab('details');
            router.reload({
                preserveScroll: true,
                onFinish: () => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                },
            });
        };

        const onError = (errs) => {
            if (!errs) return;
            const bag = errs.error;
            if (bag) {
                const msg = Array.isArray(bag) ? bag[0] : bag;
                showError(msg, { title: t('common.error') });
                return;
            }
            const firstKey = Object.keys(errs)[0];
            if (firstKey && errs[firstKey]) {
                const v = errs[firstKey];
                const msg = Array.isArray(v) ? v[0] : v;
                showError(msg, { title: t('common.error') });
            }
        };

        if (existingSubmission) {
            // POST + multipart: طلب PUT الصريح لا يملأ $_FILES في PHP؛ المسار يقبل post|put
            submissionForm.post(`/project-submissions/${existingSubmission.id}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess,
                onError,
            });
        } else {
            submissionForm.post(`/projects/${project.id}/submissions`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess,
                onError,
            });
        }
    };

    const submitComment = (e) => {
        e.preventDefault();
        if (!commentText.trim() || isSubmittingComment) return;

        setIsSubmittingComment(true);
        router.post(`/projects/${project.id}/comments`, {
            comment: commentText,
            parent_id: commentParentId,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setCommentText('');
                setCommentParentId(null);
                setReplyingTo(null);
                setIsSubmittingComment(false);
                router.reload({ only: ['project'] });
            },
            onError: () => {
                setIsSubmittingComment(false);
            },
        });
    };

    const handleCommentChange = (e) => {
        setCommentText(e.target.value);
    };

    const startReply = (commentId) => {
        setReplyingTo(commentId);
        setCommentParentId(commentId);
        setCommentText('');
        setActiveTab('comments');
        // Focus the textarea after a short delay to ensure it's rendered
        setTimeout(() => {
            commentTextareaRef.current?.focus();
        }, 100);
    };

    const projectImages = Array.isArray(project.images) ? project.images.filter(Boolean) : [];
    const [activeImage, setActiveImage] = useState(0);

    const ProjectContent = () => (
        <div className="space-y-4">
            {/* Header */}
            <div className="mb-4">
                {projectImages.length > 0 && (
                    <div className="mb-3">
                        <div className="w-full aspect-video overflow-hidden rounded-2xl border border-gray-100 bg-gray-100">
                            <img
                                src={projectImages[activeImage]}
                                alt={displayTitle}
                                className="h-full w-full object-cover"
                                loading="lazy"
                            />
                        </div>
                        {projectImages.length > 1 && (
                            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                {projectImages.map((src, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setActiveImage(idx)}
                                        className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${idx === activeImage ? 'border-[#A3C042]' : 'border-transparent opacity-70'
                                            }`}
                                    >
                                        <img src={src} alt={`${displayTitle} ${idx + 1}`} className="h-full w-full object-cover" loading="lazy" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                <ProjectVideoGallery
                    project={project}
                    className="mb-3"
                    titleClassName="mb-2 flex items-center gap-2 text-sm font-bold text-gray-800"
                />
                <div className="flex items-start justify-between gap-2 mb-2">
                    <h1 className="text-lg font-extrabold text-gray-900">{displayTitle}</h1>
                    {project.is_ai_generated && (
                        <div className="flex flex-wrap items-center gap-2">
                            <AiDisclosureBadge />
                            <AgentAttribution agentKey="content_generation" />
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                        {t('common.approved')}
                    </span>
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-semibold rounded-full">
                        {t(`common.categories.${project.category || 'other'}`)}
                    </span>
                    <div className="flex items-center gap-1 text-gray-600 text-xs">
                        <FaEye />
                        <span>{project.views || 0}</span>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide border-b border-gray-200">
                <button
                    onClick={() => setActiveTab('details')}
                    className={`whitespace-nowrap px-4 py-2 text-sm font-bold border-b-2 transition ${activeTab === 'details'
                        ? 'border-[#A3C042] text-[#A3C042]'
                        : 'border-transparent text-gray-600'
                        }`}
                >
                    {t('studentProjectShowPage.tabs.details')}
                </button>
                <button
                    onClick={() => setActiveTab('submit')}
                    className={`whitespace-nowrap px-4 py-2 text-sm font-bold border-b-2 transition ${activeTab === 'submit'
                        ? 'border-[#A3C042] text-[#A3C042]'
                        : 'border-transparent text-gray-600'
                        }`}
                >
                    {existingSubmission ? t('studentProjectShowPage.tabs.updateSubmission') : t('studentProjectShowPage.tabs.submit')}
                </button>
                <button
                    onClick={() => setActiveTab('comments')}
                    className={`whitespace-nowrap px-4 py-2 text-sm font-bold border-b-2 transition ${activeTab === 'comments'
                        ? 'border-[#A3C042] text-[#A3C042]'
                        : 'border-transparent text-gray-600'
                        }`}
                >
                    {t('studentProjectShowPage.tabs.comments', { count: project.comments?.length || 0 })}
                </button>
            </div>

            {/* Details Tab */}
            {activeTab === 'details' && (
                <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-gray-100 p-4">
                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line mb-4">
                            {displayDescription}
                        </p>

                        {/* Project Info */}
                        <div className="space-y-3 pt-4 border-t border-gray-200">
                            {/* عرض المعلم فقط إذا لم يكن المشروع من الإدارة */}
                            {project.teacher && project.user?.role !== 'admin' && (
                                <div className="flex items-center gap-2">
                                    <p className="text-xs text-gray-600">{t('studentProjectShowPage.labels.teacher')}:</p>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {project.teacher.name || project.user?.name || t('common.notAvailable')}
                                    </p>
                                </div>
                            )}
                            {/* عرض المدرسة أو الإدارة */}
                            {project.school ? (
                                <div className="flex items-center gap-2">
                                    <FaSchool className="text-green-600 text-sm" />
                                    <p className="text-xs text-gray-600">{t('studentProjectShowPage.labels.school')}:</p>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {project.school.name}
                                    </p>
                                </div>
                            ) : project.user?.role === 'admin' ? (
                                <div className="flex items-center gap-2">
                                    <FaSchool className="text-purple-600 text-sm" />
                                    <p className="text-sm font-semibold text-gray-900">
                                        {t('studentProjectShowPage.fromAdmin')}
                                    </p>
                                </div>
                            ) : null}
                            {project.approved_at && (
                                <div className="flex items-center gap-2">
                                    <FaCalendar className="text-gray-400 text-sm" />
                                    <p className="text-xs text-gray-600">{t('studentProjectShowPage.labels.approvedAt')}:</p>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {toHijriDate(project.approved_at)}
                                    </p>
                                </div>
                            )}
                        </div>

                    </div>

                    {/* Existing Submission */}
                    {existingSubmission && (
                        <div className="space-y-4">
                            <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-sm font-bold text-green-900 flex items-center gap-2">
                                        <FaCheckCircle className="text-green-600" />
                                        {t('studentProjectShowPage.submission.submittedTitle')}
                                    </h3>
                                    {/* إخفاء زر التعديل إذا تم تقييم المشروع */}
                                    {!existingSubmission.reviewed_at && existingSubmission.status === 'submitted' && (
                                        <button
                                            onClick={() => setActiveTab('submit')}
                                            className="px-3 py-1.5 bg-[#A3C042] text-white rounded-xl hover:bg-[#8CA635] transition text-xs font-semibold"
                                        >
                                            {t('common.edit')}
                                        </button>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <p className="text-sm text-green-800">
                                        {t('common.status')}: <span className="font-bold text-green-900">
                                            {t(`studentProjectShowPage.submission.status.${existingSubmission.status || 'unknown'}`)}
                                        </span>
                                    </p>
                                    {(existingSubmission.submitted_at || existingSubmission.created_at) && (
                                        <p className="text-xs text-green-700">
                                            {t('studentProjectShowPage.submission.submittedAt')}: {toGregorianDate(existingSubmission.submitted_at || existingSubmission.created_at)}
                                        </p>
                                    )}
                                    {existingSubmission.comment && (
                                        <div className="mt-2">
                                            <p className="text-sm font-medium text-green-900 mb-1">{t('studentProjectShowPage.submission.yourComment')}:</p>
                                            <p className="text-sm text-green-800 bg-white p-2 rounded border border-green-200">{existingSubmission.comment}</p>
                                        </div>
                                    )}
                                    {existingSubmission.file_urls?.length > 0 && (
                                        <div className="mt-3">
                                            <p className="text-sm font-medium text-green-900 mb-2">{attachmentsTitle}:</p>
                                            <div className="space-y-2">
                                                {existingSubmission.file_urls.map((fileUrl, index) => {
                                                    const fileName = existingSubmission.files?.[index]
                                                        ? existingSubmission.files[index].split('/').pop()
                                                        : `${fileLabel} ${index + 1}`;

                                                    return (
                                                        <a
                                                            key={`${fileUrl}-${index}`}
                                                            href={fileUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-2 rounded-xl border border-green-200 bg-white px-3 py-2 text-sm text-green-800 transition hover:bg-green-100"
                                                        >
                                                            <FaFile className="text-green-600" />
                                                            <span className="truncate">{fileName}</span>
                                                        </a>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Evaluation Display */}
                            {(existingSubmission.rating || existingSubmission.feedback || (existingSubmission.badges && existingSubmission.badges.length > 0)) && (
                                <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-4">
                                    <h3 className="text-base font-bold text-green-900 mb-4 flex items-center gap-2">
                                        <span>✨</span>
                                        <span>{t('studentProjectShowPage.evaluation.title')}</span>
                                    </h3>

                                    {/* Rating */}
                                    {existingSubmission.rating && (
                                        <div className="mb-4">
                                            <p className="text-sm font-medium text-green-800 mb-2">{t('studentProjectShowPage.evaluation.rating')}:</p>
                                            <div className="flex items-center gap-2" dir="ltr">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <span
                                                        key={star}
                                                        className={`text-2xl ${star <= existingSubmission.rating
                                                            ? 'text-yellow-400'
                                                            : 'text-gray-300'
                                                            }`}
                                                    >
                                                        ★
                                                    </span>
                                                ))}
                                                <span className="ms-2 text-lg font-bold text-green-900">
                                                    ({existingSubmission.rating}/5)
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Feedback */}
                                    {existingSubmission.feedback && (
                                        <div className="mb-4">
                                            <p className="text-sm font-medium text-green-800 mb-2">{t('studentProjectShowPage.evaluation.teacherNotes')}:</p>
                                            <div className="p-3 bg-white rounded border border-green-200">
                                                <p className="text-sm text-green-900 whitespace-pre-line">{existingSubmission.feedback}</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Badges */}
                                    {existingSubmission.badges && existingSubmission.badges.length > 0 && (
                                        <div>
                                            <p className="text-sm font-medium text-green-800 mb-2">{t('studentProjectShowPage.evaluation.awardedBadges')}:</p>
                                            <div className="flex flex-wrap gap-2">
                                                {existingSubmission.badges.map((badgeId, index) => {
                                                    const badge = existingSubmission.badges_data?.find(b => b.id === badgeId);
                                                    return (
                                                        <span
                                                            key={index}
                                                            className="inline-flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-800 text-sm font-medium rounded-full border border-yellow-300"
                                                        >
                                                            {badge?.icon ? <span>{badge.icon}</span> : <FaAward />}
                                                            <span>{badge?.name_ar || badge?.name || t('studentProjectShowPage.evaluation.badgeFallback', { id: badgeId })}</span>
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {existingSubmission.reviewed_at && (
                                        <p className="text-xs text-green-700 mt-4">
                                            {t('studentProjectShowPage.evaluation.reviewedAt')}: {toGregorianDate(existingSubmission.reviewed_at)}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Performance indicator explanations, released by the teacher */}
                            {existingSubmission.ai_rubric_evaluation?.criteria?.length > 0 && (
                                <div className="mt-4 bg-white border-2 border-indigo-100 rounded-2xl p-4">
                                    <h3 className="text-base font-bold text-gray-900 mb-1">
                                        {t('studentProjectShowPage.rubricEvaluation.title')}
                                    </h3>
                                    <p className="text-xs text-gray-500 mb-3">
                                        {language === 'ar'
                                            ? existingSubmission.ai_rubric_evaluation.rubric_name_ar
                                            : existingSubmission.ai_rubric_evaluation.rubric_name}
                                    </p>

                                    <div className="space-y-3">
                                        {existingSubmission.ai_rubric_evaluation.criteria.map((c) => {
                                            const name = language === 'ar' ? c.name_ar : c.name;
                                            const levelName = language === 'ar' ? c.level_name_ar : c.level_name;
                                            const nextLevelName = language === 'ar' ? c.next_level_name_ar : c.next_level_name;
                                            const text = language === 'ar' ? c.explanation_ar : c.explanation;

                                            return (
                                                <div key={c.criterion_id} className="border border-gray-200 rounded-xl p-3">
                                                    <div className="flex items-center justify-between flex-wrap gap-1 mb-1">
                                                        <div className="text-sm font-bold text-gray-900">{name}</div>
                                                        <div className="text-xs font-semibold text-gray-600">
                                                            {levelName} — {c.score}/{c.max_score}
                                                        </div>
                                                    </div>
                                                    {nextLevelName && (
                                                        <div className="text-[11px] text-gray-500 mb-2">
                                                            {t('studentProjectShowPage.rubricEvaluation.nextLevel', { level: nextLevelName })}
                                                        </div>
                                                    )}
                                                    <p className="text-sm text-gray-700 whitespace-pre-line mb-2">{text}</p>
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <AiDisclosureBadge />
                                                        <AgentAttribution agentKey="rubric_evaluation" />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Submit Tab */}
            {activeTab === 'submit' && (
                <div className="bg-white rounded-2xl border border-gray-100 p-4">
                    {!canEditSubmission && (
                        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                            {t('studentProjectShowPage.messages.cannotEditAfterReview')}
                        </div>
                    )}
                    <form onSubmit={submitProject}>
                        <div className="mb-4">
                            <InputLabel htmlFor="comment" value={t('studentProjectShowPage.form.commentLabel')} className="text-sm" />
                            <textarea
                                id="comment"
                                value={submissionForm.data.comment}
                                onChange={(e) => submissionForm.setData('comment', e.target.value)}
                                rows={4}
                                disabled={!canEditSubmission}
                                className="block w-full mt-2 rounded-xl border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring-[#A3C042] text-sm disabled:cursor-not-allowed disabled:opacity-60"
                                placeholder={t('studentProjectShowPage.form.commentPlaceholder')}
                            />
                            <InputError message={submissionForm.errors.comment} />
                        </div>

                        <div className="mb-4">
                            <InputLabel value={t('studentProjectShowPage.form.filesLabel')} className="text-sm" />
                            <div
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={canEditSubmission ? handleDrop : undefined}
                                className={`border-2 border-dashed rounded-2xl p-6 text-center transition ${!canEditSubmission
                                    ? 'cursor-not-allowed border-gray-200 bg-gray-100 opacity-70'
                                    : dragActive
                                        ? 'border-[#A3C042] bg-green-50'
                                        : 'border-gray-300'
                                    }`}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    onChange={(e) => e.target.files && handleFiles(e.target.files)}
                                    accept="image/*,video/*,.pdf,.doc,.docx,.zip,.rar"
                                    className="hidden"
                                    disabled={!canEditSubmission}
                                />
                                <FaCloudUploadAlt className="mx-auto text-3xl text-gray-400 mb-3" />
                                <p className="text-sm text-gray-700 mb-2">
                                    {t('studentProjectShowPage.dropzone.title')}
                                </p>
                                <p className="text-xs text-gray-500 mb-3">
                                    {t('studentProjectShowPage.dropzone.hint', { maxMb: 10 })}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => canEditSubmission && fileInputRef.current?.click()}
                                    disabled={!canEditSubmission}
                                    className="px-4 py-2 bg-[#A3C042] text-white rounded-xl hover:bg-[#8CA635] transition text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {t('studentProjectShowPage.actions.chooseFiles')}
                                </button>
                            </div>
                            <InputError message={submissionForm.errors.files} />

                            {fileList.length > 0 && (
                                <div className="mt-3 space-y-2">
                                    {fileList.map((fileItem) => (
                                        <div
                                            key={fileItem.id}
                                            className="flex items-center justify-between p-2 bg-gray-50 rounded-xl border border-gray-200"
                                        >
                                            <div className="flex items-center gap-2">
                                                <FaFile className="text-gray-400 text-sm" />
                                                <div>
                                                    <p className="text-xs font-medium text-gray-900">{fileItem.name}</p>
                                                    <p className="text-[10px] text-gray-500">{formatFileSize(fileItem.size)}</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeFile(fileItem.id)}
                                                className="text-red-500 hover:text-red-700"
                                            >
                                                <FaTrash className="text-xs" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end">
                            <PrimaryButton
                                type="submit"
                                disabled={submissionForm.processing || !canEditSubmission}
                                className="bg-[#A3C042] hover:bg-[#8CA635] text-sm"
                            >
                                {submissionForm.processing ? (
                                    <>
                                        <FaSpinner className="animate-spin me-2" />
                                        {t('studentProjectShowPage.actions.submitting')}
                                    </>
                                ) : (
                                    <>
                                        <FaUpload className="me-2" />
                                        {existingSubmission ? t('studentProjectShowPage.actions.updateSubmission') : t('studentProjectShowPage.actions.submitProject')}
                                    </>
                                )}
                            </PrimaryButton>
                        </div>
                    </form>
                </div>
            )}

            {/* Comments Tab */}
            {activeTab === 'comments' && (
                <div className="space-y-4">
                    {/* Add Comment Form */}
                    <div className="bg-white rounded-2xl border border-gray-100 p-4">
                        <h3 className="text-sm font-bold text-gray-900 mb-3">
                            {replyingTo ? t('studentProjectShowPage.comments.replyTitle') : t('studentProjectShowPage.comments.addTitle')}
                        </h3>
                        <form onSubmit={submitComment}>
                            <div className="mb-3">
                                <textarea
                                    id="comment-textarea"
                                    ref={commentTextareaRef}
                                    value={commentText}
                                    onChange={handleCommentChange}
                                    rows={4}
                                    className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring-[#A3C042] text-sm"
                                    placeholder={t('studentProjectShowPage.comments.placeholder')}
                                    required
                                    autoComplete="off"
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setReplyingTo(null);
                                        setCommentText('');
                                        setCommentParentId(null);
                                    }}
                                    className="text-sm text-gray-600 hover:text-gray-900"
                                >
                                    {t('common.cancel')}
                                </button>
                                <PrimaryButton
                                    type="submit"
                                    disabled={isSubmittingComment || !commentText.trim()}
                                    className="bg-[#A3C042] hover:bg-[#8CA635] text-sm"
                                >
                                    {isSubmittingComment ? (
                                        <>
                                            <FaSpinner className="animate-spin me-2" />
                                            {t('studentProjectShowPage.comments.sending')}
                                        </>
                                    ) : (
                                        <>
                                            <FaComment className="me-2" />
                                            {replyingTo ? t('studentProjectShowPage.comments.sendReply') : t('studentProjectShowPage.comments.sendComment')}
                                        </>
                                    )}
                                </PrimaryButton>
                            </div>
                        </form>
                    </div>

                    {/* Comments List */}
                    <div className="space-y-3">
                        {project.comments && project.comments.length > 0 ? (
                            project.comments.map((comment) => (
                                <div key={comment.id} className="bg-white rounded-2xl border border-gray-100 p-4">
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                                <FaUser className="text-blue-600 text-xs" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold text-gray-900">
                                                    {comment.user?.name || t('common.user')}
                                                </p>
                                                <p className="text-[10px] text-gray-500">
                                                    {toHijriDate(comment.created_at)}
                                                </p>
                                            </div>
                                        </div>
                                        {comment.user_id === auth.user.id && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (comment.id == null) return;
                                                    router.delete(`/project-comments/${comment.id}`, {
                                                        preserveScroll: true,
                                                    });
                                                }}
                                                className="text-red-500 hover:text-red-700"
                                                aria-label={t('studentProjectShowPage.comments.deleteComment')}
                                            >
                                                <FaTimes className="text-xs" />
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-700 mb-2">{comment.comment}</p>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => startReply(comment.id)}
                                            className="text-[#A3C042] hover:text-[#8CA635] text-xs flex items-center gap-1"
                                        >
                                            <FaReply />
                                            {t('studentProjectShowPage.comments.replyAction')}
                                        </button>
                                    </div>

                                    {/* Replies */}
                                    {comment.replies && comment.replies.length > 0 && (
                                        <div className="mt-3 ps-4 border-r-2 border-gray-200 space-y-3">
                                            {comment.replies.map((reply) => (
                                                <div key={reply.id} className="flex items-start gap-2">
                                                    <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center">
                                                        <FaUser className="text-gray-600 text-[10px]" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <p className="text-xs font-semibold text-gray-900">
                                                                {reply.user?.name || t('common.user')}
                                                            </p>
                                                            {reply.user_id === auth.user.id && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        if (reply.id == null) return;
                                                                        router.delete(`/project-comments/${reply.id}`, {
                                                                            preserveScroll: true,
                                                                        });
                                                                    }}
                                                                    className="text-red-500 hover:text-red-700"
                                                                    aria-label={t('studentProjectShowPage.comments.deleteReply')}
                                                                >
                                                                    <FaTimes className="text-[10px]" />
                                                                </button>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-gray-700">{reply.comment}</p>
                                                        <p className="text-[10px] text-gray-500 mt-1">
                                                            {toHijriDate(reply.created_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
                                <FaComment className="mx-auto text-3xl text-gray-300 mb-3" />
                                <p className="text-sm text-gray-500">{t('studentProjectShowPage.comments.empty')}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-gray-50">
            <Head title={displayTitle} />

            {/* Mobile View */}
            <div className="block md:hidden">
                <MobileAppLayout
                    auth={auth}
                    title={displayTitle}
                    activeNav="projects"
                    unreadCount={auth?.unreadCount || 0}
                    onNotifications={() => router.visit('/notifications')}
                    onBack={() => router.visit(backTo)}
                >
                    {ProjectContent()}
                </MobileAppLayout>
            </div>

            {/* Desktop View */}
            <div className="hidden md:block">
                <MobileTopBar
                    title={displayTitle}
                    unreadCount={auth?.unreadCount || 0}
                    onNotifications={() => router.visit('/notifications')}
                    onBack={() => router.visit(backTo)}
                    auth={auth}
                />
                <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-4">
                    <div className="mx-auto w-full max-w-3xl">
                        {ProjectContent()}
                    </div>
                </main>
                <MobileBottomNav active="projects" role={auth?.user?.role} isAuthed={!!auth?.user} user={auth?.user} />
            </div>
        </div>
    );
}
