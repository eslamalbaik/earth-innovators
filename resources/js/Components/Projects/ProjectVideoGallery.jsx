import { FaVideo } from 'react-icons/fa';
import { useTranslation } from '@/i18n';
import { getProjectVideos } from '@/utils/projectMedia';

/**
 * يعرض فيديوهات المشروع (المخزنة في files) بمشغّل فيديو.
 */
export default function ProjectVideoGallery({ project, className = '', titleClassName = '' }) {
    const { t } = useTranslation();
    const videos = getProjectVideos(project);

    if (videos.length === 0) {
        return null;
    }

    return (
        <div className={className}>
            <h3 className={titleClassName || 'mb-3 flex items-center gap-2 text-lg font-semibold text-gray-800'}>
                <FaVideo className="text-[#A3C042]" />
                {t('projectMedia.videosTitle', { count: videos.length })}
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {videos.map((src) => (
                    <video
                        key={src}
                        src={src}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full rounded-lg border border-gray-200 bg-black aspect-video"
                    />
                ))}
            </div>
        </div>
    );
}
