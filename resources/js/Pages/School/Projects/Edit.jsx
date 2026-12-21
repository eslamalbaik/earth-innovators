import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';
import {
    FaCloudUploadAlt,
    FaFile,
    FaSpinner,
    FaTrash,
} from 'react-icons/fa';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { useToast } from '@/Contexts/ToastContext';
import { useBackIcon, useTranslation } from '@/i18n';
import ProjectMediaUploader from '@/Components/Projects/ProjectMediaUploader';
import { firstMediaError, getProjectDocumentFiles, getProjectMediaList } from '@/utils/projectMedia';
import { getProjectFileUrl, getProjectImageUrl } from '@/utils/imageUtils';

const FILE_MAX_SIZE = 10 * 1024 * 1024;
const IMAGE_MAX_SIZE = 5 * 1024 * 1024;

const FILE_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'video/mp4',
    'video/avi',
    'video/mov',
    'application/zip',
    'application/x-rar-compressed',
];

const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];

export default function EditSchoolProject({ auth, project }) {
    const { t, language } = useTranslation();
    const BackIcon = useBackIcon();
    const { showError, showSuccess } = useToast();
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [projectDocumentFile, setProjectDocumentFile] = useState(null);
    const [existingThumbnail, setExistingThumbnail] = useState(project?.thumbnail || null);
    const [existingProjectDocument, setExistingProjectDocument] = useState(project?.project_document || null);
    const [fileList, setFileList] = useState([]);
    // المستندات فقط؛ الصور والفيديوهات تُدار في قسم الوسائط
    const [existingFiles, setExistingFiles] = useState(() => getProjectDocumentFiles(project?.files));
    const [existingMedia, setExistingMedia] = useState(() => getProjectMediaList(project));
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);
    const thumbnailInputRef = useRef(null);
    const projectDocumentInputRef = useRef(null);

    const { data, setData, processing, errors } = useForm({
        title: project?.title || '',
        title_ar: project?.title_ar || '',
        description: project?.description || '',
        description_ar: project?.description_ar || '',
        category: project?.category || 'other',
        thumbnail: null,
        project_document: null,
        remove_thumbnail: false,
        remove_project_document: false,
        files: [],
        media: [],
        media_links: [],
        remove_media: [],
        report: project?.report || '',
    });

    const validateFiles = (files) => Array.from(files).filter((file) => {
        if (file.size > FILE_MAX_SIZE) {
            showError(t('schoolProjectEditPage.errors.fileTooLarge', { name: file.name, maxMb: 10 }));
            return false;
        }

        if (!FILE_TYPES.includes(file.type)) {
            showError(t('schoolProjectEditPage.errors.fileTypeNotSupported', { name: file.name }));
            return false;
        }

        return true;
    });

    const validateImages = (files) => Array.from(files).filter((file) => {
        if (file.size > IMAGE_MAX_SIZE) {
            showError(t('schoolProjectEditPage.errors.imageTooLarge', { name: file.name, maxMb: 5 }));
            return false;
        }

        if (!IMAGE_TYPES.includes(file.type)) {
            showError(t('schoolProjectEditPage.errors.imageTypeNotSupported', { name: file.name }));
            return false;
        }

        return true;
    });

    const handleThumbnail = (file) => {
        if (!file) return;

        const valid = validateImages([file]);
        if (valid.length === 0) return;

        setThumbnailFile(file);
        setData('thumbnail', file);
        setData('remove_thumbnail', false);
    };

    const handleProjectDocument = (file) => {
        if (!file) return;

        const valid = validateFiles([file]).filter((candidate) => {
            const mime = (candidate?.type || '').toLowerCase();
            return [
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            ].includes(mime);
        });

        if (valid.length === 0) {
            showError(t('schoolProjectEditPage.errors.fileTypeNotSupported', { name: file.name }));
            return;
        }

        setProjectDocumentFile(file);
        setData('project_document', file);
        setData('remove_project_document', false);
    };

    const handleFiles = (files) => {
        const validFiles = validateFiles(files);

        if (validFiles.length === 0) {
            return;
        }

        setFileList((previous) => [
            ...previous,
            ...validFiles.map((file) => ({
                file,
                id: Date.now() + Math.random(),
                name: file.name,
                size: file.size,
            })),
        ]);

        setData('files', [...data.files, ...validFiles]);
    };

    const removeFile = (id) => {
        setFileList((previous) => {
            const nextList = previous.filter((item) => item.id !== id);
            setData('files', nextList.map((item) => item.file));
            return nextList;
        });
    };

    const removeExistingFile = (index) => {
        const removed = existingFiles[index];
        setExistingFiles((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
        if (removed) {
            setData('remove_media', [...(data.remove_media || []), removed]);
        }
    };

    const removeExistingMedia = (item) => {
        setExistingMedia((previous) => previous.filter((media) => media !== item));
        setData('remove_media', [...(data.remove_media || []), item]);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (!data.title || !data.description || !data.category) {
            showError(t('schoolProjectEditPage.alerts.requiredFields'));
            return;
        }

        const formData = new FormData();
        formData.append('title', data.title || '');
        formData.append('title_ar', data.title_ar || '');
        formData.append('description', data.description || '');
        formData.append('description_ar', data.description_ar || '');
        formData.append('category', data.category || 'other');

        if (data.report) {
            formData.append('report', data.report);
        }

        if (data.thumbnail instanceof File) {
            formData.append('thumbnail', data.thumbnail);
        }

        if (data.project_document instanceof File) {
            formData.append('project_document', data.project_document);
        }

        formData.append('remove_thumbnail', data.remove_thumbnail ? '1' : '0');
        formData.append('remove_project_document', data.remove_project_document ? '1' : '0');

        (data.remove_media || []).forEach((item) => {
            formData.append('remove_media[]', item);
        });
        (data.media_links || []).forEach((link) => {
            formData.append('media_links[]', link);
        });

        data.files.forEach((file) => {
            if (file instanceof File) {
                formData.append('files[]', file);
            }
        });

        (data.media || []).forEach((file) => {
            if (file instanceof File) {
                formData.append('media[]', file);
            }
        });

        formData.append('_method', 'PUT');

        router.post(`/school/projects/${project.id}`, formData, {
            forceFormData: true,
            preserveScroll: false,
            onSuccess: () => {
                showSuccess(t('toastMessages.schoolProjectUpdatedSuccess'));
                router.visit('/school/projects');
            },
            onError: (formErrors) => {
                const errorMessage = formErrors.message || Object.values(formErrors)[0] || t('toastMessages.schoolProjectUpdateError');
                showError(Array.isArray(errorMessage) ? errorMessage[0] : errorMessage);
            },
        });
    };

    const categoryOptions = [
        { value: 'science', label: t('common.categories.science') },
        { value: 'technology', label: t('common.categories.technology') },
        { value: 'engineering', label: t('common.categories.engineering') },
        { value: 'mathematics', label: t('common.categories.mathematics') },
        { value: 'arts', label: t('common.categories.arts') },
        { value: 'other', label: t('common.categories.other') },
    ];

    return (
        <DashboardLayout auth={auth} header={t('schoolProjectEditPage.title')}>
            <Head title={t('schoolProjectEditPage.pageTitle', { appName: t('common.appName') })} />

            <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="mx-auto max-w-4xl">
                <Link
                    href="/school/projects"
                    className="mb-6 inline-flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                    <BackIcon />
                    <span>{t('schoolProjectEditPage.actions.backToProjects')}</span>
                </Link>

                <form onSubmit={handleSubmit} className="rounded-xl bg-white p-6 shadow-lg">
                    <div className="space-y-6">
                        {/* Arabic Title */}
                        <div>
                            <InputLabel htmlFor="title_ar" value={t('teacherProjectsCreatePage.form.titleArLabel')} />
                            <TextInput
                                id="title_ar"
                                type="text"
                                value={data.title_ar}
                                onChange={(event) => setData('title_ar', event.target.value)}
                                className="mt-1 block w-full"
                                placeholder={t('teacherProjectsCreatePage.form.titleArPlaceholder')}
                                required
                            />
                            <InputError message={errors.title_ar} className="mt-2" />
                        </div>

                        {/* English Title */}
                        <div>
                            <InputLabel htmlFor="title" value={t('teacherProjectsCreatePage.form.titleEnLabel')} />
                            <TextInput
                                id="title"
                                type="text"
                                value={data.title}
                                onChange={(event) => setData('title', event.target.value)}
                                className="mt-1 block w-full"
                                placeholder={t('teacherProjectsCreatePage.form.titleEnPlaceholder')}
                                required
                            />
                            <InputError message={errors.title} className="mt-2" />
                        </div>

                        {/* Arabic Description */}
                        <div>
                            <InputLabel htmlFor="description_ar" value={t('teacherProjectsCreatePage.form.descriptionArLabel')} />
                            <textarea
                                id="description_ar"
                                value={data.description_ar}
                                onChange={(event) => setData('description_ar', event.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring focus:ring-[#A3C042] focus:ring-opacity-50"
                                placeholder={t('teacherProjectsCreatePage.form.descriptionArPlaceholder')}
                                rows="6"
                                required
                            />
                            <InputError message={errors.description_ar} className="mt-2" />
                        </div>

                        {/* English Description */}
                        <div>
                            <InputLabel htmlFor="description" value={t('teacherProjectsCreatePage.form.descriptionEnLabel')} />
                            <textarea
                                id="description"
                                value={data.description}
                                onChange={(event) => setData('description', event.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring focus:ring-[#A3C042] focus:ring-opacity-50"
                                placeholder={t('teacherProjectsCreatePage.form.descriptionEnPlaceholder')}
                                rows="6"
                                required
                            />
                            <InputError message={errors.description} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="category" value={t('schoolProjectsCreatePage.form.categoryLabel')} />
                            <select
                                id="category"
                                value={data.category}
                                onChange={(event) => setData('category', event.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring focus:ring-[#A3C042] focus:ring-opacity-50"
                                required
                            >
                                {categoryOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.category} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel value={t('schoolProjectsCreatePage.form.imagesLabel')} />
                            {existingThumbnail && !thumbnailFile && (
                                <div className="mt-2 w-40 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                                    <img
                                        src={getProjectImageUrl(existingThumbnail)}
                                        alt={t('schoolProjectEditPage.imageAlt', { number: 1 })}
                                        className="h-28 w-full object-cover"
                                    />
                                </div>
                            )}
                            <div className="mt-2 flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => thumbnailInputRef.current?.click()}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    {t('schoolProjectEditPage.actions.chooseImages')}
                                </button>
                                {(thumbnailFile || existingThumbnail) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setThumbnailFile(null);
                                            setExistingThumbnail(null);
                                            setData('thumbnail', null);
                                            setData('remove_thumbnail', true);
                                            if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
                                        }}
                                        className="text-red-500 hover:text-red-700"
                                        aria-label={t('common.remove')}
                                    >
                                        <FaTrash />
                                    </button>
                                )}
                            </div>
                            <input
                                ref={thumbnailInputRef}
                                type="file"
                                accept="image/*"
                                onChange={(event) => handleThumbnail(event.target.files?.[0])}
                                className="hidden"
                            />
                            <p className="mt-1 text-xs text-gray-500">{t('schoolProjectsCreatePage.dropzone.imagesTitle')}</p>
                            {thumbnailFile && <p className="mt-1 text-sm text-gray-700">{thumbnailFile.name}</p>}
                            <InputError message={errors.thumbnail} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel value={t('schoolProjectsCreatePage.form.filesLabel')} />
                            {existingProjectDocument && !projectDocumentFile && (
                                <a
                                    href={getProjectFileUrl(existingProjectDocument)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-2 inline-flex text-sm text-blue-600 hover:text-blue-700"
                                >
                                    {existingProjectDocument.split('/').pop()}
                                </a>
                            )}
                            <div className="mt-2 flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => projectDocumentInputRef.current?.click()}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    {t('schoolProjectEditPage.actions.chooseFiles')}
                                </button>
                                {(projectDocumentFile || existingProjectDocument) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setProjectDocumentFile(null);
                                            setExistingProjectDocument(null);
                                            setData('project_document', null);
                                            setData('remove_project_document', true);
                                            if (projectDocumentInputRef.current) projectDocumentInputRef.current.value = '';
                                        }}
                                        className="text-red-500 hover:text-red-700"
                                        aria-label={t('common.remove')}
                                    >
                                        <FaTrash />
                                    </button>
                                )}
                            </div>
                            <input
                                ref={projectDocumentInputRef}
                                type="file"
                                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                onChange={(event) => handleProjectDocument(event.target.files?.[0])}
                                className="hidden"
                            />
                            <p className="mt-1 text-xs text-gray-500">{t('schoolProjectsCreatePage.dropzone.filesTitle')}</p>
                            {projectDocumentFile && <p className="mt-1 text-sm text-gray-700">{projectDocumentFile.name}</p>}
                            <InputError message={errors.project_document} className="mt-2" />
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

                        {existingFiles.length > 0 && (
                            <div>
                                <InputLabel value={t('schoolProjectEditPage.form.existingFilesLabel')} />
                                <div className="mt-2 space-y-2">
                                    {existingFiles.map((file, index) => (
                                        <div key={`${file}-${index}`} className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                                            <div className="flex items-center gap-2">
                                                <FaFile className="text-gray-400" />
                                                <span className="text-sm text-gray-700">
                                                    {typeof file === 'string' ? file.split('/').pop() : file}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeExistingFile(index)}
                                                className="text-red-500 hover:text-red-700"
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div>
                            <InputLabel value={t('schoolProjectEditPage.form.newFilesLabel')} />
                            <div
                                className={`mt-2 rounded-lg border-2 border-dashed p-6 text-center transition ${
                                    dragActive ? 'border-[#A3C042] bg-green-50' : 'border-gray-300'
                                }`}
                                onDragEnter={(event) => {
                                    event.preventDefault();
                                    setDragActive(true);
                                }}
                                onDragLeave={(event) => {
                                    event.preventDefault();
                                    setDragActive(false);
                                }}
                                onDragOver={(event) => event.preventDefault()}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    setDragActive(false);
                                    handleFiles(event.dataTransfer.files);
                                }}
                            >
                                <FaCloudUploadAlt className="mx-auto mb-2 text-4xl text-gray-400" />
                                <p className="mb-2 text-gray-600">{t('schoolProjectEditPage.placeholders.fileDropzone')}</p>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="font-medium text-[#A3C042] hover:text-legacy-blue"
                                >
                                    {t('schoolProjectEditPage.actions.chooseFiles')}
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    onChange={(event) => {
                                        if (event.target.files) {
                                            handleFiles(event.target.files);
                                        }
                                    }}
                                    className="hidden"
                                />
                            </div>

                            {fileList.length > 0 && (
                                <div className="mt-4 space-y-2">
                                    {fileList.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                                            <div className="flex items-center gap-2">
                                                <FaFile className="text-gray-400" />
                                                <span className="text-sm text-gray-700">{item.name}</span>
                                                <span className="text-xs text-gray-500">
                                                    ({(item.size / 1024 / 1024).toFixed(2)} MB)
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeFile(item.id)}
                                                className="text-red-500 hover:text-red-700"
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <InputLabel htmlFor="report" value={t('schoolProjectsCreatePage.form.reportLabel')} />
                            <textarea
                                id="report"
                                value={data.report}
                                onChange={(event) => setData('report', event.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[#A3C042] focus:ring focus:ring-[#A3C042] focus:ring-opacity-50"
                                rows="4"
                            />
                            <InputError message={errors.report} className="mt-2" />
                        </div>

                        <div className="flex items-center justify-end gap-4 pt-4">
                            <Link
                                href="/school/projects"
                                className="rounded-lg border border-gray-300 px-6 py-2 text-gray-700 hover:bg-gray-50"
                            >
                                {t('common.cancel')}
                            </Link>
                            <PrimaryButton type="submit" disabled={processing}>
                                {processing ? (
                                    <>
                                        <FaSpinner className="ms-2 animate-spin" />
                                        {t('schoolProjectEditPage.actions.saving')}
                                    </>
                                ) : (
                                    t('schoolProjectEditPage.actions.saveChanges')
                                )}
                            </PrimaryButton>
                        </div>
                    </div>
                </form>
            </div>
        </DashboardLayout>
    );
}
