import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { useTranslation } from '@/i18n';
import {
    RiBuilding2Fill,
    RiRobotFill,
    RiBrainFill,
    RiSignalTowerFill,
    RiLeafFill,
    RiFlaskFill,
} from 'react-icons/ri';
import { FaCheckCircle, FaLightbulb } from 'react-icons/fa';

const AXES = [
    {
        icon: RiBuilding2Fill,
        ar: 'المدن المستدامة',
        en: 'Sustainable Cities',
        descAr: 'حلول تجعل مدننا أذكى وأخضر وألطف للعيش.',
        descEn: 'Solutions that make our cities smarter, greener and kinder to live in.',
        detailAr: 'من إدارة المياه والطاقة إلى النقل والمساحات الخضراء: مشاريع تعيد تصميم حيّك أو مدرستك أو مدينتك لتكون أكثر استدامة وراحة للناس.',
        detailEn: 'From water and energy management to transport and green spaces: projects that redesign your neighbourhood, school or city to be more sustainable and comfortable for people.',
        examplesAr: ['نظام ريّ ذكي لحديقة المدرسة يوفر المياه', 'خريطة تفاعلية للمسارات الآمنة للمشاة والدراجات', 'مبنى مدرسي يولّد طاقته من الشمس'],
        examplesEn: ['A smart irrigation system that saves water in the school garden', 'An interactive map of safe walking and cycling routes', 'A school building that generates its own solar power'],
        skillsAr: ['التفكير التصميمي', 'تحليل البيانات', 'العمل الجماعي'],
        skillsEn: ['Design thinking', 'Data analysis', 'Teamwork'],
        iconBg: 'bg-teal-500',
        cardBg: 'bg-teal-50',
    },
    {
        icon: RiRobotFill,
        ar: 'الروبوتات',
        en: 'Robotics',
        descAr: 'آلات ذكية تساعد الإنسان في البيت والمدرسة والعمل.',
        descEn: 'Smart machines that help people at home, at school and at work.',
        detailAr: 'من التصميم الميكانيكي إلى البرمجة والحساسات: مشاريع تبني فيها روبوتاً يحلّ مشكلة حقيقية من حولك.',
        detailEn: 'From mechanical design to programming and sensors: projects where you build a robot that solves a real problem around you.',
        examplesAr: ['روبوت يفرز النفايات القابلة لإعادة التدوير', 'ذراع آلية تساعد ذوي الهمم في المهام اليومية', 'روبوت يرشد الزوار داخل المدرسة'],
        examplesEn: ['A robot that sorts recyclable waste', 'A robotic arm that helps people of determination with daily tasks', 'A robot that guides visitors around the school'],
        skillsAr: ['البرمجة', 'التصميم الهندسي', 'حل المشكلات'],
        skillsEn: ['Programming', 'Engineering design', 'Problem solving'],
        iconBg: 'bg-teal-400',
        cardBg: 'bg-slate-50',
    },
    {
        icon: RiBrainFill,
        ar: 'الذكاء الاصطناعي',
        en: 'Artificial Intelligence',
        descAr: 'نماذج تتعلم وتساعد في التعليم والصحة والخدمات.',
        descEn: 'Models that learn and help in education, health and services.',
        detailAr: 'من جمع البيانات إلى تدريب النماذج واستخدامها بمسؤولية: مشاريع توظّف الذكاء الاصطناعي لخدمة الناس.',
        detailEn: 'From collecting data to training models and using them responsibly: projects that put AI to work for people.',
        examplesAr: ['مساعد ذكي يجيب عن أسئلة الطلاب في مادة دراسية', 'نموذج يتعرف على أمراض النباتات من صورها', 'تطبيق يحوّل لغة الإشارة إلى نص'],
        examplesEn: ['A smart assistant that answers students’ questions in a subject', 'A model that recognises plant diseases from photos', 'An app that turns sign language into text'],
        skillsAr: ['التفكير الحاسوبي', 'تحليل البيانات', 'أخلاقيات التقنية'],
        skillsEn: ['Computational thinking', 'Data analysis', 'Technology ethics'],
        iconBg: 'bg-violet-500',
        cardBg: 'bg-violet-50',
    },
    {
        icon: RiSignalTowerFill,
        ar: 'الفضاء',
        en: 'Space',
        descAr: 'استكشاف الكون والأقمار الصناعية ومستقبل الإنسان بين النجوم.',
        descEn: 'Exploring the universe, satellites and humanity’s future among the stars.',
        detailAr: 'من رصد السماء إلى تصميم الأقمار الصناعية والحياة خارج الأرض: مشاريع تأخذ فضولك إلى أبعد مدى.',
        detailEn: 'From stargazing to satellite design and life beyond Earth: projects that take your curiosity as far as it can go.',
        examplesAr: ['نموذج قمر صناعي صغير لرصد الطقس', 'محطة رصد فلكي بسيطة في المدرسة', 'تصميم مزرعة تعمل على سطح المريخ'],
        examplesEn: ['A small satellite model for weather monitoring', 'A simple astronomy observation station at school', 'A design for a farm that works on Mars'],
        skillsAr: ['البحث العلمي', 'النمذجة', 'التفكير النقدي'],
        skillsEn: ['Scientific research', 'Modelling', 'Critical thinking'],
        iconBg: 'bg-orange-500',
        cardBg: 'bg-orange-50',
    },
    {
        icon: RiLeafFill,
        ar: 'البيئة',
        en: 'Environment',
        descAr: 'حماية الطبيعة والمياه والهواء من أجل أجيال قادمة.',
        descEn: 'Protecting nature, water and air for generations to come.',
        detailAr: 'من تقليل النفايات إلى حماية التنوع الحيوي وجودة الهواء: مشاريع تترك أثراً إيجابياً على كوكبنا.',
        detailEn: 'From reducing waste to protecting biodiversity and air quality: projects that leave a positive mark on our planet.',
        examplesAr: ['حملة مدرسية لتقليل البلاستيك أحادي الاستخدام', 'جهاز بسيط لقياس جودة الهواء في الفصل', 'مشتل لإكثار النباتات المحلية'],
        examplesEn: ['A school campaign to cut single-use plastic', 'A simple device that measures classroom air quality', 'A nursery for growing native plants'],
        skillsAr: ['الوعي البيئي', 'القيادة المجتمعية', 'التواصل'],
        skillsEn: ['Environmental awareness', 'Community leadership', 'Communication'],
        iconBg: 'bg-[#A3C042]',
        cardBg: 'bg-green-50',
    },
    {
        icon: RiFlaskFill,
        ar: 'العلوم',
        en: 'Science',
        descAr: 'تجارب واكتشافات في الفيزياء والكيمياء والأحياء.',
        descEn: 'Experiments and discoveries in physics, chemistry and biology.',
        detailAr: 'من السؤال والفرضية إلى التجربة والنتيجة: مشاريع تتعلم فيها كيف يفكر العلماء وتكتشف بنفسك.',
        detailEn: 'From question and hypothesis to experiment and result: projects where you learn how scientists think and discover for yourself.',
        examplesAr: ['تجربة لتنقية المياه بمواد طبيعية', 'دراسة أثر الضوء على نمو النباتات', 'بطارية تعمل بمواد من المطبخ'],
        examplesEn: ['An experiment to purify water with natural materials', 'A study of how light affects plant growth', 'A battery made from kitchen materials'],
        skillsAr: ['المنهج العلمي', 'الملاحظة والتجريب', 'كتابة التقارير'],
        skillsEn: ['The scientific method', 'Observation and experimentation', 'Report writing'],
        iconBg: 'bg-cyan-500',
        cardBg: 'bg-cyan-50',
    },
];

export default function InnovationAxesSection({ isAuthed = false }) {
    const { language } = useTranslation();
    const isAr = language === 'ar';
    const [selected, setSelected] = useState(0);
    const active = AXES[selected];

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="text-center">
                <h2 className="text-2xl font-extrabold text-gray-900 md:text-3xl">
                    {isAr ? 'محاور الابتكار الستة' : 'The Six Innovation Axes'}
                </h2>
                <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-[#A3C042] to-[#8CA635]" />
                <p className="mt-3 text-lg font-bold text-gray-800">
                    {isAr ? 'أين ستزرع فكرتك؟' : 'Where will you plant your idea?'}
                </p>
                <p className="mx-auto mt-2 max-w-2xl text-sm text-gray-600 md:text-base">
                    {isAr
                        ? 'ستة محاور تغطي مستقبل الإمارات والمنطقة والعالم. اختر محوراً لترى ما يمكن أن تبنيه فيه — الأمثلة توضيحية لتلهمك البداية.'
                        : 'Six axes covering the future of the UAE, the region and the world. Pick an axis to see what you could build in it — the examples are illustrative, to inspire your start.'}
                </p>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
                {AXES.map((axis, i) => {
                    const Icon = axis.icon;
                    const isActive = i === selected;
                    return (
                        <button
                            type="button"
                            key={i}
                            onClick={() => setSelected(i)}
                            aria-pressed={isActive}
                            className={`group relative overflow-hidden rounded-2xl border ${isActive ? 'border-[#A3C042] ring-2 ring-[#A3C042]/40' : 'border-gray-100'} ${axis.cardBg} p-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg md:p-6`}
                        >
                            <div className="relative z-10 flex flex-col items-center">
                                {/* Rounded-xl icon tile — flat solid color like the design */}
                                <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-xl ${axis.iconBg} text-white shadow-md transition-transform duration-300 group-hover:scale-110`}>
                                    <Icon className="text-2xl" />
                                </div>
                                <h3 className="mb-1 text-sm font-bold text-gray-900 md:text-base">
                                    {isAr ? axis.ar : axis.en}
                                </h3>
                                <p className="text-xs text-gray-500 md:text-sm">
                                    {isAr ? axis.descAr : axis.descEn}
                                </p>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Selected axis details */}
            <div className={`rounded-2xl border border-gray-100 ${active.cardBg} p-5 md:p-8`}>
                <h3 className="text-lg font-extrabold text-gray-900 md:text-xl">
                    {isAr ? `محور ${active.ar}` : `${active.en} axis`}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-700 md:text-base">
                    {isAr ? active.detailAr : active.detailEn}
                </p>

                <div className="mt-5 grid gap-5 md:grid-cols-2">
                    <div>
                        <h4 className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-900">
                            <FaLightbulb className="text-amber-500" />
                            {isAr ? 'أمثلة مشاريع ملهمة' : 'Inspiring project examples'}
                        </h4>
                        <ul className="space-y-2">
                            {(isAr ? active.examplesAr : active.examplesEn).map((example) => (
                                <li key={example} className="flex items-start gap-2 text-sm text-gray-700">
                                    <FaCheckCircle className="mt-0.5 shrink-0 text-[#A3C042]" />
                                    {example}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h4 className="mb-2 text-sm font-bold text-gray-900">
                            {isAr ? 'مهارات ستطوّرها' : 'Skills you will develop'}
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {(isAr ? active.skillsAr : active.skillsEn).map((skill) => (
                                <span key={skill} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-700 shadow-sm">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                <Link
                    href={isAuthed ? '/dashboard' : '/register'}
                    className="mt-6 inline-flex items-center rounded-xl bg-[#A3C042] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#8CA635]"
                >
                    {isAr ? 'ابدأ مشروعك في تجربتك المجانية' : 'Start your project in your free trial'}
                </Link>
            </div>
        </div>
    );
}
