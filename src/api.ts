import { LocationData, AppSettings, GregorianDate, HijriDate } from './types';
import { calculateDistanceToKaaba, calculateQiblaBearing } from './utils/qibla';
import { GREGORIAN_ARABIC_MONTHS, getArabicDayName } from './utils';

export const ARABIC_PRAYER_NAMES: Record<string, string> = {
  Fajr: 'الفجر',
  Sunrise: 'الشروق',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
  Imsak: 'الإمساك',
  Midnight: 'منتصف الليل',
  Firstthird: 'الثلث الأول',
  Lastthird: 'الثلث الأخير (القيام)',
};

export const DISPLAYED_PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export async function fetchLocationAndPrayers(
  lat: number,
  lng: number,
  settings?: AppSettings,
  fallbackCity?: string,
  fallbackCountry?: string
) {
  try {
    let city = fallbackCity || 'مدينة غير معروفة';
    let country = fallbackCountry || 'دولة غير معروفة';

    // Reverse geocode if not fallback provided
    if (!fallbackCity) {
      try {
        const geoRes = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=ar`
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          city = geoData.city || geoData.locality || geoData.principalSubdivision || city;
          country = geoData.countryName || country;
        }
      } catch (geoErr) {
        console.warn('Geocoding error, continuing with fallback:', geoErr);
      }
    }

    const method = settings?.calculationMethod || 4;
    const school = settings?.madhab === 'hanafi' ? 1 : 0; // 0 for Shafi/Standard, 1 for Hanafi
    const date = new Date();
    const formattedDate = `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;

    const prayerRes = await fetch(
      `https://api.aladhan.com/v1/timings/${formattedDate}?latitude=${lat}&longitude=${lng}&method=${method}&school=${school}`
    );
    const prayerData = await prayerRes.json();

    if (prayerData.code !== 200) {
      throw new Error('فشل في جلب مواقيت الصلاة من المصدر');
    }

    const rawTimings = prayerData.data.timings;
    const hijri = prayerData.data.date.hijri;
    const greg = prayerData.data.date.gregorian;
    
    // Apply manual minute offsets if available
    const adjustedTimings: Record<string, string> = { ...rawTimings };
    if (settings?.prayerOffsets) {
      for (const [prayer, offset] of Object.entries(settings.prayerOffsets)) {
        if (adjustedTimings[prayer] && offset !== 0) {
          const [hStr, mStr] = adjustedTimings[prayer].split(':');
          const d = new Date();
          d.setHours(parseInt(hStr, 10), parseInt(mStr, 10) + offset, 0);
          const newH = d.getHours().toString().padStart(2, '0');
          const newM = d.getMinutes().toString().padStart(2, '0');
          adjustedTimings[prayer] = `${newH}:${newM}`;
        }
      }
    }

    const calculatedQibla = prayerData.data.meta?.qibla || calculateQiblaBearing(lat, lng);
    const distanceToKaaba = calculateDistanceToKaaba(lat, lng);

    const monthNum = greg?.month?.number ? parseInt(greg.month.number, 10) - 1 : date.getMonth();
    const arabicMonthName = GREGORIAN_ARABIC_MONTHS[monthNum] || 'يناير';
    const dayName = getArabicDayName(date);

    const gregorianDateObj: GregorianDate = {
      date: greg?.date || `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`,
      day: greg?.day || date.getDate().toString(),
      dayName: dayName,
      month: greg?.month?.number?.toString() || (date.getMonth() + 1).toString(),
      monthName: arabicMonthName,
      year: greg?.year || date.getFullYear().toString(),
    };

    const hijriDateObj: HijriDate = {
      date: hijri.date,
      day: hijri.day,
      month: hijri.month.ar,
      monthNumber: hijri.month.number,
      year: hijri.year,
      designation: hijri.designation.abbreviated,
      holidays: hijri.holidays || [],
    };

    return {
      location: {
        city,
        country,
        latitude: lat,
        longitude: lng,
        isCustom: !!fallbackCity,
      },
      prayerTimes: adjustedTimings,
      rawTimings,
      qiblaDirection: calculatedQibla,
      distanceToKaabaKm: distanceToKaaba,
      hijriDate: hijriDateObj,
      gregorianDate: gregorianDateObj,
    };
  } catch (error: any) {
    console.error('Error in fetchLocationAndPrayers:', error);
    throw error;
  }
}
