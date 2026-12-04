export const KAABA_COORDINATES = {
  lat: 21.422487,
  lng: 39.826206,
  elevationMeters: 277,
  name: 'الكعبة المشرفة - المسجد الحرام، مكة المكرمة',
};

/**
 * Calculates the great-circle distance between two points on the Earth's surface (in Kilometers)
 */
export function calculateDistanceToKaaba(lat: number, lng: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((KAABA_COORDINATES.lat - lat) * Math.PI) / 180;
  const dLng = ((KAABA_COORDINATES.lng - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((KAABA_COORDINATES.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Calculates the precise Qibla bearing from True North (0° - 360°)
 */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const lat1 = (lat * Math.PI) / 180;
  const lat2 = (KAABA_COORDINATES.lat * Math.PI) / 180;
  const dLng = ((KAABA_COORDINATES.lng - lng) * Math.PI) / 180;

  const y = Math.sin(dLng);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(dLng);

  let qibla = (Math.atan2(y, x) * 180) / Math.PI;
  qibla = (qibla + 360) % 360;
  return qibla;
}

/**
 * Get Arabic Cardinal & Intercardinal direction name for any angle
 */
export function getArabicDirectionName(degree: number): {
  ar: string;
  en: string;
  short: string;
} {
  const deg = (degree % 360 + 360) % 360;
  const directions = [
    { ar: 'الشمال', en: 'North', short: 'ش' },
    { ar: 'شمال شرق', en: 'North-East', short: 'ش.ق' },
    { ar: 'الشرق', en: 'East', short: 'ق' },
    { ar: 'جنوب شرق', en: 'South-East', short: 'ج.ق' },
    { ar: 'الجنوب', en: 'South', short: 'ج' },
    { ar: 'جنوب غرب', en: 'South-West', short: 'ج.غ' },
    { ar: 'الغرب', en: 'West', short: 'غ' },
    { ar: 'شمال غرب', en: 'North-West', short: 'ش.غ' },
  ];
  const index = Math.round(deg / 45) % 8;
  return directions[index];
}

/**
 * Calculate the Sun's approximate position (Azimuth and Altitude)
 * for solar Qibla alignment during daytime.
 */
export function calculateSunPosition(
  lat: number,
  lng: number,
  date: Date = new Date()
): {
  azimuth: number; // 0 to 360 degrees from North
  altitude: number; // -90 to +90 degrees above horizon
  isSunUp: boolean;
  shadowAzimuth: number; // direction where shadow falls
} {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;

  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) /
      (1000 * 60 * 60 * 24)
  );

  // Approximate Solar Declination
  const declination =
    23.45 * Math.sin(rad * ((360 / 365) * (dayOfYear - 81)));

  // Equation of Time (in minutes)
  const b = (360 / 364) * (dayOfYear - 81) * rad;
  const eot =
    9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);

  // Solar Time
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const solarTime = utcHours + lng / 15 + eot / 60;
  const hourAngle = (solarTime - 12) * 15; // in degrees

  const latRad = lat * rad;
  const decRad = declination * rad;
  const haRad = hourAngle * rad;

  // Altitude
  const sinAltitude =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(haRad);
  const altitude = Math.asin(sinAltitude) * deg;

  // Azimuth
  const cosAzimuth =
    (Math.sin(decRad) - Math.sin(latRad) * sinAltitude) /
    (Math.cos(latRad) * Math.cos(Math.asin(sinAltitude)));
  
  let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAzimuth))) * deg;
  if (Math.sin(haRad) > 0) {
    azimuth = 360 - azimuth;
  }

  const shadowAzimuth = (azimuth + 180) % 360;

  return {
    azimuth: (azimuth + 360) % 360,
    altitude,
    isSunUp: altitude > -0.833, // account for refraction/sun disc
    shadowAzimuth,
  };
}
