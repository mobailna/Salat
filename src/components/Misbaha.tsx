import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Volume2,
  VolumeX,
  Vibrate,
  Plus,
  Award,
  Maximize2,
  Minimize2,
  X,
  Target,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { soundFx } from '../utils/audio';
import { safeLocalStorageGet, safeLocalStorageSet } from '../utils/storage';

export interface DhikrPreset {
  id: string;
  phrase: string;
  virtue?: string;
  defaultTarget: number;
  category: 'daily' | 'prayer' | 'praise' | 'salawat' | 'custom';
}

const DEFAULT_PRESETS: DhikrPreset[] = [
  {
    id: 'post_prayer_seq',
    phrase: 'تسبيح ما بعد الصلاة (المائة كاملة)',
    virtue:
      'مَن سَبَّحَ في دُبُرِ كُلِّ صَلَاةٍ ثَلَاثًا وَثَلَاثِينَ، وَحَمِدَ ثَلَاثًا وَثَلَاثِينَ، وَكَبَّرَ ثَلَاثًا وَثَلَاثِينَ، وَتَمَامَ المِائَةِ: لَا إِلَهَ إِلَّا اللهُ...',
    defaultTarget: 100,
    category: 'prayer',
  },
  {
    id: 'subhanallah',
    phrase: 'سُبْحَانَ اللَّهِ',
    virtue: 'تُغرس له بها نخلة في الجنة وتُحط عنه الخطايا',
    defaultTarget: 33,
    category: 'praise',
  },
  {
    id: 'alhamdulillah',
    phrase: 'الْحَمْدُ لِلَّهِ',
    virtue: 'تملأ الميزان وأحب الكلام إلى الله',
    defaultTarget: 33,
    category: 'praise',
  },
  {
    id: 'lailahaillallah',
    phrase: 'لَا إِلَهَ إِلَّا اللَّهُ',
    virtue: 'أفضل الذكر وخير ما قال النبيون',
    defaultTarget: 100,
    category: 'praise',
  },
  {
    id: 'allahuakbar',
    phrase: 'اللَّهُ أَكْبَرُ',
    virtue: 'أحب الكلام إلى الله وأعظم التكبير',
    defaultTarget: 33,
    category: 'praise',
  },
  {
    id: 'istighfar',
    phrase: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    virtue: 'مَن لَزِمَ الاستغفارَ جَعَلَ اللهُ له من كلِّ ضيقٍ مَخرَجًا',
    defaultTarget: 100,
    category: 'daily',
  },
  {
    id: 'hawqala',
    phrase: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    virtue: 'كنز من كنوز الجنة',
    defaultTarget: 100,
    category: 'daily',
  },
  {
    id: 'salawat',
    phrase: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    virtue: 'من صلى عليَّ صلاةً صلى الله عليه بها عشراً',
    defaultTarget: 100,
    category: 'salawat',
  },
  {
    id: 'yunus',
    phrase: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    virtue: 'دعاء ذي النون: لم يدعُ به مسلم قط إلا استجاب الله له',
    defaultTarget: 33,
    category: 'daily',
  },
  {
    id: 'baqiyat',
    phrase: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    virtue: 'الباقيات الصالحات وأحب الكلام إلى الله',
    defaultTarget: 33,
    category: 'praise',
  },
];

type MisbahaSkin = 'beads' | 'ring' | 'dial' | 'fullscreen';
type SoundType = 'wood' | 'digital' | 'water' | 'beep' | 'off';

interface MisbahaProps {
  totalCount: number;
  onUpdateTotal: (newTotal: number) => void;
  soundEnabled: boolean;
  hapticEnabled: boolean;
}

export default function Misbaha({
  totalCount,
  onUpdateTotal,
  soundEnabled,
  hapticEnabled,
}: MisbahaProps) {
  const [presets, setPresets] = useState<DhikrPreset[]>(() => {
    const saved = safeLocalStorageGet('azkari_misbaha_presets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return DEFAULT_PRESETS;
  });

  const [selectedPresetId, setSelectedPresetId] = useState<string>('subhanallah');
  const [currentCount, setCurrentCount] = useState<number>(0);
  const [target, setTarget] = useState<number>(33);
  const [completedCycles, setCompletedCycles] = useState<number>(0);

  const [todayCount, setTodayCount] = useState<number>(() => {
    const todayKey = `azkari_tasbih_daily_${new Date().toISOString().slice(0, 10)}`;
    const saved = safeLocalStorageGet(todayKey);
    return parseInt(saved || '0', 10);
  });
  const [dailyGoal] = useState<number>(300);

  const [skin, setSkin] = useState<MisbahaSkin>('beads');
  const [soundType, setSoundType] = useState<SoundType>(soundEnabled ? 'wood' : 'off');
  const [vibrate, setVibrate] = useState<boolean>(hapticEnabled);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);

  const [newPhrase, setNewPhrase] = useState('');
  const [newVirtue, setNewVirtue] = useState('');
  const [newTarget, setNewTarget] = useState(33);

  const [sequenceStage, setSequenceStage] = useState<number>(0);

  const activePreset = presets.find((p) => p.id === selectedPresetId) || presets[0];

  useEffect(() => {
    safeLocalStorageSet('azkari_misbaha_presets', JSON.stringify(presets));
  }, [presets]);

  const getActivePhraseDisplay = () => {
    if (activePreset.id === 'post_prayer_seq') {
      if (sequenceStage === 0)
        return { title: 'سُبْحَانَ اللَّهِ', sub: 'المرحلة الأولى (33 مرة)', step: '1 / 4' };
      if (sequenceStage === 1)
        return { title: 'الْحَمْدُ لِلَّهِ', sub: 'المرحلة الثانية (33 مرة)', step: '2 / 4' };
      if (sequenceStage === 2)
        return { title: 'اللَّهُ أَكْبَرُ', sub: 'المرحلة الثالثة (33 مرة)', step: '3 / 4' };
      return {
        title:
          'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
        sub: 'تمام المائة (مرة واحدة)',
        step: '4 / 4',
      };
    }
    return { title: activePreset.phrase, sub: activePreset.virtue || '', step: '' };
  };

  const currentDisplay = getActivePhraseDisplay();

  const triggerMilestoneFeedback = (isFullCycle = false) => {
    if (soundType !== 'off') {
      soundFx.playMilestone();
    }
    if (vibrate && 'vibrate' in navigator) {
      try {
        navigator.vibrate([60, 40, 90, 40, 120]);
      } catch (e) {
        // Ignored
      }
    }
    if (isFullCycle) {
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 2600);
    }
  };

  const handleIncrement = () => {
    if (soundType !== 'off') {
      soundFx.playClick(soundType);
    }

    if (vibrate && 'vibrate' in navigator) {
      try {
        navigator.vibrate(25);
      } catch (e) {
        // Ignored
      }
    }

    const nextCount = currentCount + 1;
    setCurrentCount(nextCount);

    const newTotal = totalCount + 1;
    onUpdateTotal(newTotal);

    const todayKey = `azkari_tasbih_daily_${new Date().toISOString().slice(0, 10)}`;
    const newDaily = todayCount + 1;
    setTodayCount(newDaily);
    safeLocalStorageSet(todayKey, newDaily.toString());

    if (activePreset.id === 'post_prayer_seq') {
      if (sequenceStage === 0 && nextCount === 33) {
        setSequenceStage(1);
        setCurrentCount(0);
        triggerMilestoneFeedback();
        return;
      } else if (sequenceStage === 1 && nextCount === 33) {
        setSequenceStage(2);
        setCurrentCount(0);
        triggerMilestoneFeedback();
        return;
      } else if (sequenceStage === 2 && nextCount === 33) {
        setSequenceStage(3);
        setCurrentCount(0);
        triggerMilestoneFeedback();
        return;
      } else if (sequenceStage === 3 && nextCount === 1) {
        setSequenceStage(0);
        setCurrentCount(0);
        setCompletedCycles((c) => c + 1);
        triggerMilestoneFeedback(true);
        return;
      }
    }

    if (target > 0 && nextCount % target === 0) {
      setCompletedCycles((c) => c + 1);
      triggerMilestoneFeedback(true);
    }
  };

  const handleReset = () => {
    setCurrentCount(0);
    setSequenceStage(0);
  };

  const handleSelectPreset = (preset: DhikrPreset) => {
    setSelectedPresetId(preset.id);
    setTarget(preset.defaultTarget);
    setCurrentCount(0);
    setSequenceStage(0);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhrase.trim()) return;

    const customItem: DhikrPreset = {
      id: `custom_${Date.now()}`,
      phrase: newPhrase.trim(),
      virtue: newVirtue.trim() || undefined,
      defaultTarget: newTarget > 0 ? newTarget : 33,
      category: 'custom',
    };

    setPresets((prev) => [customItem, ...prev]);
    setSelectedPresetId(customItem.id);
    setTarget(customItem.defaultTarget);
    setCurrentCount(0);
    setNewPhrase('');
    setNewVirtue('');
    setShowCustomModal(false);
  };

  const progressPercent =
    target > 0 ? Math.min(100, Math.round(((currentCount % target || (currentCount > 0 && currentCount % target === 0 ? target : 0)) / target) * 100)) : 100;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Top Daily Streak Summary */}
      <div className="bg-white dark:bg-[#131b22] p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              المسبحة الإلكترونية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              تسبيحات اليوم:{' '}
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {todayCount}
              </span>{' '}
              · الإجمالي:{' '}
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                {totalCount}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomModal(true)}
            className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة ذكر</span>
          </button>
        </div>

        {/* Daily Goal Progress */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>الهدف اليومي ({dailyGoal} تسبيحة)</span>
            <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {Math.min(100, Math.round((todayCount / dailyGoal) * 100))}%
            </span>
          </div>
          <div className="w-full h-2 bg-stone-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, (todayCount / dailyGoal) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Responsive Split: Left Interactive Stage / Right Presets & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Tasbih Stage (Top on Mobile, Left/Primary on Desktop) */}
        <div className="lg:col-span-6 bg-white dark:bg-[#131b22] p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 flex flex-col items-center space-y-5 relative">
          {/* Skin & Audio Toolbar */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div className="flex bg-stone-100 dark:bg-slate-800/80 p-1 rounded-xl gap-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSkin('beads')}
                className={`min-h-[38px] px-3 rounded-lg transition-colors cursor-pointer ${
                  skin === 'beads'
                    ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                خرز
              </button>
              <button
                type="button"
                onClick={() => setSkin('ring')}
                className={`min-h-[38px] px-3 rounded-lg transition-colors cursor-pointer ${
                  skin === 'ring'
                    ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                خاتم
              </button>
              <button
                type="button"
                onClick={() => setSkin('dial')}
                className={`min-h-[38px] px-3 rounded-lg transition-colors cursor-pointer ${
                  skin === 'dial'
                    ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                قرص
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const types: SoundType[] = ['wood', 'digital', 'water', 'beep', 'off'];
                  const next = types[(types.indexOf(soundType) + 1) % types.length];
                  setSoundType(next);
                }}
                className="min-h-[40px] px-3 rounded-xl bg-stone-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                title="تبديل صوت التسبيح"
              >
                {soundType === 'off' ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>
                  {soundType === 'wood' && 'خشب'}
                  {soundType === 'digital' && 'رقمي'}
                  {soundType === 'water' && 'ماء'}
                  {soundType === 'beep' && 'نغمة'}
                  {soundType === 'off' && 'صامت'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setVibrate(!vibrate)}
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  vibrate
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                    : 'bg-stone-100 dark:bg-slate-800 text-slate-400 border-transparent'
                }`}
                title="الاهتزاز عند اللمس"
                aria-label="الاهتزاز عند اللمس"
              >
                <Vibrate className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setSkin(skin === 'fullscreen' ? 'beads' : 'fullscreen')}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-stone-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl cursor-pointer"
                title="وضع ملء الشاشة"
                aria-label="وضع ملء الشاشة"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Tasbih Canvas */}
          <div className="relative py-2 flex items-center justify-center">
            {skin === 'beads' && (
              <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center select-none">
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  {[...Array(33)].map((_, i) => {
                    const angle = (i * 360) / 33;
                    const mod = currentCount % 33;
                    const isActive = currentCount > 0 && mod === i;
                    const isPassed = mod > i;

                    return (
                      <div
                        key={i}
                        className="absolute flex items-center justify-center origin-center"
                        style={{
                          transform: `rotate(${angle}deg) translateY(-122px)`,
                        }}
                      >
                        <div
                          className={`w-3 h-3 rounded-full transition-transform duration-150 ${
                            isActive
                              ? 'bg-amber-500 scale-150 ring-4 ring-amber-400/30'
                              : isPassed
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-stone-300 dark:bg-slate-700'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleIncrement}
                  className="w-48 h-48 sm:w-52 sm:h-52 rounded-full bg-stone-50 dark:bg-slate-900 shadow-lg border-4 border-emerald-600/20 dark:border-emerald-500/30 flex flex-col items-center justify-center p-4 text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 z-10"
                >
                  {currentDisplay.step && (
                    <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                      {currentDisplay.step}
                    </span>
                  )}
                  <p className="font-serif text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 max-w-[160px] leading-snug line-clamp-2 mb-1">
                    {currentDisplay.title}
                  </p>
                  <span className="text-5xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums tracking-tight my-1">
                    {currentCount}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {target > 0 ? `الهدف: ${target}` : 'اضغط للتسبيح'}
                  </span>
                </motion.button>
              </div>
            )}

            {skin === 'ring' && (
              <div className="w-64 sm:w-72 bg-slate-900 p-6 rounded-3xl border-2 border-slate-700 shadow-xl flex flex-col items-center space-y-5 text-white select-none">
                <div className="w-full bg-[#8fa48f] dark:bg-[#708870] p-4 rounded-2xl border-2 border-[#5b735b] shadow-inner text-right">
                  <div className="flex justify-between items-center text-[11px] text-slate-900 font-mono font-bold mb-1">
                    <span>LAP: {completedCycles}</span>
                    <span>{target > 0 ? `GOAL: ${target}` : 'FREE'}</span>
                  </div>
                  <span className="text-5xl font-black font-mono tabular-nums tracking-widest text-slate-950 block text-center py-1">
                    {currentCount.toString().padStart(4, '0')}
                  </span>
                </div>

                <p className="font-serif text-sm font-bold text-slate-200 text-center line-clamp-2 max-w-[210px]">
                  {currentDisplay.title}
                </p>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={handleIncrement}
                  className="w-24 h-24 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg border-4 border-emerald-400/30 flex items-center justify-center cursor-pointer"
                >
                  تسبيح
                </motion.button>
              </div>
            )}

            {skin === 'dial' && (
              <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center select-none">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    className="text-stone-200 dark:text-slate-800"
                    strokeWidth="5"
                    stroke="currentColor"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    className="text-emerald-600 dark:text-emerald-500 transition-all duration-200 ease-out"
                    strokeWidth="5"
                    strokeDasharray={276.46}
                    strokeDashoffset={276.46 - (276.46 * progressPercent) / 100}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                  />
                </svg>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleIncrement}
                  className="absolute inset-5 rounded-full bg-stone-50 dark:bg-slate-900 shadow-lg border border-stone-200 dark:border-slate-800 flex flex-col items-center justify-center p-6 text-center cursor-pointer"
                >
                  <p className="font-serif text-base font-bold text-slate-900 dark:text-slate-100 max-w-[180px] leading-snug line-clamp-2 mb-2">
                    {currentDisplay.title}
                  </p>
                  <span className="text-5xl sm:text-6xl font-black text-emerald-700 dark:text-emerald-400 font-mono tabular-nums tracking-tight">
                    {currentCount}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {target > 0 ? `من ${target}` : 'اضغط للتسبيح'}
                  </span>
                </motion.button>
              </div>
            )}

            {/* Milestone Toast */}
            <AnimatePresence>
              {showCelebration && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="absolute -top-2 z-20 bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl shadow-lg flex items-center gap-2 text-xs"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-300" />
                  <span>تقبل الله! أتممت الدورة بنجاح</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Reset & Cycles Bar */}
          <div className="w-full flex items-center justify-between gap-3 pt-2 border-t border-stone-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-4 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-xl text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>تصفير الدورة</span>
            </button>

            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 tabular-nums">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>الدورات: {completedCycles}</span>
            </div>
          </div>
        </div>

        {/* Presets, Target & Virtue Panel */}
        <div className="lg:col-span-6 space-y-4">
          {/* Dhikr Presets List */}
          <div className="bg-white dark:bg-[#131b22] p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              اختر صيغة الذكر
            </h3>
            <div className="flex flex-wrap gap-2">
              {presets.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`min-h-[42px] py-2 px-3.5 rounded-xl text-xs font-semibold transition-colors border text-right cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-800 dark:bg-emerald-700 text-white border-emerald-800 dark:border-emerald-700'
                        : 'bg-stone-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 border-stone-200/80 dark:border-slate-700 hover:border-emerald-500/60'
                    }`}
                  >
                    {preset.phrase.length > 32 ? `${preset.phrase.slice(0, 32)}...` : preset.phrase}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Count Selector */}
          {activePreset.id !== 'post_prayer_seq' && (
            <div className="bg-white dark:bg-[#131b22] p-4 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>العدد المستهدف</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[33, 99, 100, 500, 1000, 0].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTarget(t);
                      setCurrentCount(0);
                    }}
                    className={`min-h-[40px] min-w-[44px] px-3 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer ${
                      target === t
                        ? 'bg-emerald-800 dark:bg-emerald-700 text-white'
                        : 'bg-stone-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t === 0 ? 'مفتوح' : t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Virtue Card */}
          {currentDisplay.sub && (
            <div className="bg-white dark:bg-[#131b22] p-5 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 space-y-2 text-right">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block">
                فضل هذا الذكر
              </span>
              <p className="font-serif text-base sm:text-lg text-slate-800 dark:text-slate-200 leading-relaxed">
                {currentDisplay.sub}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Tap Overlay */}
      {skin === 'fullscreen' && (
        <div
          onClick={handleIncrement}
          className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col items-center justify-between p-6 pt-safe pb-safe select-none cursor-pointer"
        >
          <div className="w-full max-w-2xl flex items-center justify-between pt-2">
            <span className="text-xs font-semibold text-emerald-400">
              المس الشاشة في أي مكان للتسبيح
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSkin('beads');
              }}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-200"
              aria-label="تصغير"
            >
              <Minimize2 className="w-5 h-5" />
            </button>
          </div>

          <div className="text-center space-y-4 max-w-md px-4">
            <p className="font-serif text-2xl sm:text-3xl font-bold text-emerald-400 leading-relaxed">
              {currentDisplay.title}
            </p>
            <span className="text-7xl sm:text-9xl font-black font-mono tabular-nums tracking-tight text-white block">
              {currentCount}
            </span>
          </div>

          <div className="w-full max-w-2xl flex items-center justify-between pb-4 text-xs text-slate-400">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleReset();
              }}
              className="min-h-[44px] px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl flex items-center gap-2 font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>تصفير</span>
            </button>
            <span className="font-mono tabular-nums">الدورات المكتملة: {completedCycles}</span>
          </div>
        </div>
      )}

      {/* Custom Dhikr Bottom Sheet / Modal */}
      <AnimatePresence>
        {showCustomModal && (
          <div
            onClick={() => setShowCustomModal(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#131b22] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 pb-safe shadow-2xl border-t sm:border border-stone-200 dark:border-slate-800 space-y-4"
            >
              <div className="w-10 h-1 bg-stone-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

              <div className="flex items-center justify-between border-b border-stone-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <span>إضافة ذكر مخصص</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddCustom} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                    نص الذكر أو التسبيح
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ"
                    value={newPhrase}
                    onChange={(e) => setNewPhrase(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                    فضل الذكر (اختياري)
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: يقال 100 مرة في الصباح"
                    value={newVirtue}
                    onChange={(e) => setNewVirtue(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                    العدد المستهدف للدورة
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    value={newTarget}
                    onChange={(e) => setNewTarget(parseInt(e.target.value, 10) || 33)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl text-sm font-mono focus:outline-none focus:border-emerald-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCustomModal(false)}
                    className="min-h-[48px] flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-sm cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="min-h-[48px] flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl text-sm cursor-pointer"
                  >
                    حفظ الذكر
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
