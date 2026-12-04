import { DISPLAYED_PRAYERS } from './api';

export const GREGORIAN_ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const GREGORIAN_LEVANT_MONTHS = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

export function parseTimeToDate(timeStr: string): Date {
  if (!timeStr) return new Date();
  const [hours, minutes] = timeStr.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function getNextPrayerInfo(timings: Record<string, string> | null) {
  if (!timings) return null;

  const now = new Date();
  let currentPrayerName = '';
  let nextPrayerName = '';
  let nextPrayerTime: Date | null = null;
  let prevPrayerTime: Date | null = null;

  const prayerEntries = DISPLAYED_PRAYERS.map((name) => ({
    name,
    date: parseTimeToDate(timings[name] || '00:00'),
  }));

  // Find where we are
  for (let i = 0; i < prayerEntries.length; i++) {
    const entry = prayerEntries[i];
    if (entry.date > now) {
      nextPrayerName = entry.name;
      nextPrayerTime = entry.date;
      if (i > 0) {
        currentPrayerName = prayerEntries[i - 1].name;
        prevPrayerTime = prayerEntries[i - 1].date;
      } else {
        // Before Fajr, previous was Isha yesterday
        currentPrayerName = 'Isha';
        prevPrayerTime = parseTimeToDate(timings['Isha'] || '00:00');
        prevPrayerTime.setDate(prevPrayerTime.getDate() - 1);
      }
      break;
    }
  }

  // After Isha, next is Fajr tomorrow
  if (!nextPrayerName && timings['Fajr']) {
    currentPrayerName = 'Isha';
    prevPrayerTime = parseTimeToDate(timings['Isha'] || '00:00');

    nextPrayerName = 'Fajr';
    nextPrayerTime = parseTimeToDate(timings['Fajr']);
    nextPrayerTime.setDate(nextPrayerTime.getDate() + 1);
  }

  // Calculate progress percentage
  let progressPercent = 0;
  if (prevPrayerTime && nextPrayerTime) {
    const totalDuration = nextPrayerTime.getTime() - prevPrayerTime.getTime();
    const elapsed = now.getTime() - prevPrayerTime.getTime();
    progressPercent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
  }

  return {
    currentPrayerName,
    nextPrayerName,
    nextPrayerTime,
    prevPrayerTime,
    progressPercent,
  };
}

export function formatTimeRemaining(diffMs: number): {
  formatted: string;
  hours: number;
  minutes: number;
  seconds: number;
} {
  if (diffMs <= 0) {
    return { formatted: '00:00:00', hours: 0, minutes: 0, seconds: 0 };
  }

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

  const formatted = `${hours.toString().padStart(2, '0')}:${minutes
    .toString()
    .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return { formatted, hours, minutes, seconds };
}

export function formatTimeArabic(timeStr: string, format: '12h' | '24h' = '12h'): string {
  if (!timeStr) return '--:--';
  if (format === '24h') return timeStr;

  const [hStr, mStr] = timeStr.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'م' : 'ص';

  if (h === 0) h = 12;
  else if (h > 12) h -= 12;

  return `${h}:${mStr} ${ampm}`;
}

export function getArabicDayName(date: Date = new Date()): string {
  const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  return days[date.getDay()];
}

export function getArabicGregorianDate(date: Date = new Date()): {
  dayName: string;
  day: number;
  monthName: string;
  year: number;
  formatted: string;
} {
  const dayName = getArabicDayName(date);
  const day = date.getDate();
  const monthName = GREGORIAN_ARABIC_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return {
    dayName,
    day,
    monthName,
    year,
    formatted: `${dayName} ${day} ${monthName} ${year} م`,
  };
}

/**
 * Text to speech reading in Arabic using Web Speech API
 */
export function speakArabicText(text: string, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  window.speechSynthesis.cancel();

  const cleanText = text
    .replace(/[0-9()\-:.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'ar-SA';
  utterance.rate = 0.85; // Natural calm pacing for Dhikr
  utterance.pitch = 1.0;

  // Attempt to select an Arabic voice if installed
  const voices = window.speechSynthesis.getVoices();
  const arVoice = voices.find((v) => v.lang.startsWith('ar'));
  if (arVoice) {
    utterance.voice = arVoice;
  }

  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
