import DashboardLayout from '../../../Layouts/DashboardLayout';
import { Head, useForm, router, Link } from '@inertiajs/react';
import { useState, useRef, useEffect } from 'react';
import { FaArrowLeft, FaUpload, FaCloudUploadAlt, FaFile, FaSpinner, FaTrash, FaImage } from 'react-icons/fa';
import TextInput from '../../../Components/TextInput';
import InputLabel from '../../../Components/InputLabel';
import InputError from '../../../Components/InputError';
import PrimaryButton from '../../../Components/PrimaryButton';
import { getProjectFileUrl, getProjectImageUrl } from '@/utils/imageUtils';
import { useTranslation } from '@/i18n';
import ProjectMediaUploader from '@/Components/Projects/ProjectMediaUploader';
import { firstMediaError, getProjectDocumentFiles, getProjectMediaList } from '@/utils/projectMedia';

export default function EditProject({ auth, project, school, schools = [], rubrics = [] }) {
    const { t, language } = useTranslation();
    const { data, setData, put, processing, errors } = useForm({
        title: project?.title || '',
        title_ar: project?.title_ar || '',
        description: project?.description || '',
        description_ar: project?.description_ar || '',
        category: project?.category || 'other',
        school_id: project?.school_id || school?.id || null,
        rubric_id: project?.rubric_id || '',
        thumbnail: null,
        files: [],
        remove_files: [],
        media: [],
        media_links: [],
        remove_media: [],
    });

    const [fileList, setFileList] = useState([]);
    // المستندات فقط؛ الصور والفيديوهات تُدار في قسم الوسائط
    const [existingFiles, setExistingFiles] = useState(() => getProjectDocumentFiles(project?.files));
    const [existingMedia, setExistingMedia] = useState(() => getProjectMediaList(project));
    const [thumbnailPreview, setThumbnailPreview] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);
    const thumbnailInputRef = useRef(null);

    useEffect(() => {
        // تحميل بيانات المشروع عند تحميل الصفحة
        if (project) {
            setData({
                title: project.title || '',
                title_ar: project.title_ar || '',
                description: project.description || '',
                description_ar: project.description_ar || '',
                category: project.category || 'other',
                school_id: project.school_id || school?.id || null,
                rubric_id: project.rubric_id || '',
                thumbnail: null,
                files: [],
                remove_files: [],
                media: [],
                media_links: [],
                remove_media: [],
            });
        }
    }, [project]);

    const getThumbnailUrl = () => {
        if (thumbnailPreview) return thumbnailPreview;
        if (project?.thumbnail) {
            const path = project.thumbnail;
            return getProjectImageUrl(path);
        }
        return null;
    };

    const handleThumbnailChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            alert(t('teacherProjectsEditPage.alerts.coverTooLarge'));
            return;
        }

        if (!file.type.startsWith('image/')) {
            alert(t('teacherProjectsEditPage.alerts.coverMustBeImage'));
            return;
        }

        setData('thumbnail', file);
        setThumbnailPreview(URL.createObjectURL(file));
    };

    const handleFiles = (files) => {
        const fileArray = Array.from(files);
        const validFiles = fileArray.filter(file => {
            const maxSize = 10 * 1024 * 1024; // 10 MB
            const validTypes = [
                'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
                'video/mp4', 'video/avi', 'video/mov',
                'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            ];

            if (file.size > maxSize) {
                alert(t('teacherProjectsEditPage.alerts.fileTooLarge', { name: file.name }));
                return false;
            }

            if (!validTypes.includes(file.type)) {
                alert(t('teacherProjectsEditPage.alerts.fileTypeNotSupported', { name: file.name }));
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

        const currentFiles = data.files || [];
        setData('files', [...currentFiles, ...validFiles]);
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

    const handleFileInputChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFiles(e.target.files);
        }
    };

    const removeFile = (fileId) => {
        setFileList(prev => {
            const filtered = prev.filter(f => f.id !== fileId);
            const filesToKeep = filtered.map(f => f.file);
            setData('files', filesToKeep);
            return filtered;
        });
    };

    const removeExistingMedia = (item) => {
        setExistingMedia(prev => prev.filter(m => m !== item));
        setData('remove_media', [...(data.remove_media || []), item]);
    };

    const removeExistingFile = (filePath) => {
        setExistingFiles(prev => prev.filter(f => f !== filePath));
        setData('remove_files', [...(data.remove_files || []), filePath]);
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    };

    const getFileIcon = (type) => {
        if (type?.startsWith('image/')) return '🖼️';
        if (type?.startsWith('video/')) return '🎥';
        if (type === 'application/pdf') return '📄';
        return '📎';
    };

    const getFileName = (filePath) => {
        return filePath.split('/').pop();
    };

    const submit = (e) => {
        e.preventDefault();

        // التحقق من البيانات الأساسية
        if (!data.title || !data.description) {
            alert(t('teacherProjectsEditPage.alerts.requiredFields'));
            return;
        }

        // التحقق من حالة المشروع
        if (project?.status !== 'pending') {
            alert(t('teacherProjectsEditPage.alerts.cannotEditAfterReview'));
            return;
        }

        // إنشاء FormData لضمان إرسال الملفات بشكل صحيح
        const formData = new FormData();

        // إضافة الحقول الأساسية
        formData.append('title', data.title);
        formData.append('title_ar', data.title_ar || '');
        formData.append('description', data.description);
        formData.append('description_ar', data.description_ar || '');
        formData.append('category', data.category || 'other');
        formData.append('_method', 'PUT');

        if (data.school_id) {
            formData.append('school_id', data.school_id);
        }

        if (data.rubric_id) {
            formData.append('rubric_id', data.rubric_id);
        }

        // Cover image is optional on update; keep the existing one when no file is selected.
        if (data.thumbnail instanceof File) {
            formData.append('thumbnail', data.thumbnail);
        }

        // إضافة الملفات الجديدة
        if (data.files && data.files.length > 0) {
            data.files.forEach((file) => {
                if (file instanceof File) {
                    formData.append('files[]', file);
                }
            });
        }

        // إضافة الملفات المراد حذفها
        if (data.remove_files && data.remove_files.length > 0) {
            data.remove_files.forEach((filePath) => {
                formData.append('remove_files[]', filePath);
            });
        }

        // صور وفيديوهات جديدة، وما تم حذفه من الوسائط الحالية
        (data.media || []).forEach((file) => {
            if (file instanceof File) {
                formData.append('media[]', file);
            }
        });
        (data.remove_media || []).forEach((item) => {
            formData.append('remove_media[]', item);
        });
        (data.media_links || []).forEach((link) => {
            formData.append('media_links[]', link);
        });

        // إرسال البيانات باستخدام router.post مع _method: PUT
        router.post(`/teacher/projects/${project.id}`, formData, {
            forceFormData: true,
            preserveScroll: false,
            onSuccess: () => {
                router.visit('/teacher/projects');
            },
            onError: (errors) => {
                let errorMessage = t('teacherProjectsEditPage.alerts.saveError');
                if (errors.message) {
                    errorMessage = errors.message;
                } else if (typeof errors === 'object' && Object.keys(errors).length > 0) {
                    const firstError = Object.values(errors)[0];
                    if (Array.isArray(firstError)) {
                        errorMessage = firstError[0];
                    } else if (typeof firstError === 'string') {
                        errorMessage = firstError;
                    }
                }
                alert(t('teacherProjectsEditPage.alerts.errorPrefix') + errorMessage);
            },
        });
    };

    return (
        <DashboardLayout
            auth={auth}
            header={
                <div className="flex items-center gap-3">
                    <Link href="/teacher/projects" className="text-gray-600 hover:text-[#A3C042]">
                        <FaArrowLeft className="text-xl" />
                    </Link>
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">{t('teacherProjectsEditPage.headerTitle')}</h2>
                </div>
            }
        >
            <Head title={t('teacherProjectsEditPage.pageTitle', { appName: t('common.appName') })} />

            <div className="py-6">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <form onSubmit={submit} className="bg-white rounded-xl shadow-lg p-6 space-y-6">
                        {/* Arabic Title */}
                        <div>
                            <InputLabel htmlFor="title_ar" value={t('teacherProjectsCreatePage.form.titleArLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                            <TextInput
                                id="title_ar"
                                type="text"
                                value={data.title_ar}
                                onChange={(e) => setData('title_ar', e.target.value)}
                                className="block w-full"
                                placeholder={t('teacherProjectsCreatePage.form.titleArPlaceholder')}
                                required
                            />
                            <InputError message={errors.title_ar} className="mt-2" />
                        </div>

                        {/* English Title */}
                        <div>
                            <InputLabel htmlFor="title" value={t('teacherProjectsCreatePage.form.titleEnLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                            <TextInput
                                id="title"
                                type="text"
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                className="block w-full"
                                placeholder={t('teacherProjectsCreatePage.form.titleEnPlaceholder')}
                                required
                            />
                            <InputError message={errors.title} className="mt-2" />
                        </div>

                        {/* Arabic Description */}
                        <div>
                            <InputLabel htmlFor="description_ar" value={t('teacherProjectsCreatePage.form.descriptionArLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                            <textarea
                                id="description_ar"
                                value={data.description_ar}
                                onChange={(e) => setData('description_ar', e.target.value)}
                                rows={6}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring-[#A3C042]"
                                placeholder={t('teacherProjectsCreatePage.form.descriptionArPlaceholder')}
                                required
                            />
                            <InputError message={errors.description_ar} className="mt-2" />
                        </div>

                        {/* English Description */}
                        <div>
                            <InputLabel htmlFor="description" value={t('teacherProjectsCreatePage.form.descriptionEnLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                            <textarea
                                id="description"
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                rows={6}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring-[#A3C042]"
                                placeholder={t('teacherProjectsCreatePage.form.descriptionEnPlaceholder')}
                                required
                            />
                            <InputError message={errors.description} className="mt-2" />
                        </div>

                        {/* Cover Image (required on update) */}
                        <div className="rounded-xl border border-gray-200 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                                        <FaImage className="text-gray-400" />
                                        {t('teacherProjectsEditPage.coverImageLabel')}
                                    </div>
                                    <p className="mt-1 text-xs text-gray-500">{t('teacherProjectsEditPage.maxSize')}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => thumbnailInputRef.current?.click()}
                                    className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                                >
                                    {t('teacherProjectsEditPage.chooseImage')}
                                </button>
                            </div>

                            <input
                                ref={thumbnailInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleThumbnailChange}
                                className="hidden"
                            />

                            <div className="mt-4 overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                                {getThumbnailUrl() ? (
                                    <img
                                        src={getThumbnailUrl()}
                                        alt="Project cover"
                                        className="h-48 w-full object-cover"
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className="flex h-48 items-center justify-center text-sm text-gray-500">
                                        {t('teacherProjectsEditPage.noCoverImage')}
                                    </div>
                                )}
                            </div>
                            <InputError message={errors.thumbnail} className="mt-2" />
                        </div>

                        {/* Category */}
                        <div>
                            <InputLabel htmlFor="category" value={t('teacherProjectsCreatePage.form.categoryLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                            <select
                                id="category"
                                value={data.category}
                                onChange={(e) => setData('category', e.target.value)}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring-[#A3C042]"
                            >
                                <option value="science">{t('common.categories.science')}</option>
                                <option value="technology">{t('common.categories.technology')}</option>
                                <option value="engineering">{t('common.categories.engineering')}</option>
                                <option value="mathematics">{t('common.categories.mathematics')}</option>
                                <option value="arts">{t('common.categories.arts')}</option>
                                <option value="other">{t('common.categories.other')}</option>
                            </select>
                            <InputError message={errors.category} className="mt-2" />
                        </div>

                        {/* School Selection */}
                        {schools && schools.length > 0 && (
                            <div>
                                <InputLabel htmlFor="school_id" value={t('teacherProjectsCreatePage.form.schoolLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                                <select
                                    id="school_id"
                                    value={data.school_id || ''}
                                    onChange={(e) => setData('school_id', e.target.value || null)}
                                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring-[#A3C042]"
                                >
                                    <option value="">{t('teacherProjectsCreatePage.form.schoolPlaceholder')}</option>
                                    {schools.map((sch) => (
                                        <option key={sch.id} value={sch.id}>
                                            {sch.name}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={errors.school_id} className="mt-2" />
                            </div>
                        )}

                        {/* Rubric Selection */}
                        <div>
                            <InputLabel htmlFor="rubric_id" value={t('teacherProjectsCreatePage.form.rubricLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                            <select
                                id="rubric_id"
                                value={data.rubric_id || ''}
                                onChange={(e) => setData('rubric_id', e.target.value || '')}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring-[#A3C042]"
                            >
                                <option value="">{t('teacherProjectsCreatePage.form.rubricPlaceholder')}</option>
                                {rubrics.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {language === 'ar' ? r.name_ar : r.name}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.rubric_id} className="mt-2" />
                            <Link href="/teacher/rubrics/create" className="mt-2 inline-block text-xs font-semibold text-[#A3C042] hover:underline">
                                {t('teacherProjectsCreatePage.form.createRubricLink')}
                            </Link>
                        </div>

                        {/* صور وفيديوهات المشروع */}
                        <ProjectMediaUploader
                            files={data.media}
                            onChange={(media) => setData('media', media)}
                            links={data.media_links}
                            onLinksChange={(links) => setData('media_links', links)}
                            existing={existingMedia}
                            onRemoveExisting={removeExistingMedia}
                            error={firstMediaError(errors)}
                        />

                        {/* Existing Files */}
                        {existingFiles.length > 0 && (
                            <div>
                                <InputLabel value={t('teacherProjectsEditPage.existingFilesLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                                <div className="space-y-2">
                                    {existingFiles.map((filePath, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{getFileIcon(filePath)}</span>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">{getFileName(filePath)}</p>
                                                    <a
                                                        href={getProjectFileUrl(filePath) || '#'}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-xs text-blue-600 hover:text-blue-800"
                                                    >
                                                        {t('teacherProjectsEditPage.viewFile')}
                                                    </a>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeExistingFile(filePath)}
                                                className="text-red-500 hover:text-red-700 transition"
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* File Upload */}
                        <div>
                            <InputLabel value={t('teacherProjectsEditPage.addNewFilesLabel')} className="text-sm font-medium text-gray-700 mb-2" />
                            <div
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                                className={`border-2 border-dashed rounded-lg p-8 text-center transition ${dragActive
                                        ? 'border-[#A3C042] bg-[#A3C042]/10'
                                        : 'border-gray-300 hover:border-[#A3C042]/50'
                                    }`}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    onChange={handleFileInputChange}
                                    accept="image/*,video/*,.pdf,.doc,.docx"
                                    className="hidden"
                                />
                                <FaCloudUploadAlt className="mx-auto text-6xl text-gray-400 mb-4" />
                                <p className="text-gray-700 mb-2">
                                    {t('teacherProjectsCreatePage.form.dropzoneTitle')}
                                </p>
                                <p className="text-sm text-gray-500">
                                    {t('teacherProjectsCreatePage.form.dropzoneSubtitle')}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="mt-4 px-6 py-2 bg-[#A3C042] text-white rounded-lg hover:bg-[#A3C042] transition"
                                >
                                    {t('teacherProjectsCreatePage.actions.chooseFiles')}
                                </button>
                            </div>
                            <InputError message={errors.files} className="mt-2" />

                            {/* New File List */}
                            {fileList.length > 0 && (
                                <div className="mt-4 space-y-2">
                                    {fileList.map((fileItem) => (
                                        <div
                                            key={fileItem.id}
                                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{getFileIcon(fileItem.type)}</span>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">{fileItem.name}</p>
                                                    <p className="text-xs text-gray-500">{formatFileSize(fileItem.size)}</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeFile(fileItem.id)}
                                                className="text-red-500 hover:text-red-700 transition"
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Status Warning */}
                        {project?.status !== 'pending' && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                <p className="text-sm text-yellow-800">
                                    ⚠️ {t('teacherProjectsEditPage.statusWarning')}
                                </p>
                            </div>
                        )}

                        {/* Submit Button */}
                        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                            <Link
                                href="/teacher/projects"
                                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                            >
                                {t('common.cancel')}
                            </Link>
                            <PrimaryButton
                                type="submit"
                                disabled={processing || !data.title || !data.description || project?.status !== 'pending'}
                                className="bg-[#A3C042] hover:bg-[#A3C042] flex items-center gap-2"
                            >
                                {processing ? (
                                    <>
                                        <FaSpinner className="animate-spin" />
                                        {t('teacherProjectsEditPage.updating')}
                                    </>
                                ) : (
                                    <>
                                        <FaUpload />
                                        {t('teacherProjectsEditPage.saveChanges')}
                                    </>
                                )}
                            </PrimaryButton>
                        </div>
                    </form>
                </div>
            </div>
        </DashboardLayout>
    );
}
