import { getStorageUrl } from '@/utils/imageUtils';

// يجب أن تطابق الحدود في App\Services\ProjectMediaService
export const PROJECT_IMAGE_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const PROJECT_VIDEO_MAX_BYTES = 50 * 1024 * 1024; // 50 MB
// أقل من post_max_size (64M) لترك مساحة لصورة الغلاف والمستندات في نفس الطلب
export const PROJECT_MEDIA_TOTAL_MAX_BYTES = 45 * 1024 * 1024;
export const PROJECT_MEDIA_MAX_FILES = 20;

export const PROJECT_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
export const PROJECT_VIDEO_TYPES = [
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-matroska',
    'video/3gpp',
];

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'avif'];
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'ogv', 'mov', 'avi', 'mkv', 'm4v', '3gp'];

const extensionOf = (value) => {
    if (!value || typeof value !== 'string') return '';
    const clean = value.split('?')[0].split('#')[0];
    const last = clean.split('/').pop() || '';
    return last.includes('.') ? last.split('.').pop().toLowerCase() : '';
};

const parseUrl = (value) => {
    try {
        return new URL(value);
    } catch {
        return null;
    }
};

/**
 * رابط تضمين آمن لفيديوهات YouTube / Vimeo (يُبنى من معرّف الفيديو فقط، لا من الرابط الخام).
 * يرجع null لأي رابط آخر.
 */
export const getVideoEmbedUrl = (value) => {
    if (!value || typeof value !== 'string') return null;
    const url = parseUrl(value.trim());
    if (!url || !/^https?:$/.test(url.protocol)) return null;

    const host = url.hostname.replace(/^www\.|^m\./, '');
    let id = null;

    if (host === 'youtu.be') {
        id = url.pathname.slice(1).split('/')[0];
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (url.pathname === '/watch') {
            id = url.searchParams.get('v');
        } else {
            const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
            id = match ? match[1] : null;
        }
        if (id && /^[\w-]{6,20}$/.test(id)) {
            return `https://www.youtube-nocookie.com/embed/${id}`;
        }
        return null;
    } else if (host === 'vimeo.com' || host === 'player.vimeo.com') {
        const match = url.pathname.match(/(\d{5,12})/);
        return match ? `https://player.vimeo.com/video/${match[1]}` : null;
    }

    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
};

export const isExternalVideoLink = (value) => getVideoEmbedUrl(value) !== null;

export const isVideoPath = (value) => {
    if (!value || typeof value !== 'string') return false;
    return VIDEO_EXTENSIONS.includes(extensionOf(value))
        || value.includes('/projects/videos/')
        || isExternalVideoLink(value);
};

export const isImagePath = (value) => {
    if (!value || typeof value !== 'string') return false;
    if (IMAGE_EXTENSIONS.includes(extensionOf(value))) return true;
    // روابط الصور الخارجية (مثل Unsplash) لا تحتوي غالباً على امتداد
    return /images\.unsplash\.com|\/projects\/(images|thumbnails)\//.test(value);
};

export const isMediaPath = (value) => isVideoPath(value) || isImagePath(value);

export const isVideoFile = (file) => (file?.type || '').startsWith('video/');

/**
 * يجمع صور وفيديوهات المشروع الحالية (بدون تكرار) لعرضها أو تعديلها.
 */
export const getProjectMediaList = (project) => {
    const images = Array.isArray(project?.images) ? project.images : [];
    const files = Array.isArray(project?.files) ? project.files : [];
    const list = [...images.filter(Boolean), ...files.filter((file) => isMediaPath(file))];
    return Array.from(new Set(list));
};

export const getProjectVideos = (project) => {
    const files = Array.isArray(project?.files) ? project.files : [];
    return Array.from(new Set(files.filter((file) => isVideoPath(file))))
        .map((file) => (isExternalVideoLink(file) ? file : getStorageUrl(file, file)));
};

/**
 * الملفات غير الوسائطية (مستندات وغيرها) من قائمة files.
 */
export const getProjectDocumentFiles = (files) =>
    (Array.isArray(files) ? files : []).filter((file) => file && !isMediaPath(file));

/**
 * أول رسالة خطأ متعلقة بالوسائط (media أو media.N أو remove_media).
 */
export const firstMediaError = (errors) => {
    if (!errors) return undefined;
    const key = Object.keys(errors).find((name) => name === 'media' || name.startsWith('media.') || name.startsWith('media_links') || name.startsWith('remove_media'));
    return key ? errors[key] : undefined;
};
