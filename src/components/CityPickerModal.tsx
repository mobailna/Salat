import React, { useState } from 'react';
import { COUNTRIES_DATA, POPULAR_CITIES } from '../data/cities';
import { LocationData } from '../types';
import { Search, MapPin, Navigation, X, Check, Globe, Building2, Plus, Compass } from 'lucide-react';

interface CityPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCity: (city: LocationData) => void;
  onDetectGPS: () => void;
  currentCity?: string;
}

export default function CityPickerModal({
  isOpen,
  onClose,
  onSelectCity,
  onDetectGPS,
  currentCity,
}: CityPickerModalProps) {
  const [activeTab, setActiveTab] = useState<'countries' | 'search' | 'custom'>('countries');
  const [selectedCountryIndex, setSelectedCountryIndex] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState('');

  const [customCityName, setCustomCityName] = useState('');
  const [customCountryName, setCustomCountryName] = useState('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredCities = POPULAR_CITIES.filter(
    (c) => c.city.includes(searchTerm) || c.country.includes(searchTerm)
  );

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCityName.trim()) return;

    setIsGeocoding(true);
    setCustomError(null);

    try {
      const query = encodeURIComponent(`${customCityName.trim()} ${customCountryName.trim()}`);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1&accept-language=ar`
      );
      const data = await res.json();

      if (data && data.length > 0) {
        const item = data[0];
        const newLocation: LocationData = {
          city: customCityName.trim(),
          country: customCountryName.trim() || 'مدينة مخصصة',
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon),
          isCustom: true,
        };
        onSelectCity(newLocation);
        onClose();
      } else {
        setCustomError('لم يتم العثور على إحداثيات المدينة، يرجى كتابة الاسم بشكل أوضح.');
      }
    } catch {
      setCustomError('حدث خطأ أثناء البحث عن المدينة. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsGeocoding(false);
    }
  };

  const selectedCountry = COUNTRIES_DATA[selectedCountryIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131b22] w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 mb-1 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-200/70 dark:border-emerald-800/40">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                تحديد الدولة والمدينة
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اختر مدينتك لضبط مواقيت الصلاة واتجاه القبلة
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

        {/* GPS Auto Detect Action */}
        <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/25 border-b border-emerald-100 dark:border-emerald-900/40">
          <button
            type="button"
            onClick={() => {
              onDetectGPS();
              onClose();
            }}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white rounded-2xl font-bold shadow-sm transition-all text-xs sm:text-sm"
          >
            <Navigation className="w-4 h-4" />
            <span>تحديد موقعي التلقائي عبر GPS</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 bg-slate-100 dark:bg-[#0d141a] p-1.5 gap-1.5 border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('countries')}
            className={`min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'countries'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">الدول ({COUNTRIES_DATA.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className={`min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'search'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">بحث سريع</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'custom'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">إدخال يدوي</span>
          </button>
        </div>

        {/* Tab 1: Countries + Cities (horizontal strip on mobile, split pane on desktop) */}
        {activeTab === 'countries' && (
          <div className="flex-1 flex flex-col sm:flex-row overflow-hidden min-h-[320px]">
            {/* Mobile Horizontal Countries Strip */}
            <div className="sm:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar p-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0d141a]">
              {COUNTRIES_DATA.map((group, idx) => (
                <button
                  key={group.country}
                  type="button"
                  onClick={() => setSelectedCountryIndex(idx)}
                  className={`min-h-[40px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 transition-all ${
                    selectedCountryIndex === idx
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{group.flag}</span>
                  <span>{group.country}</span>
                </button>
              ))}
            </div>

            {/* Desktop Countries Sidebar */}
            <div className="hidden sm:block sm:w-2/5 border-l border-slate-100 dark:border-slate-800 overflow-y-auto bg-slate-50/70 dark:bg-[#0d141a] p-2 space-y-1">
              {COUNTRIES_DATA.map((group, idx) => (
                <button
                  key={group.country}
                  type="button"
                  onClick={() => setSelectedCountryIndex(idx)}
                  className={`w-full min-h-[44px] flex items-center gap-2 px-3 rounded-xl text-right text-xs font-bold transition-all ${
                    selectedCountryIndex === idx
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-base">{group.flag}</span>
                  <span className="truncate">{group.country}</span>
                </button>
              ))}
            </div>

            {/* Cities List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <div className="flex items-center gap-2 pb-2 mb-1 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>مدن {selectedCountry.country}:</span>
              </div>
              {selectedCountry.cities.map((cityItem) => {
                const isSelected = currentCity === cityItem.city;
                return (
                  <button
                    key={`${cityItem.city}-${cityItem.country}`}
                    type="button"
                    onClick={() => {
                      onSelectCity(cityItem);
                      onClose();
                    }}
                    className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-right transition-all group ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800/60'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin
                        className={`w-4 h-4 ${
                          isSelected
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 group-hover:text-emerald-500'
                        }`}
                      />
                      <span className="text-sm font-semibold">{cityItem.city}</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Fast Search */}
        {activeTab === 'search' && (
          <div className="flex-1 flex flex-col overflow-hidden min-h-[320px]">
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ابحث باسم المدينة أو الدولة..."
                  className="w-full min-h-[46px] pr-10 pl-4 bg-slate-100 dark:bg-[#0d141a] border border-transparent focus:border-emerald-500 rounded-xl text-sm focus:outline-none transition-colors text-slate-800 dark:text-slate-100 placeholder-slate-400"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {filteredCities.length > 0 ? (
                filteredCities.map((item) => {
                  const isSelected = currentCity === item.city;
                  return (
                    <button
                      key={`${item.city}-${item.country}`}
                      type="button"
                      onClick={() => {
                        onSelectCity(item);
                        onClose();
                      }}
                      className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-right transition-all group ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800/60'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <MapPin
                          className={`w-4 h-4 ${
                            isSelected ? 'text-emerald-600' : 'text-slate-400 group-hover:text-emerald-500'
                          }`}
                        />
                        <div>
                          <span className="text-sm font-semibold">{item.city}</span>
                          <span className="text-xs text-slate-400 mr-2">· {item.country}</span>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })
              ) : (
                <div className="text-center py-10 text-slate-400 text-xs">
                  لم يتم العثور على مدينة مطابقة. يمكنك إضافتها من تبويب «إدخال يدوي».
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Custom Manual Entry */}
        {activeTab === 'custom' && (
          <form onSubmit={handleCustomSubmit} className="flex-1 p-5 space-y-4 overflow-y-auto">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                اسم المدينة
              </label>
              <input
                type="text"
                required
                value={customCityName}
                onChange={(e) => setCustomCityName(e.target.value)}
                placeholder="مثال: أسيوط، صفاقس، جنين، ميونيخ"
                className="w-full min-h-[46px] px-4 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                اسم الدولة (اختياري)
              </label>
              <input
                type="text"
                value={customCountryName}
                onChange={(e) => setCustomCountryName(e.target.value)}
                placeholder="مثال: مصر، تونس، فلسطين، ألمانيا"
                className="w-full min-h-[46px] px-4 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {customError && (
              <p className="text-xs text-red-600 dark:text-red-400 font-semibold bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 rounded-xl">
                {customError}
              </p>
            )}

            <button
              type="submit"
              disabled={isGeocoding || !customCityName.trim()}
              className="w-full min-h-[48px] bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {isGeocoding ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>جاري جلب الإحداثيات...</span>
                </>
              ) : (
                <>
                  <Compass className="w-4 h-4" />
                  <span>تأكيد وتطبيق الموقع</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
