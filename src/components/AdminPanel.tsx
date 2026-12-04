import React, { useState, useEffect } from 'react';
import { DhikrItem, DuaItem, AppState, QuranStation } from '../types';
import {
  Shield,
  Plus,
  Trash2,
  Download,
  Upload,
  BarChart3,
  BookOpen,
  Heart,
  RefreshCw,
  X,
  Check,
  Save,
  Radio,
} from 'lucide-react';
import { ADHKAR_CATEGORIES } from '../data/adhkarData';
import { QURAN_RADIO_STATIONS } from '../data/quranAudio';
import { safeLocalStorageGet, safeLocalStorageSet } from '../utils/storage';

const LOCAL_STORAGE_STATIONS_KEY = 'azkari_custom_radio_stations';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  state: AppState;
  onAddDhikr: (dhikr: DhikrItem) => void;
  onDeleteDhikr: (id: string) => void;
  onAddDua: (dua: DuaItem) => void;
  onDeleteDua: (id: string) => void;
  onRestoreData: (backup: any) => void;
}

export default function AdminPanel({
  isOpen,
  onClose,
  state,
  onAddDhikr,
  onDeleteDhikr,
  onAddDua,
  onDeleteDua,
  onRestoreData,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'adhkar' | 'duas' | 'radio' | 'backup'>('overview');

  const [newDhikrText, setNewDhikrText] = useState('');
  const [newDhikrCount, setNewDhikrCount] = useState(1);
  const [newDhikrCat, setNewDhikrCat] = useState('morning');
  const [newDhikrRef, setNewDhikrRef] = useState('');
  const [newDhikrReward, setNewDhikrReward] = useState('');

  const [newDuaTitle, setNewDuaTitle] = useState('');
  const [newDuaText, setNewDuaText] = useState('');
  const [newDuaRef, setNewDuaRef] = useState('');
  const [newDuaCat] = useState('quran');

  const [stations, setStations] = useState<QuranStation[]>(() => {
    try {
      const saved = safeLocalStorageGet(LOCAL_STORAGE_STATIONS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return QURAN_RADIO_STATIONS;
  });

  const [newStationName, setNewStationName] = useState('');
  const [newStationReciter, setNewStationReciter] = useState('');
  const [newStationUrl, setNewStationUrl] = useState('');
  const [confirmResetStations, setConfirmResetStations] = useState(false);

  const [notification, setNotification] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfirmResetStations(false);
      try {
        const saved = safeLocalStorageGet(LOCAL_STORAGE_STATIONS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) setStations(parsed);
        }
      } catch {}
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showNotice = (text: string, tone: 'success' | 'error' = 'success') => {
    setNotification({ text, tone });
    setTimeout(() => setNotification(null), 3500);
  };

  const handleCreateDhikr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDhikrText.trim()) return;

    const item: DhikrItem = {
      id: `custom_dhikr_${Date.now()}`,
      text: newDhikrText.trim(),
      count: Number(newDhikrCount) || 1,
      category: newDhikrCat,
      reference: newDhikrRef.trim() || 'مصدر مخصص',
      reward: newDhikrReward.trim() || undefined,
    };

    onAddDhikr(item);
    setNewDhikrText('');
    setNewDhikrRef('');
    setNewDhikrReward('');
    showNotice('تمت إضافة الذكر بنجاح إلى قاعدة البيانات المحلية');
  };

  const handleCreateDua = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDuaText.trim() || !newDuaTitle.trim()) return;

    const item: DuaItem = {
      id: `custom_dua_${Date.now()}`,
      title: newDuaTitle.trim(),
      text: newDuaText.trim(),
      category: newDuaCat,
      reference: newDuaRef.trim() || 'مأثور',
    };

    onAddDua(item);
    setNewDuaTitle('');
    setNewDuaText('');
    setNewDuaRef('');
    showNotice('تمت إضافة الدعاء بنجاح إلى قاعدة البيانات المحلية');
  };

  const handleCreateStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStationName.trim() || !newStationUrl.trim()) return;

    let validUrl = newStationUrl.trim();
    if (!validUrl.startsWith('http://') && !validUrl.startsWith('https://')) {
      validUrl = `https://${validUrl}`;
    }

    const newStation: QuranStation = {
      id: `station_${Date.now()}`,
      name: newStationName.trim(),
      reciter: newStationReciter.trim() || 'بث مباشر 24/7',
      streamUrl: validUrl,
    };

    const updated = [newStation, ...stations];
    setStations(updated);
    safeLocalStorageSet(LOCAL_STORAGE_STATIONS_KEY, JSON.stringify(updated));
    setNewStationName('');
    setNewStationReciter('');
    setNewStationUrl('');
    showNotice(`تمت إضافة إذاعة «${newStation.name}» بنجاح`);
  };

  const handleDeleteStation = (stationId: string) => {
    const updated = stations.filter((s) => s.id !== stationId);
    setStations(updated);
    safeLocalStorageSet(LOCAL_STORAGE_STATIONS_KEY, JSON.stringify(updated));
    showNotice('تم حذف الإذاعة');
  };

  const handleRestoreStations = () => {
    if (!confirmResetStations) {
      setConfirmResetStations(true);
      setTimeout(() => setConfirmResetStations(false), 4000);
      return;
    }
    setStations(QURAN_RADIO_STATIONS);
    safeLocalStorageSet(LOCAL_STORAGE_STATIONS_KEY, JSON.stringify(QURAN_RADIO_STATIONS));
    setConfirmResetStations(false);
    showNotice('تمت استعادة الإذاعات الافتراضية');
  };

  const handleExportBackup = () => {
    const backupData = {
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      customDhikrs: state.customDhikrs,
      customDuas: state.customDuas,
      customStations: stations,
      tasbihTotal: state.tasbihTotal,
      tasbihHistory: state.tasbihHistory,
      favorites: state.favorites,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `azkari_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('تم تصدير النسخة الاحتياطية بنجاح');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        onRestoreData(json);
        if (json.customStations && Array.isArray(json.customStations)) {
          setStations(json.customStations);
          safeLocalStorageSet(LOCAL_STORAGE_STATIONS_KEY, JSON.stringify(json.customStations));
        }
        showNotice('تمت استعادة البيانات بنجاح!');
      } catch {
        showNotice('ملف النسخ الاحتياطي غير صالح', 'error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131b22] w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 mb-1 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-[#0b1f18] text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">إدارة محتوى أذكاري</h2>
              <p className="text-xs text-slate-300">الأذكار المخصصة والإذاعات والنسخ الاحتياطي</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice Alert */}
        {notification && (
          <div
            className={`px-4 py-2.5 text-xs font-bold text-center flex items-center justify-center gap-2 ${
              notification.tone === 'error'
                ? 'bg-red-600 text-white'
                : 'bg-emerald-700 text-white'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>{notification.text}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex p-2 bg-slate-100 dark:bg-[#0d141a] border-b border-slate-200 dark:border-slate-800 gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'overview'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>الإحصائيات</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('adhkar')}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all tabular-nums ${
              activeTab === 'adhkar'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>الأذكار ({state.customDhikrs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('duas')}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all tabular-nums ${
              activeTab === 'duas'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>الأدعية ({state.customDuas.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('radio')}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all tabular-nums ${
              activeTab === 'radio'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>الإذاعات ({stations.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'backup'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Save className="w-4 h-4" />
            <span>النسخ والبيانات</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 rounded-2xl text-center">
                  <span className="text-2xl font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                    {state.tasbihTotal}
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                    مجموع التسبيحات
                  </p>
                </div>
                <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 rounded-2xl text-center">
                  <span className="text-2xl font-black tabular-nums text-amber-600 dark:text-amber-400">
                    {state.customDhikrs.length + 30}
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                    إجمالي الأذكار
                  </p>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 rounded-2xl text-center">
                  <span className="text-2xl font-black tabular-nums text-blue-600 dark:text-blue-400">
                    {state.customDuas.length + 13}
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                    إجمالي الأدعية
                  </p>
                </div>
                <div className="p-4 bg-teal-50 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/40 rounded-2xl text-center">
                  <span className="text-2xl font-black tabular-nums text-teal-600 dark:text-teal-400">
                    {stations.length}
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                    الإذاعات النشطة
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">معلومات الحساب المحلي</h4>
                <div className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span>الموقع الجغرافي النشط</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {state.location?.city} · {state.location?.country}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span>طريقة حساب المواقيت</span>
                    <span className="font-bold tabular-nums">كود {state.settings.calculationMethod}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>البث الافتراضي</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 truncate" dir="ltr">
                      qurango.net/radio/tarateel
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Manage Adhkar */}
          {activeTab === 'adhkar' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateDhikr}
                className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  إضافة ذكر جديد
                </h4>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    نص الذكر
                  </label>
                  <textarea
                    rows={3}
                    value={newDhikrText}
                    onChange={(e) => setNewDhikrText(e.target.value)}
                    placeholder="اكتب نص الذكر هنا..."
                    required
                    className="w-full p-3 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      القسم
                    </label>
                    <select
                      value={newDhikrCat}
                      onChange={(e) => setNewDhikrCat(e.target.value)}
                      className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    >
                      {ADHKAR_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      عدد التكرار
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={newDhikrCount}
                      onChange={(e) => setNewDhikrCount(parseInt(e.target.value, 10))}
                      className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      المصدر
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: صحيح مسلم"
                      value={newDhikrRef}
                      onChange={(e) => setNewDhikrRef(e.target.value)}
                      className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    الفضل والثواب (اختياري)
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: كفاه الله ما أهمه"
                    value={newDhikrReward}
                    onChange={(e) => setNewDhikrReward(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm transition-colors"
                >
                  حفظ الذكر وإضافته
                </button>
              </form>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-500">
                  الأذكار المخصصة ({state.customDhikrs.length})
                </h4>
                {state.customDhikrs.length > 0 ? (
                  state.customDhikrs.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-white dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-xl flex items-start justify-between gap-3 text-right"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{item.text}</p>
                        <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold ml-2">
                            {item.category}
                          </span>
                          <span>تكرار: {item.count} · {item.reference}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteDhikr(item.id)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors shrink-0"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 py-4 text-center">لم تقم بإضافة أي أذكار مخصصة بعد</p>
                )}
              </div>
            </div>
          )}

          {/* Manage Duas */}
          {activeTab === 'duas' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateDua}
                className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  إضافة دعاء جديد
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      عنوان الدعاء
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: دعاء التيسير والبركة"
                      value={newDuaTitle}
                      onChange={(e) => setNewDuaTitle(e.target.value)}
                      required
                      className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      المصدر
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: سورة البقرة"
                      value={newDuaRef}
                      onChange={(e) => setNewDuaRef(e.target.value)}
                      className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    نص الدعاء
                  </label>
                  <textarea
                    rows={3}
                    value={newDuaText}
                    onChange={(e) => setNewDuaText(e.target.value)}
                    placeholder="اكتب نص الدعاء هنا..."
                    required
                    className="w-full p-3 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm transition-colors"
                >
                  حفظ الدعاء
                </button>
              </form>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-500">
                  الأدعية المخصصة ({state.customDuas.length})
                </h4>
                {state.customDuas.length > 0 ? (
                  state.customDuas.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-white dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-xl flex items-start justify-between gap-3 text-right"
                    >
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold text-slate-800 dark:text-white">{item.title}</h5>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{item.text}</p>
                        <span className="text-[11px] text-slate-400">{item.reference}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteDua(item.id)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors shrink-0"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 py-4 text-center">لم تقم بإضافة أي أدعية مخصصة بعد</p>
                )}
              </div>
            </div>
          )}

          {/* Manage Radio Stations */}
          {activeTab === 'radio' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateStation}
                className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  إضافة إذاعة قرآنية جديدة
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      اسم الإذاعة
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: إذاعة تراتيل القرآن الكريم"
                      value={newStationName}
                      onChange={(e) => setNewStationName(e.target.value)}
                      required
                      className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                      اسم القارئ أو الوصف
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: بث مباشر 24/7"
                      value={newStationReciter}
                      onChange={(e) => setNewStationReciter(e.target.value)}
                      className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                    رابط البث الصوتي
                  </label>
                  <input
                    type="text"
                    placeholder="https://qurango.net/radio/tarateel"
                    value={newStationUrl}
                    onChange={(e) => setNewStationUrl(e.target.value)}
                    dir="ltr"
                    required
                    className="w-full min-h-[44px] px-2.5 bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm transition-colors"
                >
                  حفظ وإضافة الإذاعة
                </button>
              </form>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-500">
                    قائمة الإذاعات ({stations.length})
                  </h4>
                  <button
                    type="button"
                    onClick={handleRestoreStations}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs flex items-center gap-1 font-semibold transition-colors ${
                      confirmResetStations
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'text-slate-400 hover:text-emerald-600'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{confirmResetStations ? 'تأكيد استعادة الافتراضي؟' : 'استعادة الافتراضي'}</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {stations.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 bg-white dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-3 text-right"
                    >
                      <div className="overflow-hidden min-w-0">
                        <h5 className="text-xs font-bold text-slate-800 dark:text-white truncate">{s.name}</h5>
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono block truncate" dir="ltr">
                          {s.streamUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteStation(s.id)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors shrink-0"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Backup & Restore */}
          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-emerald-600" />
                  تصدير نسخة احتياطية
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  احفظ نسخة من الأذكار المخصصة، سجل التسبيح، الإذاعات، والمفضلة بصيغة JSON.
                </p>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full sm:w-auto min-h-[46px] px-5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل ملف النسخة الاحتياطية</span>
                </button>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  استعادة نسخة احتياطية
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  اختر ملف JSON محفوظ مسبقاً لاسترجاع بياناتك وإعداداتك.
                </p>
                <label className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>اختيار ملف JSON</span>
                  <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d141a]/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[46px] px-6 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold rounded-xl text-sm transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
