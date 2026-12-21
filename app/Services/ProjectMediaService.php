<?php

namespace App\Services;

use App\Models\Project;
use App\Support\StorageUrl;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;

/**
 * إدارة وسائط المشروع (الصور والفيديوهات والملفات) بشكل موحّد لكل الأدوار.
 *
 * - الصور تُخزَّن في عمود images (projects/images).
 * - الفيديوهات تُخزَّن في عمود files (projects/videos) — نفس الاتفاق المعمول به سابقاً.
 * - المستندات والملفات الأخرى تُخزَّن في عمود files (projects/files).
 *
 * القيم تُحفظ دائماً كمسارات نسبية على قرص public (أو روابط خارجية كما هي،
 * مثل صور Unsplash المولدة بالذكاء الاصطناعي)، وليس كروابط /media/ مطلقة.
 */
class ProjectMediaService
{
    /** الحد الأقصى لحجم الصورة بالكيلوبايت (10 ميجابايت) */
    public const IMAGE_MAX_KB = 10240;

    /** الحد الأقصى لحجم الفيديو بالكيلوبايت (50 ميجابايت — يطابق upload_max_filesize على السيرفر) */
    public const VIDEO_MAX_KB = 51200;

    /** أقصى عدد ملفات وسائط في طلب واحد */
    public const MAX_FILES_PER_REQUEST = 20;

    public const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    public const VIDEO_MIMES = [
        'video/mp4',
        'video/webm',
        'video/ogg',
        'video/quicktime',
        'video/x-msvideo',
        'video/x-matroska',
        'video/3gpp',
    ];

    /**
     * قواعد التحقق لحقلي media[] (رفع جديد) و remove_media[] (حذف موجود).
     */
    public static function rules(): array
    {
        return [
            'media' => 'nullable|array|max:' . self::MAX_FILES_PER_REQUEST,
            'media.*' => [
                'file',
                'mimetypes:' . implode(',', array_merge(self::IMAGE_MIMES, self::VIDEO_MIMES)),
                'max:' . self::VIDEO_MAX_KB,
                function (string $attribute, $value, \Closure $fail) {
                    if ($value instanceof UploadedFile
                        && str_starts_with((string) $value->getMimeType(), 'image/')
                        && $value->getSize() > self::IMAGE_MAX_KB * 1024) {
                        $fail('حجم الصورة يجب ألا يتجاوز 10 ميجابايت.');
                    }
                },
            ],
            'remove_media' => 'nullable|array',
            'remove_media.*' => 'string|max:2048',
            // روابط فيديو خارجية (YouTube / Vimeo / رابط مباشر لملف فيديو)
            'media_links' => 'nullable|array|max:10',
            'media_links.*' => 'url:http,https|max:2048',
        ];
    }

    public static function messages(): array
    {
        return [
            'media.max' => 'لا يمكن رفع أكثر من ' . self::MAX_FILES_PER_REQUEST . ' ملف وسائط في المرة الواحدة.',
            'media.*.mimetypes' => 'نوع الملف غير مدعوم. المسموح: صور (JPG, PNG, GIF, WEBP) وفيديو (MP4, WEBM, MOV, AVI, MKV).',
            'media.*.max' => 'حجم الفيديو يجب ألا يتجاوز 50 ميجابايت.',
            'media_links.max' => 'لا يمكن إضافة أكثر من 10 روابط فيديو في المرة الواحدة.',
            'media_links.*.url' => 'رابط الفيديو غير صالح. يجب أن يبدأ بـ http أو https.',
        ];
    }

    /**
     * يطبّق الحذف ثم الرفع على المشروع (بدون حفظ — على المستدعي استدعاء save()).
     *
     * @param  array<int, UploadedFile|null>  $uploads  ملفات جديدة (أي نوع؛ تُصنَّف حسب النوع)
     * @param  array<int, string>  $remove  مسارات أو روابط عناصر موجودة لحذفها
     * @param  array<int, string>  $links  روابط فيديو خارجية تُضاف إلى files كما هي
     */
    public function apply(Project $project, array $uploads = [], array $remove = [], array $links = []): void
    {
        $images = $this->rawList($project, 'images');
        $files = $this->rawList($project, 'files');
        $originalThumbnail = $this->normalize($project->getAttributes()['thumbnail'] ?? null);
        $thumbnail = $originalThumbnail;

        // 1) الحذف (من الصور والملفات معاً، لأن الواجهة قد ترسل أي عنصر موجود)
        $removeKeys = $this->normalizeList($remove);
        if (!empty($removeKeys)) {
            $removed = array_values(array_unique(array_merge(
                array_intersect($images, $removeKeys),
                array_intersect($files, $removeKeys),
            )));

            $images = array_values(array_diff($images, $removeKeys));
            $files = array_values(array_diff($files, $removeKeys));

            if ($originalThumbnail !== null && in_array($originalThumbnail, $removed, true)) {
                // صورة الغلاف حُذفت من المعرض: سيتم اختيار صورة أخرى أدناه
                $thumbnail = null;
            }

            $document = $this->normalize($project->getAttributes()['project_document'] ?? null);
            if ($document !== null && in_array($document, $removed, true)) {
                $project->project_document = null;
            }

            foreach ($removed as $item) {
                $this->deleteLocal($item);
            }
        }

        // 2) الرفع
        foreach ($uploads as $file) {
            if (!$file instanceof UploadedFile || !$file->isValid()) {
                continue;
            }

            $mime = (string) $file->getMimeType();
            if (str_starts_with($mime, 'image/')) {
                $images[] = $file->store('projects/images', 'public');
            } elseif (str_starts_with($mime, 'video/')) {
                $files[] = $file->store('projects/videos', 'public');
            } else {
                $files[] = $file->store('projects/files', 'public');
            }
        }

        // 3) روابط الفيديو الخارجية
        foreach ($links as $link) {
            $link = is_string($link) ? trim($link) : '';
            if ($link !== '' && preg_match('#^https?://#i', $link)) {
                $files[] = $link;
            }
        }

        if ($thumbnail === null && !empty($images)) {
            $thumbnail = $images[0];
        }

        $project->images = array_values(array_unique($images));
        $project->files = array_values(array_unique($files));
        $project->thumbnail = $thumbnail;
    }

    /**
     * يجمع الملفات المرفوعة من حقل أو أكثر في الطلب كمصفوفة مسطّحة.
     *
     * @return array<int, UploadedFile>
     */
    public static function uploadsFrom(Request $request, string ...$keys): array
    {
        $uploads = [];
        foreach ($keys as $key) {
            foreach (Arr::flatten(Arr::wrap($request->file($key, []))) as $file) {
                if ($file instanceof UploadedFile) {
                    $uploads[] = $file;
                }
            }
        }

        return $uploads;
    }

    /**
     * يستبدل صورة الغلاف: يزيل الغلاف القديم من المعرض والقرص ويضيف الجديد في أول المعرض.
     */
    public function replaceThumbnail(Project $project, UploadedFile $file): void
    {
        $old = $this->normalize($project->getAttributes()['thumbnail'] ?? null);
        $images = $this->rawList($project, 'images');

        $new = $file->store('projects/thumbnails', 'public');

        if ($old !== null) {
            $images = array_values(array_diff($images, [$old]));
            $this->deleteLocal($old);
        }

        array_unshift($images, $new);

        $project->images = array_values(array_unique($images));
        $project->thumbnail = $new;
    }

    /**
     * إن لم يكن للمشروع مستند رئيسي، يُستخدم أول مستند من قائمة الملفات (كما كان السلوك سابقاً).
     */
    public function fillDocumentFallback(Project $project): void
    {
        if (!empty($project->getAttributes()['project_document'])) {
            return;
        }

        foreach ($this->rawList($project, 'files') as $file) {
            if (str_starts_with($file, 'projects/files/') || str_starts_with($file, 'projects/documents/')) {
                $project->project_document = $file;
                return;
            }
        }
    }

    /**
     * يحوّل قائمة مسارات/روابط إلى الصيغة المخزّنة (مسار نسبي أو رابط خارجي).
     *
     * @return array<int, string>
     */
    public function normalizeList(?array $items): array
    {
        if (!is_array($items)) {
            return [];
        }

        return array_values(array_unique(array_filter(array_map(fn ($item) => $this->normalize($item), $items))));
    }

    /**
     * يقرأ القيمة الخام للعمود (بدون الـ accessor الذي يحوّلها إلى روابط) ويطبّعها.
     *
     * @return array<int, string>
     */
    public function rawList(Project $project, string $attribute): array
    {
        $raw = $project->getAttributes()[$attribute] ?? null;
        $list = is_string($raw) ? json_decode($raw, true) : $raw;

        return $this->normalizeList(is_array($list) ? $list : []);
    }

    public function normalize(mixed $value): ?string
    {
        if (!is_string($value) || trim($value) === '') {
            return null;
        }

        $value = trim($value);

        if (str_starts_with($value, 'http://') || str_starts_with($value, 'https://')) {
            $path = parse_url($value, PHP_URL_PATH) ?? '';
            // رابط خارجي (مثل Unsplash) يُحفظ كما هو
            if (!str_starts_with($path, '/storage/') && !str_starts_with($path, '/media/')) {
                return $value;
            }
        }

        // إزالة أي query string (مثل ?v=) قبل المقارنة
        $value = explode('?', $value, 2)[0];

        return StorageUrl::diskPath($value);
    }

    private function deleteLocal(?string $path): void
    {
        // لا نحذف الروابط الخارجية، ولا أي ملف خارج مجلد المشاريع
        if (!$path || str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return;
        }

        if (!str_starts_with($path, 'projects/')) {
            return;
        }

        Storage::disk('public')->delete($path);
    }
}
