import { Link } from '@inertiajs/react';
import { FaGift } from 'react-icons/fa';
import { useTranslation } from '@/i18n';

/**
 * Subscriptions teaser: the 14-day free trial offered to students,
 * teachers and schools (no card required, no auto-renewal).
 */
export default function FreeTrialSection({ isAuthed = false, compact = false }) {
    const { t } = useTranslation();
    const ctaHref = isAuthed ? '/packages' : '/register';

    return (
        <div className={compact ? 'space-y-4' : 'space-y-6'}>
            <div className="flex flex-col items-start gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#5a7a00]">
                    {t('landingPage.freeTrial.eyebrow')}
                </span>
                <Link
                    href={ctaHref}
                    className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-5 py-2 text-sm font-bold text-sky-700 transition hover:bg-sky-100"
                >
                    {t('landingPage.freeTrial.startFree')}
                </Link>
                <h2 className={compact ? 'text-xl font-extrabold text-slate-900' : 'text-2xl font-extrabold text-slate-900 md:text-4xl'}>
                    {t('landingPage.freeTrial.title')}
                </h2>
                <p className={compact ? 'text-sm leading-relaxed text-gray-600' : 'max-w-3xl text-base leading-loose text-gray-600 md:text-lg'}>
                    {t('landingPage.freeTrial.description')}
                </p>
            </div>

            <div className={`rounded-3xl bg-gradient-to-br from-[#7ed957] to-[#45b51f] text-gray-900 shadow-md ${compact ? 'p-5' : 'p-6 md:p-8'}`}>
                <div className="flex items-start gap-3">
                    <FaGift className={compact ? 'mt-1 shrink-0 text-xl' : 'mt-1 shrink-0 text-2xl'} />
                    <div>
                        <h3 className={compact ? 'text-lg font-extrabold' : 'text-xl font-extrabold md:text-2xl'}>
                            {t('landingPage.freeTrial.cardTitle')}
                        </h3>
                        <p className={compact ? 'mt-2 text-sm font-semibold leading-relaxed' : 'mt-3 text-base font-semibold leading-relaxed md:text-lg'}>
                            {t('landingPage.freeTrial.cardDescription')}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
