import React, { useState, useEffect } from 'react';
import { fetchLocationAndPrayers, ARABIC_PRAYER_NAMES } from './api';
import { LocationData, AppSettings, AppState, DhikrItem, DuaItem } from './types';
import PrayerDashboard from './components/PrayerDashboard';
import AdhkarDashboard from './components/AdhkarDashboard';
import Misbaha from './components/Misbaha';
import QiblaView from './components/Qibla';
import QuranSection from './components/QuranSection';
import NamesOfAllahSection from './components/NamesOfAllahSection';
import CityPickerModal from './components/CityPickerModal';
import AthanPlayerModal from './components/AthanPlayerModal';
import SettingsModal from './components/SettingsModal';
import InstallModal from './components/InstallModal';
import AdminPanel from './components/AdminPanel';
import { PWAInstallButton, OfflineIndicator } from './components/PWAControls';
import {
  Clock,
  BookOpen,
  CircleDot,
  Compass,
  Radio,
  Sparkles,
  Moon,
  Sun,
  SlidersHorizontal,
  Settings,
  AlertTriangle,
  RefreshCw,
  Volume2,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ATHAN_AUDIO_URLS, POST_PRAYER_DUA_AUDIO_URLS, POST_PRAYER_DUA_DATA } from './utils/audio';
import {
  saveSettingsSafely,
  hydrateSettings,
  safeLocalStorageSet,
  safeLocalStorageGet,
} from './utils/storage';

const DEFAULT_SETTINGS: AppSettings = {
  calculationMethod: 4, // Umm Al-Qura
  madhab: 'shafi',
  timeFormat: '12h',
  soundEnabled: true,
  hapticEnabled: true,
  athanSound: 'custom',
  autoAthanEnabled: true,
  customAthanAudioUrl: '/audio/athan.mp3',
  customAthanName: 'اذان.mp3',
  autoPostPrayerDuaEnabled: true,
  postPrayerDuaDelayMinutes: 5,
  customPostPrayerDuaAudioUrl: '/audio/post_prayer_dua.mp3',
  customPostPrayerDuaName: 'دعاء بعد الصلاة.mp3',
  postPrayerDuaPlayMode: 'random',
  postPrayerDuaFiles: [
    {
      id: 'default_dua_1',
      name: 'دعاء وأذكار ما بعد الصلاة (أستغفر الله، اللهم أنت السلام)',
      audioUrl: '/audio/post_prayer_dua.mp3',
      size: '1.2 MB',
      addedAt: 'افتراضي',
    },
    {
      id: 'default_dua_2',
      name: 'دعاء اللهم أعني على ذكرك وشكرك وحسن عبادتك',
      audioUrl: 'https://everyayah.com/data/translations/ar.muhammad/001001.mp3',
      size: '0.8 MB',
      addedAt: 'افتراضي',
    },
  ],
  themeColor: 'emerald',
  prayerOffsets: {
    Fajr: 0,
    Sunrise: 0,
    Dhuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  },
};

type TabId = 'prayer' | 'adhkar' | 'misbaha' | 'qibla' | 'quran' | 'names';

const NAV_ITEMS: Array<{ id: TabId; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'prayer', label: 'المواقيت', mobileLabel: 'المواقيت', icon: Clock },
  { id: 'adhkar', label: 'الأذكار', mobileLabel: 'الأذكار', icon: BookOpen },
  { id: 'misbaha', label: 'المسبحة', mobileLabel: 'المسبحة', icon: CircleDot },
  { id: 'qibla', label: 'القبلة', mobileLabel: 'القبلة', icon: Compass },
  { id: 'quran', label: 'القرآن', mobileLabel: 'القرآن', icon: Radio },
  { id: 'names', label: 'الأسماء', mobileLabel: 'الأسماء', icon: Sparkles },
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = safeLocalStorageGet('azkari_theme');
    return (
      saved === 'dark' ||
      (!saved && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    );
  });

  const [activeTab, setActiveTab] = useState<TabId>('prayer');

  // App Global State
  const [state, setState] = useState<AppState>(() => {
    let savedSettings = DEFAULT_SETTINGS;
    let savedFavorites: string[] = [];
    let savedTasbih = 0;
    let savedCustomDhikrs: DhikrItem[] = [];
    let savedCustomDuas: DuaItem[] = [];

    try {
      const storedSet = safeLocalStorageGet('azkari_settings');
      if (storedSet) savedSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(storedSet) };
      const storedFav = safeLocalStorageGet('azkari_favorites');
      if (storedFav) savedFavorites = JSON.parse(storedFav);
      const storedTas = safeLocalStorageGet('azkari_tasbih_total');
      if (storedTas) savedTasbih = parseInt(storedTas, 10) || 0;
      const storedDhikr = safeLocalStorageGet('azkari_custom_dhikrs');
      if (storedDhikr) savedCustomDhikrs = JSON.parse(storedDhikr);
      const storedDuas = safeLocalStorageGet('azkari_custom_duas');
      if (storedDuas) savedCustomDuas = JSON.parse(storedDuas);
    } catch (e) {
      console.warn('Storage initial parse error:', e);
    }

    return {
      location: null,
      prayerTimes: null,
      rawTimings: null,
      hijriDate: null,
      gregorianDate: null,
      qiblaDirection: null,
      distanceToKaabaKm: null,
      isLoading: true,
      error: null,
      settings: savedSettings,
      favorites: savedFavorites,
      tasbihTotal: savedTasbih,
      tasbihHistory: [],
      customDhikrs: savedCustomDhikrs,
      customDuas: savedCustomDuas,
    };
  });

  // Asynchronously hydrate large audio files (MP3/Dua uploads) from IndexedDB
  useEffect(() => {
    async function loadHydrated() {
      try {
        const storedSet = safeLocalStorageGet('azkari_settings');
        if (storedSet) {
          const parsed = JSON.parse(storedSet);
          const hydrated = await hydrateSettings(parsed);
          setState((prev) => ({
            ...prev,
            settings: { ...DEFAULT_SETTINGS, ...hydrated },
          }));
          await saveSettingsSafely(hydrated);
        }
      } catch (err) {
        console.warn('Hydration error:', err);
      }
    }
    loadHydrated();
  }, []);

  // Modal Visibilities
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [isAthanModalOpen, setIsAthanModalOpen] = useState(false);
  const [athanModalPrayerName, setAthanModalPrayerName] = useState('الصلاة');
  const [athanModalInitialTab, setAthanModalInitialTab] = useState<'athan' | 'dua'>('athan');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isInstallOpen, setIsInstallOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Active Live Audio Alert Bar
  const [activeAudioAlert, setActiveAudioAlert] = useState<{
    type: 'athan' | 'dua';
    prayerName: string;
    title: string;
    text?: string;
  } | null>(null);

  const triggeredAudioEventsRef = React.useRef<Set<string>>(new Set());
  const backgroundAudioRef = React.useRef<HTMLAudioElement | null>(null);

  // Background check for Prayer times (Athan) and Post-Prayer Dua
  useEffect(() => {
    if (!state.prayerTimes) return;

    const checkInterval = setInterval(() => {
      const now = new Date();
      const currentHours = now.getHours().toString().padStart(2, '0');
      const currentMins = now.getMinutes().toString().padStart(2, '0');
      const currentTimeStr = `${currentHours}:${currentMins}`;
      const todayDateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

      const prayersToCheck = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

      prayersToCheck.forEach((prayerKey) => {
        const rawTime = state.prayerTimes?.[prayerKey];
        if (!rawTime) return;

        const timeParts = rawTime.split(':');
        if (timeParts.length < 2) return;
        const pHour = parseInt(timeParts[0], 10);
        const pMin = parseInt(timeParts[1], 10);

        const prayerTimeFormatted = `${pHour.toString().padStart(2, '0')}:${pMin.toString().padStart(2, '0')}`;
        const athanKey = `athan_${prayerKey}_${todayDateKey}_${prayerTimeFormatted}`;

        // 1. Check Athan Trigger
        if (currentTimeStr === prayerTimeFormatted && !triggeredAudioEventsRef.current.has(athanKey)) {
          triggeredAudioEventsRef.current.add(athanKey);

          if (state.settings.autoAthanEnabled) {
            const prayerArabicName = ARABIC_PRAYER_NAMES[prayerKey] || prayerKey;
            setActiveAudioAlert({
              type: 'athan',
              prayerName: prayerArabicName,
              title: `حان الآن موعد أذان صلاة ${prayerArabicName}`,
              text: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ القَائِمَةِ، آتِ مُحَمَّدًا الوَسِيلَةَ وَالفَضِيلَةَ',
            });

            if (backgroundAudioRef.current) {
              const src =
                state.settings.customAthanAudioUrl ||
                ATHAN_AUDIO_URLS[state.settings.athanSound] ||
                ATHAN_AUDIO_URLS.custom;
              backgroundAudioRef.current.src = src;
              backgroundAudioRef.current.play().catch((e) => console.warn('Autoplay blocked:', e));
            }
          }
        }

        // 2. Check Post-Prayer Dua Trigger
        const delay = state.settings.postPrayerDuaDelayMinutes || 5;
        const duaDate = new Date();
        duaDate.setHours(pHour, pMin + delay, 0, 0);

        const duaHours = duaDate.getHours().toString().padStart(2, '0');
        const duaMins = duaDate.getMinutes().toString().padStart(2, '0');
        const duaTimeFormatted = `${duaHours}:${duaMins}`;
        const duaKey = `dua_${prayerKey}_${todayDateKey}_${duaTimeFormatted}`;

        if (currentTimeStr === duaTimeFormatted && !triggeredAudioEventsRef.current.has(duaKey)) {
          triggeredAudioEventsRef.current.add(duaKey);

          if (state.settings.autoPostPrayerDuaEnabled) {
            const prayerArabicName = ARABIC_PRAYER_NAMES[prayerKey] || prayerKey;

            const files =
              state.settings.postPrayerDuaFiles && state.settings.postPrayerDuaFiles.length > 0
                ? state.settings.postPrayerDuaFiles
                : null;

            let chosenFileSrc =
              state.settings.customPostPrayerDuaAudioUrl || POST_PRAYER_DUA_AUDIO_URLS.custom;
            let chosenFileName = state.settings.customPostPrayerDuaName || 'دعاء بعد الصلاة';

            if (files && files.length > 0) {
              const mode = state.settings.postPrayerDuaPlayMode || 'random';
              if (mode === 'random') {
                const randIndex = Math.floor(Math.random() * files.length);
                chosenFileSrc = files[randIndex].audioUrl;
                chosenFileName = files[randIndex].name;
              } else if (mode === 'sequential') {
                const nextIndex = ((state.settings.lastPlayedDuaIndex ?? -1) + 1) % files.length;
                chosenFileSrc = files[nextIndex].audioUrl;
                chosenFileName = files[nextIndex].name;
                handleUpdateSettings({ ...state.settings, lastPlayedDuaIndex: nextIndex });
              } else if (mode === 'single') {
                const matched =
                  files.find((f) => f.id === state.settings.selectedPostPrayerDuaFileId) || files[0];
                chosenFileSrc = matched.audioUrl;
                chosenFileName = matched.name;
              }
            }

            setActiveAudioAlert({
              type: 'dua',
              prayerName: prayerArabicName,
              title: `دعاء ما بعد صلاة ${prayerArabicName} (بعد ${delay} دقائق)`,
              text: `${chosenFileName} · ${POST_PRAYER_DUA_DATA.shortDua}`,
            });

            if (backgroundAudioRef.current) {
              backgroundAudioRef.current.src = chosenFileSrc;
              backgroundAudioRef.current.play().catch((e) => console.warn('Dua audio autoplay prevented:', e));
            }
          }
        }
      });
    }, 10000);

    return () => clearInterval(checkInterval);
  }, [
    state.prayerTimes,
    state.settings.autoAthanEnabled,
    state.settings.autoPostPrayerDuaEnabled,
    state.settings.postPrayerDuaDelayMinutes,
    state.settings.athanSound,
    state.settings.customAthanAudioUrl,
    state.settings.customPostPrayerDuaAudioUrl,
    state.settings.postPrayerDuaFiles,
    state.settings.postPrayerDuaPlayMode,
  ]);

  // Dark mode effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      safeLocalStorageSet('azkari_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      safeLocalStorageSet('azkari_theme', 'light');
    }
  }, [darkMode]);

  // Initial Location & Prayer Times loading
  useEffect(() => {
    loadInitialLocation();
  }, []);

  // Reload prayer times whenever calculation settings change
  useEffect(() => {
    if (state.location) {
      fetchPrayers(
        state.location.latitude,
        state.location.longitude,
        state.location.city,
        state.location.country
      );
    }
  }, [state.settings.calculationMethod, state.settings.madhab, state.settings.prayerOffsets]);

  const loadInitialLocation = () => {
    const savedLoc = safeLocalStorageGet('azkari_custom_location');
    if (savedLoc) {
      try {
        const loc: LocationData = JSON.parse(savedLoc);
        fetchPrayers(loc.latitude, loc.longitude, loc.city, loc.country);
        return;
      } catch (e) {
        console.warn('Saved location parse error');
      }
    }
    detectGPS();
  };

  const detectGPS = () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchPrayers(position.coords.latitude, position.coords.longitude);
        },
        (geoError) => {
          console.warn('Geolocation failed or denied, using Makkah default:', geoError);
          fetchPrayers(21.4225, 39.8262, 'مكة المكرمة', 'المملكة العربية السعودية');
        },
        { timeout: 8000, enableHighAccuracy: false }
      );
    } else {
      fetchPrayers(21.4225, 39.8262, 'مكة المكرمة', 'المملكة العربية السعودية');
    }
  };

  const fetchPrayers = async (
    lat: number,
    lng: number,
    fallbackCity?: string,
    fallbackCountry?: string
  ) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await fetchLocationAndPrayers(
        lat,
        lng,
        state.settings,
        fallbackCity,
        fallbackCountry
      );
      setState((prev) => ({
        ...prev,
        location: data.location,
        prayerTimes: data.prayerTimes,
        rawTimings: data.rawTimings,
        hijriDate: data.hijriDate,
        gregorianDate: data.gregorianDate,
        qiblaDirection: data.qiblaDirection,
        distanceToKaabaKm: data.distanceToKaabaKm,
        isLoading: false,
        error: null,
      }));
    } catch (err: any) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'تعذر الاتصال بخادم المواقيت. يرجى التحقق من اتصال الإنترنت.',
      }));
    }
  };

  const handleSelectCity = (city: LocationData) => {
    safeLocalStorageSet('azkari_custom_location', JSON.stringify(city));
    fetchPrayers(city.latitude, city.longitude, city.city, city.country);
  };

  const handleUpdateSettings = async (newSettings: AppSettings) => {
    setState((prev) => ({ ...prev, settings: newSettings }));
    await saveSettingsSafely(newSettings);
  };

  const handleToggleFavorite = (id: string) => {
    setState((prev) => {
      const exists = prev.favorites.includes(id);
      const newFavs = exists ? prev.favorites.filter((f) => f !== id) : [...prev.favorites, id];
      safeLocalStorageSet('azkari_favorites', JSON.stringify(newFavs));
      return { ...prev, favorites: newFavs };
    });
  };

  const handleUpdateTasbihTotal = (newTotal: number) => {
    setState((prev) => {
      safeLocalStorageSet('azkari_tasbih_total', newTotal.toString());
      return { ...prev, tasbihTotal: newTotal };
    });
  };

  const handleAddCustomDhikr = (item: DhikrItem) => {
    setState((prev) => {
      const updated = [item, ...prev.customDhikrs];
      safeLocalStorageSet('azkari_custom_dhikrs', JSON.stringify(updated));
      return { ...prev, customDhikrs: updated };
    });
  };

  const handleDeleteCustomDhikr = (id: string) => {
    setState((prev) => {
      const updated = prev.customDhikrs.filter((d) => d.id !== id);
      safeLocalStorageSet('azkari_custom_dhikrs', JSON.stringify(updated));
      return { ...prev, customDhikrs: updated };
    });
  };

  const handleAddCustomDua = (item: DuaItem) => {
    setState((prev) => {
      const updated = [item, ...prev.customDuas];
      safeLocalStorageSet('azkari_custom_duas', JSON.stringify(updated));
      return { ...prev, customDuas: updated };
    });
  };

  const handleDeleteCustomDua = (id: string) => {
    setState((prev) => {
      const updated = prev.customDuas.filter((d) => d.id !== id);
      safeLocalStorageSet('azkari_custom_duas', JSON.stringify(updated));
      return { ...prev, customDuas: updated };
    });
  };

  const handleRestoreData = (backup: any) => {
    if (backup.settings) handleUpdateSettings(backup.settings);
    if (backup.customDhikrs) {
      safeLocalStorageSet('azkari_custom_dhikrs', JSON.stringify(backup.customDhikrs));
    }
    if (backup.customDuas) {
      safeLocalStorageSet('azkari_custom_duas', JSON.stringify(backup.customDuas));
    }
    if (backup.favorites) {
      safeLocalStorageSet('azkari_favorites', JSON.stringify(backup.favorites));
    }
    if (backup.tasbihTotal !== undefined) {
      safeLocalStorageSet('azkari_tasbih_total', backup.tasbihTotal.toString());
    }

    setState((prev) => ({
      ...prev,
      settings: backup.settings || prev.settings,
      customDhikrs: backup.customDhikrs || prev.customDhikrs,
      customDuas: backup.customDuas || prev.customDuas,
      favorites: backup.favorites || prev.favorites,
      tasbihTotal: backup.tasbihTotal !== undefined ? backup.tasbihTotal : prev.tasbihTotal,
    }));
  };

  const openAthanModalWithPrayer = (pName: string = 'الصلاة', tab: 'athan' | 'dua' = 'athan') => {
    setAthanModalPrayerName(pName);
    setAthanModalInitialTab(tab);
    setIsAthanModalOpen(true);
  };

  const handleStopActiveAudioAlert = () => {
    if (backgroundAudioRef.current) {
      backgroundAudioRef.current.pause();
    }
    setActiveAudioAlert(null);
  };

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="min-h-screen bg-[#f8f9f7] dark:bg-[#090d10] text-slate-900 dark:text-slate-100 transition-colors font-sans antialiased"
      dir="rtl"
    >
      {/* Hidden Global Audio Element */}
      <audio
        ref={backgroundAudioRef}
        onEnded={() => setActiveAudioAlert(null)}
        onError={() => setActiveAudioAlert(null)}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Floating Active Audio Alert */}
      <AnimatePresence>
        {activeAudioAlert && (
          <motion.div
            initial={{ opacity: 0, y: -32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed top-4 left-4 right-4 md:left-auto md:right-6 md:w-96 z-50 bg-slate-900/95 text-white p-4 rounded-2xl shadow-2xl border border-emerald-500/40 backdrop-blur-md flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-emerald-400 block">
                    {activeAudioAlert.type === 'athan' ? 'نداء الأذان' : 'دعاء بعد الصلاة'}
                  </span>
                  <h4 className="text-sm font-bold text-white">{activeAudioAlert.title}</h4>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStopActiveAudioAlert}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white rounded-xl transition-colors"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeAudioAlert.text && (
              <p className="text-xs text-slate-300 font-serif leading-relaxed line-clamp-2 bg-slate-800/80 p-2.5 rounded-xl">
                {activeAudioAlert.text}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  handleStopActiveAudioAlert();
                  openAthanModalWithPrayer(
                    activeAudioAlert.prayerName,
                    activeAudioAlert.type === 'athan' ? 'athan' : 'dua'
                  );
                }}
                className="min-h-[36px] text-emerald-400 hover:text-emerald-300 font-semibold"
              >
                فتح التفاصيل والصوتيات
              </button>

              <button
                type="button"
                onClick={handleStopActiveAudioAlert}
                className="min-h-[36px] py-1.5 px-3.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-semibold"
              >
                إيقاف الصوت
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Navigation Bar (Strict 3-Zone Desktop Contract / Compact Mobile App Bar) */}
      <header className="sticky top-0 z-40 h-14 md:h-16 pt-safe bg-white/85 dark:bg-[#0f151a]/85 backdrop-blur-md border-b border-stone-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Clean Single-Line Brand Mark */}
          <button
            type="button"
            onClick={() => handleTabChange('prayer')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 rounded-xl"
          >
            <img
              src="/pwa-192x192.png"
              alt="شعار أذكاري"
              className="w-8 h-8 md:w-9 md:h-9 rounded-xl object-cover border border-emerald-800/20"
              referrerPolicy="no-referrer"
            />
            <span className="font-serif text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              أذكاري
            </span>
          </button>

          {/* Zone 2: Clean Desktop Navigation Links (Unboxed Typography with Subtle Active Indicator) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-semibold"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 bg-emerald-600 dark:bg-emerald-400 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Compact Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton onOpenGuide={() => setIsInstallOpen(true)} />

            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="إدارة المحتوى والإذاعات"
              aria-label="إدارة المحتوى والإذاعات"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="الإعدادات"
              aria-label="الإعدادات"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
              aria-label={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-12">
        {/* Network / General Error Notice */}
        {state.error && (
          <div className="bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300 p-4 rounded-2xl border border-red-200 dark:border-red-900/60 flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p className="text-xs sm:text-sm font-semibold">{state.error}</p>
            </div>
            <button
              type="button"
              onClick={detectGPS}
              className="min-h-[40px] px-3.5 py-2 bg-red-100 dark:bg-red-900/50 hover:bg-red-200 text-red-900 dark:text-red-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        )}

        {/* Active Tab View */}
        <AnimatePresence mode="wait">
          {activeTab === 'prayer' && (
            <motion.div
              key="prayer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <PrayerDashboard
                location={state.location}
                prayerTimes={state.prayerTimes}
                rawTimings={state.rawTimings}
                hijriDate={state.hijriDate}
                gregorianDate={state.gregorianDate}
                settings={state.settings}
                onOpenCityPicker={() => setIsCityPickerOpen(true)}
                onOpenAthanModal={openAthanModalWithPrayer}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onNavigate={(tab) => handleTabChange(tab)}
              />
            </motion.div>
          )}

          {activeTab === 'adhkar' && (
            <motion.div
              key="adhkar"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <AdhkarDashboard
                customDhikrs={state.customDhikrs}
                customDuas={state.customDuas}
                favorites={state.favorites}
                onToggleFavorite={handleToggleFavorite}
                soundEnabled={state.settings.soundEnabled}
                hapticEnabled={state.settings.hapticEnabled}
              />
            </motion.div>
          )}

          {activeTab === 'misbaha' && (
            <motion.div
              key="misbaha"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <Misbaha
                totalCount={state.tasbihTotal}
                onUpdateTotal={handleUpdateTasbihTotal}
                soundEnabled={state.settings.soundEnabled}
                hapticEnabled={state.settings.hapticEnabled}
              />
            </motion.div>
          )}

          {activeTab === 'qibla' && (
            <motion.div
              key="qibla"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <QiblaView
                qiblaDirection={state.qiblaDirection}
                distanceToKaabaKm={state.distanceToKaabaKm}
                city={state.location?.city}
                location={state.location}
                settings={state.settings}
              />
            </motion.div>
          )}

          {activeTab === 'quran' && (
            <motion.div
              key="quran"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <QuranSection />
            </motion.div>
          )}

          {activeTab === 'names' && (
            <motion.div
              key="names"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <NamesOfAllahSection />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (Compact <= 15% combined sticky height) */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/92 dark:bg-[#0f151a]/92 backdrop-blur-md border-t border-stone-200/90 dark:border-slate-800/90 pb-safe"
      >
        <div className="grid grid-cols-6 items-center h-14 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 w-6 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                )}
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Modals */}
      <CityPickerModal
        isOpen={isCityPickerOpen}
        onClose={() => setIsCityPickerOpen(false)}
        onSelectCity={handleSelectCity}
        onDetectGPS={detectGPS}
        currentCity={state.location?.city}
      />

      <AthanPlayerModal
        isOpen={isAthanModalOpen}
        onClose={() => setIsAthanModalOpen(false)}
        prayerName={athanModalPrayerName}
        settings={state.settings}
        onUpdateSettings={handleUpdateSettings}
        initialTab={athanModalInitialTab}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={state.settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenAthanModal={(pName, tab) => openAthanModalWithPrayer(pName, tab)}
      />

      <InstallModal
        isOpen={isInstallOpen}
        onClose={() => setIsInstallOpen(false)}
      />

      <AdminPanel
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        state={state}
        onAddDhikr={handleAddCustomDhikr}
        onDeleteDhikr={handleDeleteCustomDhikr}
        onAddDua={handleAddCustomDua}
        onDeleteDua={handleDeleteCustomDua}
        onRestoreData={handleRestoreData}
      />
    </div>
  );
}
