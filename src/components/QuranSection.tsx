import React, { useState, useRef, useEffect } from 'react';
import { QURAN_SURAHS, QURAN_RADIO_STATIONS } from '../data/quranAudio';
import { QuranSurah, QuranStation } from '../types';
import heroSanctuaryImg from '../assets/images/hero_sanctuary_1796394841704.jpg';
import {
  Play,
  Pause,
  Radio,
  BookOpen,
  Volume2,
  VolumeX,
  RotateCw,
  Search,
  Headphones,
  Plus,
  Trash2,
  RefreshCw,
  X,
  Check,
  Radio as RadioIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { safeLocalStorageGet, safeLocalStorageSet } from '../utils/storage';

const LOCAL_STORAGE_STATIONS_KEY = 'azkari_custom_radio_stations';

const SUGGESTED_RADIO_TEMPLATES = [
  {
    name: 'إذاعة تراتيل القرآن الكريم',
    reciter: 'بث مباشر متواصل 24/7',
    streamUrl: 'https://qurango.net/radio/tarateel',
  },
  {
    name: 'إذاعة تفسير القرآن الكريم',
    reciter: 'تفسير ابن كثير والقرطبي وخواطر الشعراوي',
    streamUrl: 'https://qurango.net/radio/tafseer',
  },
  {
    name: 'إذاعة الفتاوى الشرعية',
    reciter: 'فتاوى كبار العلماء',
    streamUrl: 'https://qurango.net/radio/fatwa',
  },
  {
    name: 'إذاعة الشيخ عبد الباسط (مجود)',
    reciter: 'تلاوات خاشعة نادرة',
    streamUrl: 'https://qurango.net/radio/abdulbasit_abdulsamad_mojawwad',
  },
  {
    name: 'إذاعة تلاوات خاشعة متفرقة',
    reciter: 'نخبة من قراء العالم الإسلامي',
    streamUrl: 'https://qurango.net/radio/salma',
  },
];

export default function QuranSection() {
  const [activeTab, setActiveTab] = useState<'radio' | 'surahs'>('radio');

  const [stations, setStations] = useState<QuranStation[]>(() => {
    try {
      const saved = safeLocalStorageGet(LOCAL_STORAGE_STATIONS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Error loading custom stations:', e);
    }
    return QURAN_RADIO_STATIONS;
  });

  const [currentSurah, setCurrentSurah] = useState<QuranSurah | null>(null);
  const [currentStation, setCurrentStation] = useState<QuranStation | null>(() => {
    return (
      stations.find((s) => s.streamUrl === 'https://qurango.net/radio/tarateel') ||
      stations[0] ||
      null
    );
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [showAddStationModal, setShowAddStationModal] = useState<boolean>(false);
  const [stationToDelete, setStationToDelete] = useState<QuranStation | null>(null);

  const [newStationName, setNewStationName] = useState('');
  const [newStationReciter, setNewStationReciter] = useState('');
  const [newStationUrl, setNewStationUrl] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    safeLocalStorageSet(LOCAL_STORAGE_STATIONS_KEY, JSON.stringify(stations));
  }, [stations]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePlaySurah = (surah: QuranSurah) => {
    if (!audioRef.current) return;
    setAudioError(null);

    if (currentSurah?.number === surah.number && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setCurrentStation(null);
      setCurrentSurah(surah);
      setIsLoading(true);
      audioRef.current.src = surah.audioUrl;
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        })
        .catch((err) => {
          console.warn('Audio play error:', err);
          setIsLoading(false);
          setIsPlaying(false);
          setAudioError('تعذر تشغيل هذا المقطع الصوتي، يرجى التحقق من اتصال الإنترنت.');
        });
    }
  };

  const handlePlayStation = (station: QuranStation) => {
    if (!audioRef.current) return;
    setAudioError(null);

    if (currentStation?.id === station.id && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setCurrentSurah(null);
      setCurrentStation(station);
      setIsLoading(true);
      audioRef.current.src = station.streamUrl;
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        })
        .catch((err) => {
          console.warn('Radio stream play error:', err);
          setIsLoading(false);
          setIsPlaying(false);
          setAudioError('جاري إعادة الاتصال بالبث المباشر للإذاعة...');
        });
    }
  };

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStationName.trim() || !newStationUrl.trim()) return;

    let validUrl = newStationUrl.trim();
    if (!validUrl.startsWith('http://') && !validUrl.startsWith('https://')) {
      validUrl = `https://${validUrl}`;
    }

    const newStation: QuranStation = {
      id: `custom_station_${Date.now()}`,
      name: newStationName.trim(),
      reciter: newStationReciter.trim() || 'بث إذاعي مخصص',
      streamUrl: validUrl,
    };

    setStations((prev) => [newStation, ...prev]);
    setShowAddStationModal(false);
    setNewStationName('');
    setNewStationReciter('');
    setNewStationUrl('');
    showToast(`تمت إضافة إذاعة "${newStation.name}" بنجاح`);

    handlePlayStation(newStation);
  };

  const handleDeleteStation = (station: QuranStation) => {
    if (currentStation?.id === station.id) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      setCurrentStation(null);
    }

    setStations((prev) => prev.filter((s) => s.id !== station.id));
    setStationToDelete(null);
    showToast(`تم حذف إذاعة "${station.name}"`);
  };

  const handleRestoreDefaultStations = () => {
    setStations(QURAN_RADIO_STATIONS);
    showToast('تمت استعادة الإذاعات الافتراضية');
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    setIsMuted(false);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      setIsMuted(false);
      audioRef.current.volume = volume;
    } else {
      setIsMuted(true);
      audioRef.current.volume = 0;
    }
  };

  const filteredStations = stations.filter(
    (s) =>
      s.name.includes(searchQuery) ||
      s.reciter.includes(searchQuery) ||
      s.streamUrl.includes(searchQuery)
  );

  const filteredSurahs = QURAN_SURAHS.filter(
    (s) =>
      s.name.includes(searchQuery) ||
      s.englishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.reciter.includes(searchQuery)
  );

  const isTarateelPlaying =
    currentStation?.streamUrl === 'https://qurango.net/radio/tarateel' && isPlaying;

  return (
    <div className="space-y-5">
      <audio
        ref={audioRef}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => setIsLoading(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
        }}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-18 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-xl shadow-xl border border-emerald-500/40 flex items-center gap-2 text-xs font-semibold"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Featured Tarateel Radio Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-950 to-slate-950 text-white shadow-xl border border-emerald-800/40">
        {!heroImgFailed && (
          <img
            src={heroSanctuaryImg}
            alt="أقواس مسجد مضاءة بنور الصباح"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-emerald-950/95 via-emerald-950/80 to-emerald-900/70"
        />

        <div className="relative z-10 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 text-right">
            <div className="flex items-center gap-2 text-xs text-emerald-200 font-medium">
              {isTarateelPlaying && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
              <span>بث إذاعي متواصل</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-amber-300">24/7</span>
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white">
              إذاعة تراتيل القرآن الكريم
            </h2>

            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl leading-relaxed">
              بث مباشر لأعذب التلاوات القرآنية والتراتيل الخاشعة من كبار قراء العالم الإسلامي.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const tarateelStation =
                stations.find((s) => s.streamUrl === 'https://qurango.net/radio/tarateel') ||
                stations[0];
              if (tarateelStation) {
                handlePlayStation(tarateelStation);
              }
            }}
            className={`min-h-[48px] w-full md:w-auto px-6 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
              isTarateelPlaying
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isLoading && isTarateelPlaying ? (
              <RotateCw className="w-5 h-5 animate-spin" />
            ) : isTarateelPlaying ? (
              <>
                <Pause className="w-5 h-5" />
                <span>إيقاف إذاعة تراتيل</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>تشغيل إذاعة تراتيل</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Active Player Bar (Clean Inline Surface) */}
      {(currentSurah || currentStation) && (
        <section className="p-4 bg-white dark:bg-[#131b22] rounded-2xl sm:rounded-3xl border border-emerald-500/40 dark:border-emerald-700/60 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 w-full sm:w-auto text-right min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              {isLoading ? (
                <RotateCw className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <Headphones className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 block">
                {currentStation ? 'إذاعة مباشرة' : 'تلاوة سورة'}
              </span>
              <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {currentSurah ? `سورة ${currentSurah.name}` : currentStation?.name}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {currentSurah ? currentSurah.reciter : currentStation?.reciter}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-stone-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-xl cursor-pointer"
                title={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
                aria-label={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-red-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-24 accent-emerald-600 h-1.5 bg-stone-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                aria-label="مستوى الصوت"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (currentSurah) handlePlaySurah(currentSurah);
                else if (currentStation) handlePlayStation(currentStation);
              }}
              className="min-h-[44px] min-w-[44px] w-11 h-11 bg-emerald-700 hover:bg-emerald-600 text-white rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 fill-current translate-x-[-1px]" />
              )}
            </button>
          </div>
        </section>
      )}

      {audioError && (
        <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-900 rounded-2xl text-xs flex items-center justify-between gap-2">
          <span>{audioError}</span>
          <button
            type="button"
            onClick={() => setAudioError(null)}
            className="min-h-[36px] px-2 font-semibold underline"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Tabs, Add Station & Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex bg-stone-200/70 dark:bg-slate-800/80 p-1 rounded-2xl gap-1 font-semibold text-xs sm:text-sm">
          <button
            type="button"
            onClick={() => setActiveTab('radio')}
            className={`min-h-[42px] flex-1 md:flex-none py-2 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'radio'
                ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Radio className="w-4 h-4 shrink-0" />
            <span>إذاعات القرآن ({stations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('surahs')}
            className={`min-h-[42px] flex-1 md:flex-none py-2 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'surahs'
                ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>تلاوات السور</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'radio' && (
            <button
              type="button"
              onClick={() => setShowAddStationModal(true)}
              className="min-h-[44px] py-2 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة إذاعة</span>
            </button>
          )}

          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="بحث عن إذاعة أو سورة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] pl-4 pr-10 py-2 bg-white dark:bg-[#131b22] border border-stone-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Tab 1: Live Radios */}
      {activeTab === 'radio' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span>
              الإذاعات المتاحة:{' '}
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {filteredStations.length}
              </span>
            </span>

            <button
              type="button"
              onClick={handleRestoreDefaultStations}
              className="min-h-[36px] text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-400 flex items-center gap-1.5 font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>استعادة الافتراضي</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredStations.map((station) => {
              const isThisPlaying = currentStation?.id === station.id && isPlaying;
              const isTarateel = station.streamUrl === 'https://qurango.net/radio/tarateel';

              return (
                <div
                  key={station.id}
                  className={`p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 bg-white dark:bg-[#131b22] ${
                    isThisPlaying
                      ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                      : 'border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/50'
                  }`}
                >
                  <div className="flex items-center gap-3 text-right min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isThisPlaying
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      <Radio className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                          {station.name}
                        </h3>
                        {isTarateel && (
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                            · تراتيل
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {station.reciter}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setStationToDelete(station);
                      }}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      title={`حذف إذاعة ${station.name}`}
                      aria-label={`حذف إذاعة ${station.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePlayStation(station)}
                      className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors active:scale-95 cursor-pointer ${
                        isThisPlaying
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-100 hover:bg-emerald-700 dark:bg-slate-800 text-slate-700 hover:text-white dark:text-slate-200'
                      }`}
                      aria-label={isThisPlaying ? 'إيقاف' : 'تشغيل'}
                    >
                      {isThisPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 fill-current translate-x-[-1px]" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Surahs */}
      {activeTab === 'surahs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSurahs.map((surah) => {
            const isThisPlaying = currentSurah?.number === surah.number && isPlaying;
            return (
              <div
                key={surah.number}
                className={`p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 bg-white dark:bg-[#131b22] ${
                  isThisPlaying
                    ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                    : 'border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/50'
                }`}
              >
                <div className="flex items-center gap-3 text-right min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-slate-800 text-xs font-mono tabular-nums font-bold flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
                    {surah.number}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-serif font-bold text-slate-900 dark:text-white text-base truncate">
                      سورة {surah.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {surah.ayahsCount} آية · {surah.reciter}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlaySurah(surah)}
                  className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors active:scale-95 cursor-pointer ${
                    isThisPlaying
                      ? 'bg-emerald-700 text-white'
                      : 'bg-stone-100 hover:bg-emerald-700 dark:bg-slate-800 text-slate-700 hover:text-white dark:text-slate-200'
                  }`}
                  aria-label={isThisPlaying ? 'إيقاف' : 'تشغيل'}
                >
                  {isThisPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 fill-current translate-x-[-1px]" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal 1: Add Station Bottom Sheet */}
      <AnimatePresence>
        {showAddStationModal && (
          <div
            onClick={() => setShowAddStationModal(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#131b22] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 pb-safe shadow-2xl border-t sm:border border-stone-200 dark:border-slate-800 space-y-4 max-h-[90vh] overflow-y-auto text-right"
            >
              <div className="w-10 h-1 bg-stone-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

              <div className="flex items-center justify-between border-b border-stone-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <RadioIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <span>إضافة إذاعة قرآنية</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddStationModal(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                  إذاعات مقترحة للإضافة السريعة
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_RADIO_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.name}
                      type="button"
                      onClick={() => {
                        setNewStationName(tmpl.name);
                        setNewStationReciter(tmpl.reciter);
                        setNewStationUrl(tmpl.streamUrl);
                      }}
                      className="min-h-[38px] text-xs py-1.5 px-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:bg-emerald-100 font-medium transition-colors cursor-pointer"
                    >
                      + {tmpl.name}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAddStation} className="space-y-3.5 pt-1">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                    اسم الإذاعة
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: إذاعة تراتيل القرآن الكريم"
                    value={newStationName}
                    onChange={(e) => setNewStationName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                    القارئ أو الوصف
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: تلاوات مختارة برواية حفص"
                    value={newStationReciter}
                    onChange={(e) => setNewStationReciter(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                    رابط البث المباشر (HTTPS / MP3)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="https://qurango.net/radio/tarateel"
                    value={newStationUrl}
                    onChange={(e) => setNewStationUrl(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl text-xs font-mono focus:outline-none focus:border-emerald-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddStationModal(false)}
                    className="min-h-[48px] flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-sm cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="min-h-[48px] flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl text-sm cursor-pointer"
                  >
                    حفظ الإذاعة
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 2: Delete Confirmation Bottom Sheet */}
      <AnimatePresence>
        {stationToDelete && (
          <div
            onClick={() => setStationToDelete(null)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#131b22] w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-6 pb-safe shadow-2xl border-t sm:border border-stone-200 dark:border-slate-800 space-y-4 text-center"
            >
              <div className="w-10 h-1 bg-stone-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

              <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 mx-auto flex items-center justify-center">
                <Trash2 className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  تأكيد حذف الإذاعة
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-300 mt-1.5">
                  هل تريد حذف إذاعة{' '}
                  <span className="font-bold text-red-600">"{stationToDelete.name}"</span>؟
                </p>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStationToDelete(null)}
                  className="min-h-[48px] flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-sm cursor-pointer"
                >
                  تراجع
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteStation(stationToDelete)}
                  className="min-h-[48px] flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-sm cursor-pointer"
                >
                  نعم، احذف
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
