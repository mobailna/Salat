import React from 'react';
import { CALCULATION_METHODS } from '../data/cities';
import { AppSettings } from '../types';
import { Settings, Volume2, Vibrate, Clock, X, RotateCcw, Shuffle, Music } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  onOpenAthanModal?: (prayerName?: string, tab?: 'athan' | 'dua') => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onOpenAthanModal,
}: SettingsModalProps) {
  if (!isOpen) return null;

  const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onUpdateSettings({
      ...settings,
      [key]: value,
    });
  };

  const updateOffset = (prayer: keyof AppSettings['prayerOffsets'], change: number) => {
    onUpdateSettings({
      ...settings,
      prayerOffsets: {
        ...settings.prayerOffsets,
        [prayer]: (settings.prayerOffsets[prayer] || 0) + change,
      },
    });
  };

  const resetOffsets = () => {
    onUpdateSettings({
      ...settings,
      prayerOffsets: {
        Fajr: 0,
        Sunrise: 0,
        Dhuhr: 0,
        Asr: 0,
        Maghrib: 0,
        Isha: 0,
      },
    });
  };

  const prayerLabels: Record<keyof AppSettings['prayerOffsets'], string> = {
    Fajr: 'الفجر',
    Sunrise: 'الشروق',
    Dhuhr: 'الظهر',
    Asr: 'العصر',
    Maghrib: 'المغرب',
    Isha: 'العشاء',
  };

  const duaFilesCount = settings.postPrayerDuaFiles?.length || 1;
  const playMode = settings.postPrayerDuaPlayMode || 'random';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131b22] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 mb-1 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-200/70 dark:border-emerald-800/40">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                إعدادات التطبيق والمواقيت
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تخصيص طرق الحساب والأذان والأدعية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Calculation Method */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              طريقة حساب مواقيت الصلاة
            </label>
            <select
              value={settings.calculationMethod}
              onChange={(e) => updateSetting('calculationMethod', parseInt(e.target.value, 10))}
              className="w-full min-h-[48px] px-3.5 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {CALCULATION_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Madhab */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              المذهب الفقهي لحساب صلاة العصر
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updateSetting('madhab', 'shafi')}
                className={`min-h-[64px] p-3 rounded-2xl border text-center transition-all ${
                  settings.madhab === 'shafi'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold'
                    : 'bg-slate-50 dark:bg-[#0d141a] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <div className="text-sm font-bold">الشافعي والجمهور</div>
                <div className="text-[11px] opacity-75 mt-0.5">الظل يساوي طول القامة</div>
              </button>

              <button
                type="button"
                onClick={() => updateSetting('madhab', 'hanafi')}
                className={`min-h-[64px] p-3 rounded-2xl border text-center transition-all ${
                  settings.madhab === 'hanafi'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold'
                    : 'bg-slate-50 dark:bg-[#0d141a] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <div className="text-sm font-bold">المذهب الحنفي</div>
                <div className="text-[11px] opacity-75 mt-0.5">الظل مثلي طول القامة</div>
              </button>
            </div>
          </div>

          {/* Audio & Athan / Post-Prayer Dua Configuration */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Music className="w-4 h-4 text-emerald-600" />
                أصوات الأذان ودعاء ما بعد الصلاة
              </h3>
              {onOpenAthanModal && (
                <button
                  type="button"
                  onClick={() => onOpenAthanModal('الصلاة', 'dua')}
                  className="min-h-[36px] px-2.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline tabular-nums"
                >
                  إدارة الملفات ({duaFilesCount})
                </button>
              )}
            </div>

            <label className="min-h-[56px] flex items-center justify-between gap-3 p-3.5 bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/40 rounded-2xl cursor-pointer">
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 block">
                  تشغيل الأذان تلقائياً عند دخول الوقت
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                  {settings.customAthanName ? `الملف: ${settings.customAthanName}` : 'ملف الأذان المعتمد'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoAthanEnabled}
                onChange={(e) => updateSetting('autoAthanEnabled', e.target.checked)}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="min-h-[56px] flex items-center justify-between gap-3 p-3.5 bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200 dark:border-teal-800/40 rounded-2xl cursor-pointer">
              <div className="space-y-0.5">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 block">
                  تشغيل دعاء بعد الصلاة تلقائياً
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  تشغيل ملفات الأدعية المرفوعة بعد انقضاء الصلاة
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPostPrayerDuaEnabled}
                onChange={(e) => updateSetting('autoPostPrayerDuaEnabled', e.target.checked)}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer shrink-0"
              />
            </label>

            {/* Dua Playback Mode */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Shuffle className="w-3.5 h-3.5 text-emerald-600" />
                  نمط تشغيل الأدعية
                </span>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {duaFilesCount} ملفات متاحة
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => updateSetting('postPrayerDuaPlayMode', 'random')}
                  className={`min-h-[44px] px-2.5 rounded-xl border text-center transition-all text-xs font-bold ${
                    playMode === 'random'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-[#131b22] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  عشوائي
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting('postPrayerDuaPlayMode', 'sequential')}
                  className={`min-h-[44px] px-2.5 rounded-xl border text-center transition-all text-xs font-bold ${
                    playMode === 'sequential'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-[#131b22] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  بالتتابع
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting('postPrayerDuaPlayMode', 'single')}
                  className={`min-h-[44px] px-2.5 rounded-xl border text-center transition-all text-xs font-bold ${
                    playMode === 'single'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-[#131b22] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  ملف محدد
                </button>
              </div>
            </div>

            {/* Delay in Minutes */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  وقت دعاء بعد الصلاة
                </span>
                <span className="text-xs font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                  بعد {settings.postPrayerDuaDelayMinutes} د
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono tabular-nums text-slate-400">1 د</span>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="1"
                  value={settings.postPrayerDuaDelayMinutes}
                  onChange={(e) => updateSetting('postPrayerDuaDelayMinutes', parseInt(e.target.value, 10))}
                  className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <span className="text-[11px] font-mono tabular-nums text-slate-400">30 د</span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {[3, 5, 7, 10, 15].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updateSetting('postPrayerDuaDelayMinutes', m)}
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                      settings.postPrayerDuaDelayMinutes === m
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m === 5 ? '5 د (افتراضي)' : `${m} د`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preferences */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">التفضيلات والصوت</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="min-h-[52px] flex items-center justify-between p-3.5 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-slate-500" />
                  أصوات التسبيح
                </span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => updateSetting('soundEnabled', e.target.checked)}
                  className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                />
              </label>

              <label className="min-h-[52px] flex items-center justify-between p-3.5 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Vibrate className="w-4 h-4 text-slate-500" />
                  الاهتزاز التفاعلي
                </span>
                <input
                  type="checkbox"
                  checked={settings.hapticEnabled}
                  onChange={(e) => updateSetting('hapticEnabled', e.target.checked)}
                  className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Manual Minute Adjustments */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  التعديل اليدوي للمواقيت (بالدقائق)
                </h3>
                <p className="text-xs text-slate-400">للمطابقة مع مسجد الحي</p>
              </div>
              <button
                type="button"
                onClick={resetOffsets}
                className="min-h-[38px] px-2.5 text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة ضبط</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(prayerLabels) as Array<keyof AppSettings['prayerOffsets']>).map((p) => {
                const offset = settings.prayerOffsets[p] || 0;
                return (
                  <div
                    key={p}
                    className="p-2.5 px-3 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between"
                  >
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {prayerLabels[p]}
                    </span>
                    <div className="flex items-center gap-1.5" dir="ltr">
                      <button
                        type="button"
                        onClick={() => updateOffset(p, -1)}
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-white font-bold text-base flex items-center justify-center active:scale-95"
                        aria-label={`إنقاص ${prayerLabels[p]}`}
                      >
                        -
                      </button>
                      <span className="text-xs font-mono tabular-nums font-bold w-8 text-center text-emerald-600 dark:text-emerald-400">
                        {offset > 0 ? `+${offset}` : offset}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateOffset(p, 1)}
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-white font-bold text-base flex items-center justify-center active:scale-95"
                        aria-label={`زيادة ${prayerLabels[p]}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d141a]/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[46px] px-6 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm transition-colors"
          >
            حفظ وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
