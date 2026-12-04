import React, { useState } from 'react';
import { NAMES_OF_ALLAH } from '../data/namesOfAllah';
import { NameOfAllah } from '../types';
import { Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function NamesOfAllahSection() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedName, setSelectedName] = useState<NameOfAllah | null>(null);

  const filteredNames = NAMES_OF_ALLAH.filter(
    (n) => n.name.includes(searchTerm) || n.meaning.includes(searchTerm)
  );

  return (
    <div className="space-y-5">
      {/* Clean Editorial Header */}
      <div className="bg-white dark:bg-[#131b22] p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 text-right">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            أسماء الله الحسنى
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-2xl">
            «إِنَّ لِلَّهِ تِسْعَةً وَتِسْعِينَ اسْمًا، مِائَةً إِلَّا وَاحِدًا، مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ»
          </p>
        </div>

        {/* Search Input */}
        <div className="relative md:w-80 shrink-0">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث عن اسم أو معنى..."
            className="w-full min-h-[44px] pr-10 pl-4 py-2.5 bg-stone-50 dark:bg-slate-800/70 border border-stone-200 dark:border-slate-700 focus:border-amber-600 rounded-xl text-xs sm:text-sm focus:outline-none transition-colors text-slate-900 dark:text-slate-100 placeholder-slate-400"
          />
        </div>
      </div>

      {/* Grid of Names */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
        {filteredNames.map((item) => (
          <motion.button
            key={item.number}
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setSelectedName(item)}
            className="min-h-[116px] p-4 bg-white dark:bg-[#131b22] rounded-2xl border border-stone-200/80 dark:border-slate-800 hover:border-amber-500/70 dark:hover:border-amber-500/70 flex flex-col items-center justify-center text-center transition-colors group relative cursor-pointer"
          >
            <span className="absolute top-2.5 left-3 text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 font-semibold">
              {item.number}
            </span>
            <h3 className="font-serif text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors mt-2 mb-1">
              {item.name}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
              {item.meaning}
            </p>
          </motion.button>
        ))}
      </div>

      {/* Mobile Bottom Sheet / Desktop Modal */}
      <AnimatePresence>
        {selectedName && (
          <div
            onClick={() => setSelectedName(null)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#131b22] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-stone-200 dark:border-slate-800 p-6 pb-safe text-center relative"
            >
              {/* Mobile Sheet Drag Handle */}
              <div className="w-10 h-1 bg-stone-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

              <button
                type="button"
                onClick={() => setSelectedName(null)}
                className="min-h-[44px] min-w-[44px] absolute top-3 left-3 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>

              <p className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold mb-2">
                الاسم {selectedName.number} من 99
              </p>

              <h2 className="font-serif text-5xl font-bold text-amber-700 dark:text-amber-400 mb-6">
                {selectedName.name}
              </h2>

              <div className="bg-stone-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-stone-200/80 dark:border-slate-700/80 text-right mb-6">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">
                  المعنى والشرح
                </span>
                <p className="text-sm sm:text-base font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                  {selectedName.meaning}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedName(null)}
                className="w-full min-h-[48px] py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl text-sm transition-colors cursor-pointer"
              >
                إغلاق
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
