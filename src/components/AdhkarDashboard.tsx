import React, { useState } from 'react';
import { ADHKAR_CATEGORIES, INITIAL_ADHKAR_ITEMS } from '../data/adhkarData';
import { DUAS_CATEGORIES, INITIAL_DUAS } from '../data/duasData';
import { DhikrItem, DuaItem } from '../types';
import {
  Sun,
  Moon,
  Bed,
  Sunrise,
  Heart,
  DoorOpen,
  Droplet,
  Shield,
  Search,
  Check,
  RotateCcw,
  Volume2,
  Copy,
  Bookmark,
} from 'lucide-react';
import { motion } from 'motion/react';
import { speakArabicText, stopSpeaking } from '../utils';
import { soundFx } from '../utils/audio';

interface AdhkarDashboardProps {
  customDhikrs: DhikrItem[];
  customDuas: DuaItem[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  soundEnabled: boolean;
  hapticEnabled: boolean;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  sun: <Sun className="w-4 h-4 shrink-0" />,
  moon: <Moon className="w-4 h-4 shrink-0" />,
  bed: <Bed className="w-4 h-4 shrink-0" />,
  sunrise: <Sunrise className="w-4 h-4 shrink-0" />,
  heart: <Heart className="w-4 h-4 shrink-0" />,
  'door-open': <DoorOpen className="w-4 h-4 shrink-0" />,
  droplet: <Droplet className="w-4 h-4 shrink-0" />,
  shield: <Shield className="w-4 h-4 shrink-0" />,
};

export default function AdhkarDashboard({
  customDhikrs,
  customDuas,
  favorites,
  onToggleFavorite,
  soundEnabled,
  hapticEnabled,
}: AdhkarDashboardProps) {
  const [mainTab, setMainTab] = useState<'adhkar' | 'duas' | 'favorites'>('adhkar');
  const [selectedCategory, setSelectedCategory] = useState<string>('morning');
  const [selectedDuaCat, setSelectedDuaCat] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allDhikrs = [...INITIAL_ADHKAR_ITEMS, ...customDhikrs];
  const allDuas = [...INITIAL_DUAS, ...customDuas];

  const handleIncrement = (item: DhikrItem) => {
    const current = counts[item.id] || 0;
    if (current < item.count) {
      if (soundEnabled) soundFx.playClick();
      if (hapticEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(25);
      }

      const next = current + 1;
      setCounts((prev) => ({ ...prev, [item.id]: next }));

      if (next === item.count) {
        if (soundEnabled) soundFx.playMilestone();
        if (hapticEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([50, 40, 50]);
        }
      }
    }
  };

  const handleResetCount = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  };

  const handleResetAllCategory = () => {
    const newCounts = { ...counts };
    allDhikrs
      .filter((d) => d.category === selectedCategory)
      .forEach((d) => {
        newCounts[d.id] = 0;
      });
    setCounts(newCounts);
  };

  const handleSpeak = (id: string, text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
    } else {
      setSpeakingId(id);
      speakArabicText(text, () => setSpeakingId(null));
    }
  };

  const handleCopy = (id: string, text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredDhikrs = allDhikrs.filter((d) => {
    if (mainTab === 'favorites') {
      return (
        favorites.includes(d.id) &&
        (d.text.includes(searchTerm) || (d.reward && d.reward.includes(searchTerm)))
      );
    }
    const matchCat = d.category === selectedCategory;
    const matchSearch =
      d.text.includes(searchTerm) || (d.reward && d.reward.includes(searchTerm));
    return matchCat && matchSearch;
  });

  const filteredDuas = allDuas.filter((dua) => {
    if (mainTab === 'favorites') {
      return (
        favorites.includes(dua.id) &&
        (dua.text.includes(searchTerm) || dua.title.includes(searchTerm))
      );
    }
    const matchCat = selectedDuaCat === 'all' || dua.category === selectedDuaCat;
    const matchSearch = dua.title.includes(searchTerm) || dua.text.includes(searchTerm);
    return matchCat && matchSearch;
  });

  const categoryDhikrs = allDhikrs.filter((d) => d.category === selectedCategory);
  const completedCount = categoryDhikrs.filter((d) => (counts[d.id] || 0) >= d.count).length;
  const progressPercent =
    categoryDhikrs.length > 0 ? (completedCount / categoryDhikrs.length) * 100 : 0;

  return (
    <div className="space-y-5">
      {/* Segmented Main Tabs & Search Header */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex bg-stone-200/70 dark:bg-slate-800/80 p-1 rounded-2xl gap-1">
          <button
            type="button"
            onClick={() => setMainTab('adhkar')}
            className={`min-h-[42px] flex-1 md:flex-none px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              mainTab === 'adhkar'
                ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Sun className="w-4 h-4 shrink-0" />
            <span>الأذكار اليومية</span>
          </button>

          <button
            type="button"
            onClick={() => setMainTab('duas')}
            className={`min-h-[42px] flex-1 md:flex-none px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              mainTab === 'duas'
                ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Heart className="w-4 h-4 shrink-0" />
            <span>الأدعية</span>
          </button>

          <button
            type="button"
            onClick={() => setMainTab('favorites')}
            className={`min-h-[42px] flex-1 md:flex-none px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              mainTab === 'favorites'
                ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Bookmark className="w-4 h-4 shrink-0" />
            <span>المفضلة ({favorites.length})</span>
          </button>
        </div>

        {/* Search Field */}
        <div className="relative md:w-80">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث في الأذكار أو الأدعية..."
            className="w-full min-h-[44px] pr-10 pl-4 py-2.5 bg-white dark:bg-[#131b22] border border-stone-200/80 dark:border-slate-800 focus:border-emerald-600 rounded-2xl text-xs sm:text-sm focus:outline-none transition-colors text-slate-900 dark:text-slate-100 placeholder-slate-400"
          />
        </div>
      </div>

      {/* Sub Category Tabs for Adhkar */}
      {mainTab === 'adhkar' && (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {ADHKAR_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[44px] py-2 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-emerald-800 dark:bg-emerald-700 text-white border-emerald-800 dark:border-emerald-700'
                    : 'bg-white dark:bg-[#131b22] text-slate-700 dark:text-slate-200 border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/60'
                }`}
              >
                {CATEGORY_ICONS[cat.icon]}
                <span>{cat.title}</span>
              </button>
            ))}
          </div>

          {/* Category Progress Bar */}
          <div className="bg-white dark:bg-[#131b22] p-4 rounded-2xl border border-stone-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>تقدم القسم</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                  {completedCount} / {categoryDhikrs.length}
                </span>
              </div>
              <div className="w-full h-2 bg-stone-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAllCategory}
              className="min-h-[44px] flex items-center gap-1.5 py-2 px-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              title="إعادة ضبط أذكار هذا القسم"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          </div>
        </div>
      )}

      {/* Sub Category Tabs for Duas */}
      {mainTab === 'duas' && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {DUAS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedDuaCat(cat.id)}
              className={`min-h-[44px] py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
                selectedDuaCat === cat.id
                  ? 'bg-emerald-800 dark:bg-emerald-700 text-white border-emerald-800 dark:border-emerald-700'
                  : 'bg-white dark:bg-[#131b22] text-slate-700 dark:text-slate-200 border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/60'
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>
      )}

      {/* Cards Grid (2 columns on desktop, 1 on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {mainTab === 'adhkar' || (mainTab === 'favorites' && filteredDhikrs.length > 0)
          ? filteredDhikrs.map((item) => {
              const current = counts[item.id] || 0;
              const isCompleted = current >= item.count;
              const isFavorite = favorites.includes(item.id);

              return (
                <motion.article
                  key={item.id}
                  layout
                  onClick={() => handleIncrement(item)}
                  className={`p-5 sm:p-6 rounded-2xl sm:rounded-3xl border transition-colors cursor-pointer flex flex-col justify-between gap-4 select-none ${
                    isCompleted
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800'
                      : 'bg-white dark:bg-[#131b22] border-stone-200/80 dark:border-slate-800 hover:border-emerald-500/50'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Sacred Arabic Text */}
                    <p className="font-serif text-xl sm:text-[22px] font-bold text-slate-900 dark:text-slate-100 leading-[1.9] text-right">
                      {item.text}
                    </p>

                    {/* Unboxed Clean Metadata (Reward / Reference) */}
                    {(item.reward || item.reference) && (
                      <div className="pt-2.5 border-t border-stone-100 dark:border-slate-800/80 text-xs space-y-1">
                        {item.reward && (
                          <p className="text-emerald-800 dark:text-emerald-400 font-medium leading-relaxed">
                            {item.reward}
                          </p>
                        )}
                        {item.reference && (
                          <p className="text-slate-400 dark:text-slate-500 text-[11px]">
                            {item.reference}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Footer Controls & Interactive Tap Counter */}
                  <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-slate-800">
                    <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={(e) => handleSpeak(item.id, item.text, e)}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          speakingId === item.id
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'hover:bg-stone-100 dark:hover:bg-slate-800'
                        }`}
                        title="استماع صوتي"
                        aria-label="استماع صوتي"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleCopy(item.id, item.text, e)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="نسخ الذكر"
                        aria-label="نسخ الذكر"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(item.id);
                        }}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          isFavorite
                            ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                            : 'hover:bg-stone-100 dark:hover:bg-slate-800'
                        }`}
                        title="إضافة للمفضلة"
                        aria-label="إضافة للمفضلة"
                      >
                        <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                      </button>

                      {current > 0 && (
                        <button
                          type="button"
                          onClick={(e) => handleResetCount(item.id, e)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="إعادة العد"
                          aria-label="إعادة العد"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Interactive Counter Button */}
                    <div
                      className={`min-h-[44px] flex items-center gap-2 py-2 px-4 rounded-xl font-mono font-bold text-sm tabular-nums transition-transform active:scale-95 ${
                        isCompleted
                          ? 'bg-emerald-700 text-white'
                          : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      }`}
                    >
                      <span>{current}</span>
                      <span>/</span>
                      <span>{item.count}</span>
                      {isCompleted && <Check className="w-4 h-4" />}
                    </div>
                  </div>
                </motion.article>
              );
            })
          : null}

        {/* Render Duas */}
        {mainTab === 'duas' || (mainTab === 'favorites' && filteredDuas.length > 0)
          ? filteredDuas.map((dua) => {
              const isFavorite = favorites.includes(dua.id);

              return (
                <motion.article
                  key={dua.id}
                  layout
                  className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#131b22] border border-stone-200/80 dark:border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm sm:text-base font-bold text-emerald-800 dark:text-emerald-400">
                        {dua.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(dua.id)}
                        className={`min-h-[44px] min-w-[44px] -mt-2 -ml-2 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          isFavorite
                            ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                            : 'text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800'
                        }`}
                        aria-label="إضافة للمفضلة"
                      >
                        <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <p className="font-serif text-xl sm:text-[22px] font-bold text-slate-900 dark:text-slate-100 leading-[1.9] text-right">
                      {dua.text}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-stone-100 dark:border-slate-800">
                    <span>{dua.reference}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleSpeak(dua.id, dua.text, e)}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          speakingId === dua.id
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40'
                            : 'hover:bg-stone-100 dark:hover:bg-slate-800'
                        }`}
                        title="استماع صوتي"
                        aria-label="استماع صوتي"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleCopy(dua.id, `${dua.title}\n${dua.text}\n${dua.reference}`, e)
                        }
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                        title="نسخ الدعاء"
                        aria-label="نسخ الدعاء"
                      >
                        {copiedId === dua.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })
          : null}
      </div>

      {/* Empty Search State */}
      {((mainTab === 'adhkar' && filteredDhikrs.length === 0) ||
        (mainTab === 'duas' && filteredDuas.length === 0) ||
        (mainTab === 'favorites' &&
          filteredDhikrs.length === 0 &&
          filteredDuas.length === 0)) && (
        <div className="text-center py-16 text-slate-400 space-y-2.5 bg-white dark:bg-[#131b22] rounded-3xl border border-stone-200/80 dark:border-slate-800">
          <Bookmark className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm font-semibold">لم يتم العثور على أي عناصر مطابقة</p>
        </div>
      )}
    </div>
  );
}
