export interface LocationData {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  isCustom?: boolean;
}

export interface HijriDate {
  date: string;
  day: string;
  month: string;
  monthNumber?: number;
  year: string;
  designation?: string;
  holidays?: string[];
}

export interface GregorianDate {
  date: string;
  day: string;
  dayName: string;
  month: string;
  monthName: string;
  year: string;
}

export interface DhikrItem {
  id: string;
  text: string;
  count: number;
  category: string;
  reference?: string;
  reward?: string;
  audioUrl?: string;
  isFavorite?: boolean;
}

export interface DhikrCategory {
  id: string;
  title: string;
  icon: string;
  description?: string;
  badge?: string;
}

export interface DuaItem {
  id: string;
  title: string;
  text: string;
  reference: string;
  category: string;
  benefit?: string;
}

export interface NameOfAllah {
  number: number;
  name: string;
  transliteration?: string;
  meaning: string;
  evidence?: string;
}

export interface QuranSurah {
  number: number;
  name: string;
  englishName: string;
  ayahsCount: number;
  revelationType: 'Meccan' | 'Medinan';
  audioUrl: string;
  reciter: string;
}

export interface QuranStation {
  id: string;
  name: string;
  reciter: string;
  streamUrl: string;
}

export interface CalculationMethod {
  id: number;
  name: string;
  description: string;
}

export interface PostPrayerDuaAudioFile {
  id: string;
  name: string;
  audioUrl: string; // Base64 or URL
  size?: string;
  addedAt?: string;
}

export interface AppSettings {
  calculationMethod: number;
  madhab: 'shafi' | 'hanafi';
  timeFormat: '12h' | '24h';
  soundEnabled: boolean;
  hapticEnabled: boolean;
  athanSound: string;
  autoAthanEnabled: boolean;
  customAthanAudioUrl?: string;
  customAthanName?: string;
  autoPostPrayerDuaEnabled: boolean;
  postPrayerDuaDelayMinutes: number; // default 5 minutes, editable
  customPostPrayerDuaAudioUrl?: string; // Single/Legacy audio
  customPostPrayerDuaName?: string;
  postPrayerDuaFiles?: PostPrayerDuaAudioFile[]; // List of uploaded dua audio files
  postPrayerDuaPlayMode?: 'random' | 'sequential' | 'single'; // Playback mode
  selectedPostPrayerDuaFileId?: string;
  lastPlayedDuaIndex?: number;
  themeColor: 'emerald' | 'navy' | 'amber' | 'teal';
  prayerOffsets: {
    Fajr: number;
    Sunrise: number;
    Dhuhr: number;
    Asr: number;
    Maghrib: number;
    Isha: number;
  };
}

export interface TasbihHistory {
  date: string;
  phrase: string;
  count: number;
}

export interface AppState {
  location: LocationData | null;
  prayerTimes: Record<string, string> | null;
  rawTimings: Record<string, string> | null;
  hijriDate: HijriDate | null;
  gregorianDate: GregorianDate | null;
  qiblaDirection: number | null;
  distanceToKaabaKm: number | null;
  isLoading: boolean;
  error: string | null;
  settings: AppSettings;
  favorites: string[];
  tasbihTotal: number;
  tasbihHistory: TasbihHistory[];
  customDhikrs: DhikrItem[];
  customDuas: DuaItem[];
}
