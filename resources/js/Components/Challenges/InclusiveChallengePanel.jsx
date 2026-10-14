import React, { useState } from 'react';
import axios from 'axios';
import { FaUniversalAccess, FaBrain, FaRobot, FaCheckCircle, FaUserFriends, FaCamera, FaMicrophone, FaPaintBrush, FaLayerGroup, FaSpinner } from 'react-icons/fa';

export default function InclusiveChallengePanel({
    data,
    setData,
    students = [],
    errors = {},
}) {
    const [isAdapting, setIsAdapting] = useState(false);
    const [adaptSuccess, setAdaptSuccess] = useState(false);
    const [aiIdea, setAiIdea] = useState('');

    const targetAudienceOptions = [
        { id: 'all', label: 'جميع الطلاب', icon: '👥' },
        { id: 'kids_6_9', label: 'الأطفال 6–9', icon: '🧒' },
        { id: 'kids_10_13', label: 'الأطفال 10–13', icon: '👦' },
        { id: 'teens_14_17', label: 'اليافعون 14–17', icon: '🧑' },
        { id: 'autism', label: 'الأطفال ذوو التوحد', icon: '🧩' },
        { id: 'learning_difficulties', label: 'الطلاب ذوو صعوبات التعلم', icon: '📖' },
        { id: 'people_of_determination', label: 'أصحاب الهمم', icon: '♿' },
        { id: 'gifted', label: 'الموهوبون', icon: '💡' },
        { id: 'inclusive_all', label: 'تحدٍ شامل', icon: '🌈' },
    ];

    const participationModeOptions = [
        { id: 'independent', label: 'مشاركة مستقلة' },
        { id: 'individual', label: 'فردية' },
        { id: 'pair', label: 'ثنائية' },
        { id: 'group', label: 'جماعية' },
        { id: 'with_teacher', label: 'بمساعدة المعلم' },
        { id: 'with_parent', label: 'بمساعدة ولي الأمر' },
        { id: 'with_buddy', label: 'مع زميل داعم' },
    ];

    const submissionModalityOptions = [
        { id: 'drawing', label: 'رسم', icon: '🎨' },
        { id: 'image', label: 'صورة', icon: '📷' },
        { id: 'model_photo', label: 'نموذج/مجسم', icon: '🧱' },
        { id: 'video', label: 'فيديو', icon: '🎥' },
        { id: 'audio', label: 'تسجيل صوتي', icon: '🎙️' },
        { id: 'text', label: 'نص', icon: '📝' },
        { id: 'hands_on', label: 'مشروع عملي', icon: '🛠️' },
        { id: 'file', label: 'ملف إلكتروني', icon: '📁' },
        { id: 'presentation', label: 'عرض تقديمي', icon: '📊' },
        { id: 'multi', label: 'أكثر من طريقة', icon: '✨' },
    ];

    const accessibilityOptions = [
        { id: 'visual_instructions', label: 'تعليمات بصرية' },
        { id: 'short_steps', label: 'خطوات قصيرة' },
        { id: 'extra_time', label: 'وقت إضافي' },
        { id: 'allow_retry', label: 'إمكانية إعادة المحاولة' },
        { id: 'no_writing_required', label: 'لا يتطلب الكتابة' },
        { id: 'no_speaking_required', label: 'لا يتطلب الكلام' },
        { id: 'allow_assistance', label: 'يسمح بالمساعدة' },
        { id: 'calm_environment', label: 'بيئة هادئة' },
        { id: 'reduced_sensory', label: 'تقليل المثيرات البصرية/الحسية' },
        { id: 'audio_instructions', label: 'تعليمات صوتية' },
        { id: 'picture_instructions', label: 'تعليمات مصورة' },
    ];

    const supportLevels = [
        { id: 'independent', label: 'مستقل', desc: 'الطفل ينفذ التحدي بمفرده تماماً' },
        { id: 'light', label: 'دعم بسيط', desc: 'تعليمات أو تذكير بسيط من المعلم' },
        { id: 'medium', label: 'دعم متوسط', desc: 'مساعدة وإرشاد أثناء بعض مراحل التنفيذ' },
        { id: 'intensive', label: 'دعم مكثف', desc: 'مشاركة المعلم أو ولي الأمر المباشرة في تنفيذ المهمة' },
    ];

    // تكييف وإنشاء المشروع/التحدي بالذكاء الاصطناعي
    const handleAiAdapt = async () => {
        setIsAdapting(true);
        setAdaptSuccess(false);
        try {
            const res = await axios.post('/teacher/challenges/ai-adapt', {
                idea: aiIdea || data.title_ar || data.title || '',
                title: data.title,
                title_ar: data.title_ar,
                objective: data.objective,
                objective_ar: data.objective_ar,
                description: data.description,
                description_ar: data.description_ar,
                instructions: data.instructions,
                instructions_ar: data.instructions_ar,
                category: data.category,
            });

            if (res.data?.success && res.data?.data) {
                const d = res.data.data;
                setData((prev) => ({
                    ...prev,
                    title: d.title || prev.title,
                    title_ar: d.title_ar || prev.title_ar,
                    objective: d.objective || prev.objective,
                    objective_ar: d.objective_ar || prev.objective_ar,
                    description: d.description || prev.description,
                    description_ar: d.description_ar || prev.description_ar,
                    instructions: d.instructions || prev.instructions,
                    instructions_ar: d.instructions_ar || prev.instructions_ar,
                    category: d.category || prev.category,
                    challenge_type: d.challenge_type || prev.challenge_type,
                    simplified_steps: d.simplified_steps || prev.simplified_steps,
                    accessibility_requirements: Array.from(new Set([
                        ...(prev.accessibility_requirements || []),
                        ...(d.recommended_accessibility || []),
                    ])),
                    submission_modalities: Array.from(new Set([
                        ...(prev.submission_modalities || []),
                        ...(d.recommended_submission_modalities || []),
                    ])),
                    target_audiences: Array.from(new Set([
                        ...(prev.target_audiences || []),
                        'autism',
                        'learning_difficulties',
                    ])),
                    support_level_required: d.support_level_required || 'medium',
                    inclusive_readiness: d.inclusive_readiness || 'yes',
                }));
                setAdaptSuccess(true);
                setTimeout(() => setAdaptSuccess(false), 7000);
            }
        } catch (err) {
            console.error('Failed to adapt challenge:', err);
        } finally {
            setIsAdapting(false);
        }
    };

    const toggleArrayItem = (key, val) => {
        const current = data[key] || [];
        if (current.includes(val)) {
            setData(key, current.filter((item) => item !== val));
        } else {
            setData(key, [...current, val]);
        }
    };

    const handleStepChange = (stepKey, value) => {
        setData('simplified_steps', {
            ...(data.simplified_steps || {}),
            [stepKey]: value,
        });
    };

    return (
        <div className="mt-8 border-t-2 border-indigo-100 pt-6">
            {/* Header with AI Action */}
            <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-blue-50 border border-indigo-200 rounded-2xl p-5 mb-6 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-md text-2xl flex-shrink-0">
                            <FaUniversalAccess />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 flex-wrap">
                                <span>تكييف وإنشاء المشاريع الدامجة بـ AI</span>
                                <span className="text-xs bg-indigo-100 text-indigo-700 font-semibold px-2.5 py-0.5 rounded-full">
                                    للأطفال ذوي التوحد وصعوبات التعلم
                                </span>
                            </h3>
                            <p className="text-sm text-gray-600 mt-0.5">
                                ينشئ الذكاء الاصطناعي تفاصيل المشروع بالكامل، ويكيفه بخطوات مبسطة وسهلة تناسب قدرات الأطفال مباشرة.
                            </p>
                        </div>
                    </div>
                </div>

                {/* AI Prompt Input & Action Button */}
                <div className="mt-4 pt-4 border-t border-indigo-200/60">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <div className="relative flex-1">
                            <input
                                type="text"
                                value={aiIdea}
                                onChange={(e) => setAiIdea(e.target.value)}
                                placeholder="💡 اكتب فكرة أو موضوع المشروع (اختياري، مثلاً: روبوت كرتوني، فرز النفايات، زراعة بذرة...)"
                                className="w-full text-sm rounded-xl border-indigo-200 bg-white placeholder-indigo-300 focus:border-indigo-500 focus:ring-indigo-500 py-2.5 px-3.5 shadow-sm"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleAiAdapt}
                            disabled={isAdapting}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white font-bold rounded-xl shadow-md transition disabled:opacity-50 text-sm whitespace-nowrap cursor-pointer hover:shadow-lg"
                        >
                            {isAdapting ? (
                                <>
                                    <FaSpinner className="animate-spin text-base" />
                                    <span>جاري إنشاء وتكييف المشروع بالذكاء الاصطناعي...</span>
                                </>
                            ) : (
                                <>
                                    <FaRobot className="text-base" />
                                    <span>تكييف مشاريع وإنشاؤها بالذكاء الاصطناعي 🪄</span>
                                </>
                            )}
                        </button>
                    </div>
                    <p className="text-[11px] text-indigo-700 mt-1.5 flex items-center gap-1">
                        <span>⚡</span>
                        <span>بمجرد الضغط، سينشئ الذكاء الاصطناعي العنوان، الأهداف، الوصف، التعليمات، ويكيف الخطوات الخمس والإتاحة فوراً.</span>
                    </p>
                </div>

                {adaptSuccess && (
                    <div className="mt-4 p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-sm flex items-center gap-2.5 shadow-sm animate-fade-in">
                        <FaCheckCircle className="text-emerald-600 text-lg flex-shrink-0" />
                        <span>
                            <strong>تم إنشاء وتكييف المشروع بالذكاء الاصطناعي بنجاح!</strong> تم ملء العنوان، الهدف، الوصف، التعليمات، والخطوات المبسطة الخمس بنجاح.
                        </span>
                    </div>
                )}
            </div>

            {/* 1. الفئة المستهدفة */}
            <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <label className="block text-sm font-bold text-gray-800 mb-2">
                    🎯 1. الفئة المستهدفة (من يستطيع المشاركة؟)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                    تصف من يستطيع المشاركة في التحدي لضمان توجيهه بدقة للفئة المناسبة.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {targetAudienceOptions.map((opt) => {
                        const checked = (data.target_audiences || []).includes(opt.id);
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleArrayItem('target_audiences', opt.id)}
                                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm text-right transition cursor-pointer ${
                                    checked
                                        ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-bold shadow-xs'
                                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                <span className="text-base">{opt.icon}</span>
                                <span className="truncate">{opt.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 2. تخصيص التحدي لطلاب محددين */}
            {students.length > 0 && (
                <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <label className="block text-sm font-bold text-gray-800 mb-2">
                        👥 تخصيص التحدي لطلاب معينين (اختياري)
                    </label>
                    <p className="text-xs text-gray-500 mb-3">
                        يمكنك حصر التحدي على طلاب محددين لديهم توحد أو صعوبة تعلم أو تركه متاحاً لجميع طلاب الفئة.
                    </p>
                    <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 p-2">
                        {students.map((st) => {
                            const isSelected = (data.assigned_student_ids || []).includes(st.id);
                            const hasProfile = Boolean(st.special_needs_profile);
                            return (
                                <div
                                    key={st.id}
                                    onClick={() => toggleArrayItem('assigned_student_ids', st.id)}
                                    className={`flex items-center justify-between p-2 rounded cursor-pointer transition ${
                                        isSelected ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-gray-50 text-gray-800'
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            readOnly
                                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <span className="text-sm font-medium">{st.name}</span>
                                        {st.grade && (
                                            <span className="text-xs text-gray-500">
                                                (الصف {st.grade})
                                            </span>
                                        )}
                                    </div>
                                    {hasProfile && (
                                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">
                                            مسار دامج 🧩
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 3. نمط المشاركة */}
            <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <label className="block text-sm font-bold text-gray-800 mb-2">
                    🤝 2. نمط المشاركة (Participation Style)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {participationModeOptions.map((opt) => {
                        const checked = (data.participation_modes || []).includes(opt.id);
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleArrayItem('participation_modes', opt.id)}
                                className={`px-3 py-2 rounded-lg border text-xs sm:text-sm text-center transition cursor-pointer ${
                                    checked
                                        ? 'bg-blue-50 border-blue-400 text-blue-900 font-bold'
                                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 4. طريقة تقديم الحل */}
            <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <label className="block text-sm font-bold text-gray-800 mb-2">
                    📤 3. طريقة تقديم الحل (Submission Modalities)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                    مهم جداً للتوحد وأصحاب الهمم: يمكن للطفل تسليم الحل بالرسم أو المجسم أو التسجيل الصوتي.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {submissionModalityOptions.map((opt) => {
                        const checked = (data.submission_modalities || []).includes(opt.id);
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleArrayItem('submission_modalities', opt.id)}
                                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm transition cursor-pointer ${
                                    checked
                                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                <span>{opt.icon}</span>
                                <span className="truncate">{opt.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 5. متطلبات الإتاحة والجاهزية الشاملة */}
            <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <label className="text-sm font-bold text-gray-800">
                        ♿ 4. متطلبات الإتاحة (Accessibility & Inclusion)
                    </label>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600">مهيأ للمشاركة الشاملة:</span>
                        <select
                            value={data.inclusive_readiness || 'yes'}
                            onChange={(e) => setData('inclusive_readiness', e.target.value)}
                            className="text-xs font-semibold rounded-md border-gray-300 py-1 pr-7 pl-2 focus:ring-indigo-500 focus:border-indigo-500"
                        >
                            <option value="yes">نعم ✅</option>
                            <option value="partially">جزئياً ⚠️</option>
                            <option value="no">لا ❌</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {accessibilityOptions.map((opt) => {
                        const checked = (data.accessibility_requirements || []).includes(opt.id);
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleArrayItem('accessibility_requirements', opt.id)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs text-right transition cursor-pointer ${
                                    checked
                                        ? 'bg-purple-50 border-purple-400 text-purple-900 font-semibold'
                                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                                }`}
                            >
                                ✓ {opt.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 6. التعليمات المبسطة للطفل (فكر، اصنع، جرب، صور، أرسل) */}
            <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <label className="block text-sm font-bold text-gray-800 mb-2">
                    🚀 5. مهمتك يا بطل (التعليمات المبسطة للطفل)
                </label>
                <p className="text-xs text-gray-500 mb-4">
                    بدل النص الإنشائي المعقد، تظهر هذه الخطوات الـ 5 الممتعة والموجزة للطفل ذو التوحد وصعوبات التعلم.
                </p>

                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm shrink-0">
                            1 🧠
                        </span>
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="1. فكّر: ما المشكلة؟ تخيل فكرة ذكية..."
                                value={data.simplified_steps?.think || ''}
                                onChange={(e) => handleStepChange('think', e.target.value)}
                                className="w-full text-sm rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm shrink-0">
                            2 🛠️
                        </span>
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="2. اصنع: صمم حلاً أو ارسم نموذجاً..."
                                value={data.simplified_steps?.make || ''}
                                onChange={(e) => handleStepChange('make', e.target.value)}
                                className="w-full text-sm rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 font-bold flex items-center justify-center text-sm shrink-0">
                            3 🔬
                        </span>
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="3. جرّب: اختبر فكرتك وتأكد منها..."
                                value={data.simplified_steps?.test || ''}
                                onChange={(e) => handleStepChange('test', e.target.value)}
                                className="w-full text-sm rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-sm shrink-0">
                            4 📸
                        </span>
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="4. صوّر: صوّر إنجازك أو سجّل صوتك..."
                                value={data.simplified_steps?.photo || ''}
                                onChange={(e) => handleStepChange('photo', e.target.value)}
                                className="w-full text-sm rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center text-sm shrink-0">
                            5 🚀
                        </span>
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="5. أرسل: شارك عملك الرائع ليراه المعلم..."
                                value={data.simplified_steps?.send || ''}
                                onChange={(e) => handleStepChange('send', e.target.value)}
                                className="w-full text-sm rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* 7. مستوى الدعم المطلوب */}
            <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <label className="block text-sm font-bold text-gray-800 mb-2">
                    📶 6. مستوى الدعم المتوقع (Support Level Required)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                    يصف درجة المساعدة المتوقعة لتتبع تطور استقلالية الطفل عبر الزمن.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {supportLevels.map((lvl) => {
                        const checked = (data.support_level_required || 'medium') === lvl.id;
                        return (
                            <div
                                key={lvl.id}
                                onClick={() => setData('support_level_required', lvl.id)}
                                className={`p-3 rounded-xl border cursor-pointer transition text-right ${
                                    checked
                                        ? 'bg-indigo-50 border-indigo-500 shadow-xs'
                                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-bold text-sm text-gray-900">{lvl.label}</span>
                                    <input
                                        type="radio"
                                        checked={checked}
                                        readOnly
                                        className="text-indigo-600 focus:ring-indigo-500"
                                    />
                                </div>
                                <p className="text-xs text-gray-500 leading-relaxed">{lvl.desc}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
