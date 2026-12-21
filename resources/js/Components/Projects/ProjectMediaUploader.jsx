import { useEffect, useMemo, useRef, useState } from 'react';
import { FaCloudUploadAlt, FaImage, FaLink, FaPlus, FaTimes, FaVideo } from 'react-icons/fa';
import InputError from '@/Components/InputError';
import { useToast } from '@/Contexts/ToastContext';
import { useTranslation } from '@/i18n';
import { getStorageUrl } from '@/utils/imageUtils';
import {
    PROJECT_IMAGE_MAX_BYTES,
    PROJECT_IMAGE_TYPES,
    PROJECT_MEDIA_MAX_FILES,
    PROJECT_MEDIA_TOTAL_MAX_BYTES,
    PROJECT_VIDEO_MAX_BYTES,
    PROJECT_VIDEO_TYPES,
    getVideoEmbedUrl,
    isVideoFile,
    isVideoPath,
} from '@/utils/projectMedia';

const MAX_LINKS = 10;

/**
 * رفع وإدارة صور وفيديوهات المشروع (مشترك بين المعلم والمدرسة والأدمن،
 * في الإنشاء اليدوي، والإنشاء بالذكاء الاصطناعي، والتعديل).
 *
 * - files: ملفات جديدة (File[]) تُرسل في media[]
 * - existing: روابط الوسائط الحالية (عند التعديل)؛ الحذف يتم عبر onRemoveExisting
 *   ويُرسل في remove_media[]
 */
export default function ProjectMediaUploader({
    files = [],
    onChange,
    links = [],
    onLinksChange,
    existing = [],
    onRemoveExisting,
    error,
    label,
    className = '',
}) {
    const { t } = useTranslation();
    const { showError } = useToast();
    const inputRef = useRef(null);
    const [dragActive, setDragActive] = useState(false);
    const [linkInput, setLinkInput] = useState('');

    // معاينات للملفات الجديدة (تُحرَّر عند الإزالة أو إلغاء التركيب)
    const previews = useMemo(
        () => files.map((file) => ({ file, url: URL.createObjectURL(file), isVideo: isVideoFile(file) })),
        [files],
    );

    useEffect(() => () => previews.forEach((item) => URL.revokeObjectURL(item.url)), [previews]);

    const addFiles = (fileList) => {
        const incoming = Array.from(fileList || []);
        if (incoming.length === 0) return;

        let totalBytes = files.reduce((sum, file) => sum + (file.size || 0), 0);
        const accepted = [];

        for (const file of incoming) {
            const type = (file.type || '').toLowerCase();
            const isImage = PROJECT_IMAGE_TYPES.includes(type);
            const isVideo = PROJECT_VIDEO_TYPES.includes(type);

            if (!isImage && !isVideo) {
                showError(t('projectMedia.errors.typeNotSupported', { name: file.name }));
                continue;
            }

            if (isImage && file.size > PROJECT_IMAGE_MAX_BYTES) {
                showError(t('projectMedia.errors.imageTooLarge', { name: file.name, maxMb: PROJECT_IMAGE_MAX_BYTES / 1024 / 1024 }));
                continue;
            }

            if (isVideo && file.size > PROJECT_VIDEO_MAX_BYTES) {
                showError(t('projectMedia.errors.videoTooLarge', { name: file.name, maxMb: PROJECT_VIDEO_MAX_BYTES / 1024 / 1024 }));
                continue;
            }

            if (files.length + accepted.length >= PROJECT_MEDIA_MAX_FILES) {
                showError(t('projectMedia.errors.maxFiles', { max: PROJECT_MEDIA_MAX_FILES }));
                break;
            }

            if (totalBytes + file.size > PROJECT_MEDIA_TOTAL_MAX_BYTES) {
                showError(t('projectMedia.errors.totalTooLarge', { maxMb: PROJECT_MEDIA_TOTAL_MAX_BYTES / 1024 / 1024 }));
                break;
            }

            totalBytes += file.size;
            accepted.push(file);
        }

        if (accepted.length > 0) {
            onChange?.([...files, ...accepted]);
        }
    };

    const addLink = () => {
        const value = linkInput.trim();
        if (!value) return;

        let parsed = null;
        try {
            parsed = new URL(value);
        } catch {
            parsed = null;
        }

        if (!parsed || !/^https?:$/.test(parsed.protocol) || !isVideoPath(value)) {
            showError(t('projectMedia.errors.invalidLink'));
            return;
        }

        if (links.includes(value) || existing.includes(value)) {
            setLinkInput('');
            return;
        }

        if (links.length >= MAX_LINKS) {
            showError(t('projectMedia.errors.maxLinks', { max: MAX_LINKS }));
            return;
        }

        onLinksChange?.([...links, value]);
        setLinkInput('');
    };

    const removeNew = (index) => {
        onChange?.(files.filter((_, i) => i !== index));
    };

    const handleDrop = (event) => {
        event.preventDefault();
        event.stopPropagation();
        setDragActive(false);
        addFiles(event.dataTransfer?.files);
    };

    const handleDrag = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (event.type === 'dragenter' || event.type === 'dragover') {
            setDragActive(true);
        } else if (event.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const renderTile = ({ key, src, isVideo, onRemove, badge }) => (
        <div key={key} className="group relative overflow-hidden rounded-lg border border-gray-200 bg-gray-100 aspect-video">
            {isVideo && getVideoEmbedUrl(src) ? (
                <iframe
                    src={getVideoEmbedUrl(src)}
                    title={badge}
                    className="h-full w-full"
                    loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                />
            ) : isVideo ? (
                <video src={src} className="h-full w-full object-cover" muted playsInline preload="metadata" controls />
            ) : (
                <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
            )}
            <span className="pointer-events-none absolute bottom-1 start-1 inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                {isVideo ? <FaVideo /> : <FaImage />}
                {badge}
            </span>
            <button
                type="button"
                onClick={onRemove}
                className="absolute top-1 end-1 flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600"
                aria-label={t('common.remove')}
                title={t('common.remove')}
            >
                <FaTimes className="text-xs" />
            </button>
        </div>
    );

    return (
        <div className={className}>
            <label className="block text-sm font-medium text-gray-700 mb-2">
                {label || t('projectMedia.title')}
            </label>

            <div
                className={`rounded-xl border-2 border-dashed p-5 text-center transition ${
                    dragActive ? 'border-[#A3C042] bg-[#A3C042]/5' : 'border-gray-300 hover:border-[#A3C042]/60'
                }`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
            >
                <FaCloudUploadAlt className="mx-auto mb-2 text-3xl text-gray-400" />
                <p className="text-sm text-gray-600">{t('projectMedia.dropHere')}</p>
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#A3C042] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8CA635]"
                >
                    <FaImage /> / <FaVideo /> {t('projectMedia.choose')}
                </button>
                <p className="mt-2 text-xs text-gray-500">
                    {t('projectMedia.hint', {
                        imageMb: PROJECT_IMAGE_MAX_BYTES / 1024 / 1024,
                        videoMb: PROJECT_VIDEO_MAX_BYTES / 1024 / 1024,
                    })}
                </p>
                <input
                    ref={inputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(event) => {
                        addFiles(event.target.files);
                        event.target.value = '';
                    }}
                />
            </div>

            {onLinksChange && (
                <div className="mt-3">
                    <label className="mb-1 flex items-center gap-2 text-xs font-semibold text-gray-600">
                        <FaLink /> {t('projectMedia.linkLabel')}
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="url"
                            dir="ltr"
                            value={linkInput}
                            onChange={(event) => setLinkInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    addLink();
                                }
                            }}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#A3C042] focus:ring-[#A3C042]"
                        />
                        <button
                            type="button"
                            onClick={addLink}
                            className="inline-flex items-center gap-1 rounded-lg bg-gray-800 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-700"
                        >
                            <FaPlus className="text-xs" /> {t('projectMedia.addLink')}
                        </button>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{t('projectMedia.linkHint')}</p>
                </div>
            )}

            {existing.length > 0 && (
                <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-gray-500">{t('projectMedia.existing')}</p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {existing.map((item) =>
                            renderTile({
                                key: `existing-${item}`,
                                src: getStorageUrl(item, item),
                                isVideo: isVideoPath(item),
                                onRemove: () => onRemoveExisting?.(item),
                                badge: isVideoPath(item) ? t('projectMedia.video') : t('projectMedia.image'),
                            }),
                        )}
                    </div>
                </div>
            )}

            {previews.length > 0 && (
                <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-gray-500">{t('projectMedia.newItems')}</p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {previews.map((item, index) =>
                            renderTile({
                                key: `new-${index}-${item.file.name}`,
                                src: item.url,
                                isVideo: item.isVideo,
                                onRemove: () => removeNew(index),
                                badge: `${(item.file.size / 1024 / 1024).toFixed(1)} MB`,
                            }),
                        )}
                    </div>
                </div>
            )}

            {links.length > 0 && (
                <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-gray-500">{t('projectMedia.newLinks')}</p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {links.map((link) =>
                            renderTile({
                                key: `link-${link}`,
                                src: link,
                                isVideo: true,
                                onRemove: () => onLinksChange?.(links.filter((item) => item !== link)),
                                badge: t('projectMedia.videoLink'),
                            }),
                        )}
                    </div>
                </div>
            )}

            <InputError message={error} className="mt-2" />
        </div>
    );
}
