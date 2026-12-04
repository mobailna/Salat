import React, { useState, useEffect } from 'react';
import { ARABIC_PRAYER_NAMES, DISPLAYED_PRAYERS } from '../api';
import {
  getNextPrayerInfo,
  formatTimeRemaining,
  formatTimeArabic,
  getArabicDayName,
} from '../utils';
import { LocationData, HijriDate, GregorianDate, AppSettings } from '../types';
import heroSanctuaryImg from '../assets/images/hero_sanctuary_1796394841704.jpg';
import {
  MapPin,
  Clock,
  Volume2,
  SlidersHorizontal,
  Moon,
  ChevronDown,
  ChevronUp,
  Globe2,
  BookOpen,
  CircleDot,
  Compass,
  Radio,
} from 'lucide-react';
import { motion } from 'motion/react';

interface PrayerDashboardProps {
  location: LocationData | null;
  prayerTimes: Record<string, string> | null;
  rawTimings: Record<string, string> | null;
  hijriDate: HijriDate | null;
  gregorianDate: GregorianDate | null;
  settings: AppSettings;
  onOpenCityPicker: () => void;
  onOpenAthanModal: (prayerName?: string, tab?: 'athan' | 'dua') => void;
  onOpenSettings: () => void;
  onNavigate?: (tab: 'prayer' | 'adhkar' | 'misbaha' | 'qibla' | 'quran' | 'names') => void;
}

export default function PrayerDashboard({
  location,
  prayerTimes,
  rawTimings,
  hijriDate,
  gregorianDate,
  settings,
  onOpenCityPicker,
  onOpenAthanModal,
  onOpenSettings,
  onNavigate,
}: PrayerDashboardProps) {
  const [timeLeft, setTimeLeft] = useState<{
    formatted: string;
    hours: number;
    minutes: number;
    seconds: number;
  }>({ formatted: '00:00:00', hours: 0, minutes: 0, seconds: 0 });

  const [nextPrayerData, setNextPrayerData] = useState<any>(null);
  const [showExtraTimings, setShowExtraTimings] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    const updateCountdown = () => {
      const info = getNextPrayerInfo(prayerTimes);
      setNextPrayerData(info);

      if (info && info.nextPrayerTime) {
        const now = new Date().getTime();
        const diff = info.nextPrayerTime.getTime() - now;
        setTimeLeft(formatTimeRemaining(diff));
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [prayerTimes]);

  if (!prayerTimes) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
        <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold">
          جاري جلب مواقيت الصلاة والتواريخ...
        </p>
      </div>
    );
  }

  const nextPrayerArabic = nextPrayerData
    ? ARABIC_PRAYER_NAMES[nextPrayerData.nextPrayerName] || nextPrayerData.nextPrayerName
    : '';
  const nextPrayerTimeStr =
    nextPrayerData && prayerTimes ? prayerTimes[nextPrayerData.nextPrayerName] : '';

  const todayGregorian = gregorianDate || {
    dayName: getArabicDayName(),
    day: new Date().getDate().toString(),
    monthName: 'أغسطس',
    month: (new Date().getMonth() + 1).toString(),
    year: new Date().getFullYear().toString(),
    date: `${new Date().getDate()}-${new Date().getMonth() + 1}-${new Date().getFullYear()}`,
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Location & Dual Date Strip (Clean Hairline Card, Zero Pill Clutter) */}
      <div className="bg-white dark:bg-[#131b22] rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center justify-between md:justify-start gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200/60 dark:border-emerald-900/60">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span>الموقع الحالي</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                  {location?.country || 'الدولة'}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                {location?.city || 'المدينة المختارة'}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCityPicker}
            className="md:hidden min-h-[44px] px-3.5 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Globe2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>تغيير</span>
          </button>
        </div>

        {/* Hijri & Gregorian Unboxed Metadata + Desktop City Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-stone-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
            <span className="font-serif text-base font-bold text-slate-800 dark:text-slate-100">
              {hijriDate
                ? `${todayGregorian.dayName}، ${hijriDate.day} ${hijriDate.month} ${hijriDate.year} هـ`
                : 'جاري التحميل...'}
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {todayGregorian.day} {todayGregorian.monthName} {todayGregorian.year} م
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenCityPicker}
            className="hidden md:flex min-h-[42px] px-4 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold rounded-xl text-xs items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>تغيير المدينة</span>
          </button>
        </div>
      </div>

      {/* Dominant Focal Anchor: Architectural Sanctuary Hero & Next Prayer Countdown */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-950 to-slate-950 text-white shadow-xl border border-emerald-800/40">
        {!heroImgFailed && (
          <img
            src={heroSanctuaryImg}
            alt="فناء مسجد هادئ وقت الفجر"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
        )}
        {/* Measured contrast scrim >= 4.5:1 */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-emerald-950/95 via-emerald-950/80 to-emerald-900/65"
        />

        <div className="relative z-10 p-5 sm:p-7 md:p-9 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-right">
            {/* Next Prayer Typography */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-emerald-200 font-medium">
                <Clock className="w-3.5 h-3.5 text-amber-300" />
                <span>الصلاة القادمة</span>
                <span aria-hidden="true">·</span>
                <span>{location?.city}</span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
                صلاة {nextPrayerArabic}
              </h2>

              <p className="text-sm text-emerald-100/90 font-medium tabular-nums">
                موعد الأذان:{' '}
                <span className="font-mono font-bold text-amber-300" dir="ltr">
                  {formatTimeArabic(nextPrayerTimeStr, settings.timeFormat)}
                </span>
              </p>
            </div>

            {/* Tabular Countdown Clock */}
            <div
              className="w-full sm:w-auto bg-black/35 backdrop-blur-md px-5 py-4 sm:px-7 sm:py-5 rounded-2xl border border-white/15 flex items-center justify-center gap-4 sm:gap-5"
              dir="ltr"
            >
              <div className="text-center min-w-[52px]">
                <span className="text-3xl sm:text-4xl font-mono font-extrabold text-white tabular-nums block leading-none">
                  {timeLeft.hours.toString().padStart(2, '0')}
                </span>
                <span className="text-[11px] text-emerald-200/85 font-sans font-medium mt-1.5 block">
                  ساعة
                </span>
              </div>
              <span className="text-2xl font-mono font-bold text-emerald-300/70 -mt-4">:</span>
              <div className="text-center min-w-[52px]">
                <span className="text-3xl sm:text-4xl font-mono font-extrabold text-white tabular-nums block leading-none">
                  {timeLeft.minutes.toString().padStart(2, '0')}
                </span>
                <span className="text-[11px] text-emerald-200/85 font-sans font-medium mt-1.5 block">
                  دقيقة
                </span>
              </div>
              <span className="text-2xl font-mono font-bold text-emerald-300/70 -mt-4">:</span>
              <div className="text-center min-w-[52px]">
                <span className="text-3xl sm:text-4xl font-mono font-extrabold text-amber-300 tabular-nums block leading-none">
                  {timeLeft.seconds.toString().padStart(2, '0')}
                </span>
                <span className="text-[11px] text-emerald-200/85 font-sans font-medium mt-1.5 block">
                  ثانية
                </span>
              </div>
            </div>
          </div>

          {/* Prayer Interval Progress Bar */}
          {nextPrayerData && (
            <div className="pt-4 border-t border-white/15">
              <div className="flex items-center justify-between text-xs text-emerald-100/85 font-medium mb-2">
                <span>
                  الصلاة السابقة: {ARABIC_PRAYER_NAMES[nextPrayerData.currentPrayerName] || ''}
                </span>
                <span className="font-mono tabular-nums text-amber-200">
                  {timeLeft.formatted}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-amber-300 to-emerald-400 transition-all duration-1000 ease-linear rounded-full"
                  style={{ width: `${nextPrayerData.progressPercent || 0}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Six Daily Prayers Grid */}
      <section aria-label="جدول مواقيت الصلاة اليومية">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {DISPLAYED_PRAYERS.map((prayerKey) => {
            const isNext = nextPrayerData?.nextPrayerName === prayerKey;
            const time = prayerTimes[prayerKey];

            return (
              <motion.div
                key={prayerKey}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.15 }}
                className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center transition-colors ${
                  isNext
                    ? 'bg-emerald-800 dark:bg-emerald-700 text-white border-emerald-700 shadow-md shadow-emerald-900/15'
                    : 'bg-white dark:bg-[#131b22] text-slate-900 dark:text-slate-100 border-stone-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className={`text-xs font-semibold ${
                      isNext ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {ARABIC_PRAYER_NAMES[prayerKey]}
                  </span>
                  {isNext && (
                    <span className="text-[10px] font-bold text-amber-300">· القادمة</span>
                  )}
                </div>
                <span
                  className="text-lg sm:text-xl font-extrabold font-mono tabular-nums tracking-tight"
                  dir="ltr"
                >
                  {formatTimeArabic(time, settings.timeFormat)}
                </span>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Athan & Post-Prayer Dua Control Strip */}
      <section className="bg-white dark:bg-[#131b22] p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200/60 dark:border-emerald-900/60">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              منبه الأذان وأدعية ما بعد الصلاة
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              يعمل الدعاء تلقائياً بعد الأذان بـ{' '}
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {settings.postPrayerDuaDelayMinutes}
              </span>{' '}
              دقائق · {settings.postPrayerDuaFiles?.length || 1} ملفات صوتية
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAthanModal(nextPrayerArabic, 'athan')}
            className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>صوت الأذان</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAthanModal(nextPrayerArabic, 'dua')}
            className="min-h-[44px] px-4 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>دعاء بعد الصلاة ({settings.postPrayerDuaDelayMinutes}د)</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="col-span-2 sm:col-span-1 min-h-[44px] px-4 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>ضبط المواقيت</span>
          </button>
        </div>
      </section>

      {/* Quick Sanctuary Shortcuts (Mobile-first grid) */}
      {onNavigate && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate('adhkar')}
            className="min-h-[68px] p-4 rounded-2xl bg-white dark:bg-[#131b22] border border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/60 text-right flex items-center gap-3 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
                الأذكار اليومية
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                الصباح والمساء
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('misbaha')}
            className="min-h-[68px] p-4 rounded-2xl bg-white dark:bg-[#131b22] border border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/60 text-right flex items-center gap-3 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <CircleDot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
                المسبحة الذكية
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                تسبيح ولمس تفاعلي
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('qibla')}
            className="min-h-[68px] p-4 rounded-2xl bg-white dark:bg-[#131b22] border border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/60 text-right flex items-center gap-3 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
                اتجاه القبلة
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                بوصلة حية وواقع معزز
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('quran')}
            className="min-h-[68px] p-4 rounded-2xl bg-white dark:bg-[#131b22] border border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/60 text-right flex items-center gap-3 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
                القرآن والإذاعة
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                بث مباشر وتلاوات
              </span>
            </div>
          </button>
        </section>
      )}

      {/* Extra Islamic Times Accordion (Qiyam, Imsak, Midnight) */}
      {rawTimings && (
        <section className="bg-white dark:bg-[#131b22] rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowExtraTimings(!showExtraTimings)}
            className="w-full min-h-[52px] px-5 py-3.5 flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Moon className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>مواقيت قيام الليل، الثلث الأخير، والإمساك</span>
            </div>
            {showExtraTimings ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showExtraTimings && (
            <div className="p-4 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-stone-100 dark:border-slate-800">
              <div className="p-3 bg-stone-50 dark:bg-slate-800/50 rounded-xl text-center">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                  الإمساك
                </span>
                <span
                  className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white"
                  dir="ltr"
                >
                  {formatTimeArabic(rawTimings['Imsak'] || '', settings.timeFormat)}
                </span>
              </div>
              <div className="p-3 bg-stone-50 dark:bg-slate-800/50 rounded-xl text-center">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                  منتصف الليل
                </span>
                <span
                  className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white"
                  dir="ltr"
                >
                  {formatTimeArabic(rawTimings['Midnight'] || '', settings.timeFormat)}
                </span>
              </div>
              <div className="p-3 bg-stone-50 dark:bg-slate-800/50 rounded-xl text-center">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                  الثلث الأول
                </span>
                <span
                  className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white"
                  dir="ltr"
                >
                  {formatTimeArabic(rawTimings['Firstthird'] || '', settings.timeFormat)}
                </span>
              </div>
              <div className="p-3 bg-emerald-50/80 dark:bg-emerald-950/40 rounded-xl text-center border border-emerald-200/70 dark:border-emerald-900">
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold block mb-1">
                  الثلث الأخير (القيام)
                </span>
                <span
                  className="text-sm font-bold font-mono tabular-nums text-emerald-800 dark:text-emerald-300"
                  dir="ltr"
                >
                  {formatTimeArabic(rawTimings['Lastthird'] || '', settings.timeFormat)}
                </span>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
