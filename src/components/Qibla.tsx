import React, { useState, useEffect, useRef } from 'react';
import {
  Compass,
  ShieldCheck,
  MapPin,
  Navigation,
  Camera,
  Sun,
  RotateCw,
  Volume2,
  VolumeX,
  Info,
  CheckCircle2,
  RefreshCw,
  Eye,
  Crosshair,
  Sliders,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LocationData, AppSettings } from '../types';
import {
  calculateQiblaBearing,
  calculateDistanceToKaaba,
  getArabicDirectionName,
  calculateSunPosition,
} from '../utils/qibla';
import { soundFx } from '../utils/audio';

interface QiblaProps {
  qiblaDirection: number | null;
  distanceToKaabaKm: number | null;
  city?: string;
  location?: LocationData | null;
  settings?: AppSettings;
}

type CompassMode = 'smart' | 'ar' | 'sun' | 'manual';

export default function QiblaView({
  qiblaDirection: initialQibla,
  distanceToKaabaKm: initialDistance,
  city = 'موقعك الحالي',
  location,
  settings,
}: QiblaProps) {
  const [activeMode, setActiveMode] = useState<CompassMode>('smart');
  const [heading, setHeading] = useState<number | null>(null);
  const [manualRotation, setManualRotation] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [showCalibrationGuide, setShowCalibrationGuide] = useState(false);
  const [soundAlert, setSoundAlert] = useState<boolean>(true);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isLockedOnQibla, setIsLockedOnQibla] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const hasTriggeredChimeRef = useRef(false);

  const userLat = location?.latitude ?? 21.4225;
  const userLng = location?.longitude ?? 39.8262;

  const qiblaAngle = initialQibla ?? calculateQiblaBearing(userLat, userLng);
  const distanceKm = initialDistance ?? calculateDistanceToKaaba(userLat, userLng);
  const directionMeta = getArabicDirectionName(qiblaAngle);
  const sunPos = calculateSunPosition(userLat, userLng);

  useEffect(() => {
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof (DeviceOrientationEvent as any).requestPermission === 'function'
    ) {
      setNeedsPermission(true);
    } else {
      startCompass();
    }

    return () => {
      stopSensors();
      stopCamera();
    };
  }, []);

  const stopSensors = () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('deviceorientationabsolute', handleOrientation as any);
      window.removeEventListener('deviceorientation', handleOrientation);
    }
  };

  const startCompass = () => {
    if (typeof window !== 'undefined' && window.DeviceOrientationEvent) {
      if ('ondeviceorientationabsolute' in window) {
        window.addEventListener('deviceorientationabsolute', handleOrientation as any);
      } else {
        (window as any).addEventListener('deviceorientation', handleOrientation);
      }
      setNeedsPermission(false);
      setError(null);
    } else {
      setError(
        'جهازك لا يدعم مستشعر البوصلة الجيروسكوبي. يمكنك استخدام التدوير اليدوي أو محاذاة الشمس.'
      );
    }
  };

  const requestPermission = async () => {
    try {
      if (
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof (DeviceOrientationEvent as any).requestPermission === 'function'
      ) {
        const permission = await (DeviceOrientationEvent as any).requestPermission();
        if (permission === 'granted') {
          startCompass();
        } else {
          setError('تم رفض إذن مستشعر الاتجاه في إعدادات المتصفح.');
        }
      }
    } catch (err) {
      setError('تعذر تفعيل مستشعر الاتجاه تلقائياً.');
    }
  };

  const handleOrientation = (event: DeviceOrientationEvent) => {
    const alpha = event.alpha;
    const webkitAlpha = (event as any).webkitCompassHeading;

    if (webkitAlpha !== undefined && webkitAlpha !== null) {
      setHeading(webkitAlpha);
    } else if (alpha !== null) {
      const computedHeading = (360 - alpha) % 360;
      setHeading(computedHeading);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('الكاميرا غير مدعومة في هذا المتصفح.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setCameraError('تعذر فتح الكاميرا للواقع المعزز. يرجى التحقق من أذونات الكاميرا.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (activeMode === 'ar') {
      startCamera();
    } else {
      stopCamera();
    }
  }, [activeMode]);

  const currentAngle = activeMode === 'manual' ? manualRotation : heading ?? 0;
  const relativeQiblaDiff = ((qiblaAngle - currentAngle + 540) % 360) - 180;
  const isAligned = Math.abs(relativeQiblaDiff) <= 3.5;

  useEffect(() => {
    setIsLockedOnQibla(isAligned);

    if (isAligned) {
      if (!hasTriggeredChimeRef.current) {
        hasTriggeredChimeRef.current = true;
        if (soundAlert && settings?.soundEnabled !== false) {
          soundFx.playMilestone();
        }
        if (settings?.hapticEnabled !== false && 'vibrate' in navigator) {
          try {
            navigator.vibrate([60, 40, 60]);
          } catch (e) {
            // Ignored
          }
        }
      }
    } else {
      hasTriggeredChimeRef.current = false;
    }
  }, [isAligned, soundAlert, settings]);

  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; angle: number }>({
    x: 0,
    y: 0,
    angle: 0,
  });

  const handlePointerDown = (e: React.PointerEvent) => {
    if (activeMode !== 'manual') return;
    setIsDragging(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const clickAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      angle: (clickAngle - manualRotation + 360) % 360,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || activeMode !== 'manual') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const currentDragAngle =
      Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
    const newRotation = (currentDragAngle - dragStartRef.current.angle + 360) % 360;
    setManualRotation(Math.round(newRotation));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header & City Strip */}
      <div className="bg-white dark:bg-[#131b22] p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 text-right">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200/60 dark:border-emerald-900/60">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              بوصلة اتجاه القبلة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 tabular-nums">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{city}</span>
              <span aria-hidden="true">·</span>
              <span>المسافة للكعبة: {distanceKm.toLocaleString('ar-EG')} كم</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setSoundAlert(!soundAlert)}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              soundAlert
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                : 'bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-slate-500'
            }`}
            title="التنبيه الصوتي عند مطابقة القبلة"
            aria-label="التنبيه الصوتي"
          >
            {soundAlert ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowCalibrationGuide(true)}
            className="min-h-[44px] px-3.5 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-stone-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>معايرة البوصلة</span>
          </button>
        </div>
      </div>

      {/* Mode Selection Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 bg-stone-200/70 dark:bg-slate-800/80 rounded-2xl text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveMode('smart')}
          className={`min-h-[44px] py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeMode === 'smart'
              ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span>البوصلة الحية</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('ar')}
          className={`min-h-[44px] py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeMode === 'ar'
              ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span>الواقع المعزز</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('sun')}
          className={`min-h-[44px] py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeMode === 'sun'
              ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Sun className="w-4 h-4 text-amber-500 shrink-0" />
          <span>محاذاة الشمس</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('manual')}
          className={`min-h-[44px] py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeMode === 'manual'
              ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Sliders className="w-4 h-4 shrink-0" />
          <span>تدوير يدوي</span>
        </button>
      </div>

      {/* Sensor Error Notice if Any */}
      {error && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 p-4 rounded-2xl text-xs font-medium">
          {error}
        </div>
      )}

      {/* iOS Permission Request */}
      {needsPermission && (
        <div className="bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 p-5 rounded-2xl text-center border border-amber-200 dark:border-amber-800/70 space-y-3">
          <ShieldCheck className="w-8 h-8 mx-auto text-amber-600" />
          <h3 className="font-bold text-sm">مطلوب تفعيل مستشعر البوصلة</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            يتطلب جهازك الإذن للوصول إلى مستشعر الاتجاه لتوجيهك بدقة نحو الكعبة المشرفة.
          </p>
          <button
            type="button"
            onClick={requestPermission}
            className="min-h-[44px] py-2.5 px-6 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer"
          >
            تفعيل مستشعر الاتجاه
          </button>
        </div>
      )}

      {/* Main Content Grid (Compass Stage + Alignment & Geodetic Metrics) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Stage Column */}
        <div className="lg:col-span-7 bg-white dark:bg-[#131b22] p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 flex flex-col items-center space-y-5">
          {/* Alignment Status Banner */}
          <div
            className={`w-full py-3.5 px-4 rounded-2xl flex items-center justify-between transition-colors border ${
              isLockedOnQibla
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-stone-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100 border-stone-200/80 dark:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isLockedOnQibla
                    ? 'bg-white text-emerald-700'
                    : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {isLockedOnQibla ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <Navigation
                    className="w-4 h-4 transition-transform duration-200"
                    style={{ transform: `rotate(${relativeQiblaDiff}deg)` }}
                  />
                )}
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold">
                  {isLockedOnQibla
                    ? 'أنت متجه تماماً نحو الكعبة المشرفة'
                    : `أدر جهازك ${relativeQiblaDiff > 0 ? 'يميناً' : 'يساراً'} بمقدار ${Math.abs(Math.round(relativeQiblaDiff))}°`}
                </h4>
                <span className="text-[11px] opacity-80 block">
                  {isLockedOnQibla
                    ? 'الاتجاه دقيق ومطابق للمسجد الحرام'
                    : 'حاذِ إبرة القبلة الذهبية مع المؤشر العلوي'}
                </span>
              </div>
            </div>

            <div className="text-left font-mono tabular-nums" dir="ltr">
              <span
                className={`text-base font-extrabold block ${
                  isLockedOnQibla ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {Math.round(currentAngle)}°
              </span>
              <span className="text-[10px] block opacity-75">الهدف {qiblaAngle.toFixed(1)}°</span>
            </div>
          </div>

          {/* MODE 1 & 4: Smart Dial / Manual Dial */}
          {(activeMode === 'smart' || activeMode === 'manual') && (
            <div className="flex flex-col items-center py-2">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className={`relative w-72 h-72 sm:w-80 sm:h-80 rounded-full border-8 border-stone-200 dark:border-slate-800 shadow-xl bg-gradient-to-b from-slate-900 via-slate-950 to-black p-2 flex items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing ${
                  isLockedOnQibla ? 'ring-4 ring-emerald-500/50' : ''
                }`}
              >
                {/* Top North Pointer */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-30">
                  <div className="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[10px] border-t-emerald-500" />
                </div>

                {/* Rotating Disc */}
                <div
                  className="absolute inset-3 rounded-full transition-transform duration-200 ease-out flex items-center justify-center overflow-hidden"
                  style={{ transform: `rotate(${-currentAngle}deg)` }}
                >
                  {[...Array(72)].map((_, i) => {
                    const deg = i * 5;
                    const isMajor = deg % 30 === 0;
                    const isCardinal = deg % 90 === 0;

                    return (
                      <div
                        key={deg}
                        className="absolute inset-0 flex flex-col items-center pointer-events-none"
                        style={{ transform: `rotate(${deg}deg)` }}
                      >
                        <div
                          className={`w-0.5 rounded-full ${
                            isCardinal
                              ? 'h-3.5 bg-emerald-400'
                              : isMajor
                              ? 'h-2.5 bg-slate-300'
                              : 'h-1.5 bg-slate-600'
                          }`}
                        />
                        {isMajor && (
                          <span className="text-[8px] font-mono text-slate-400 mt-1 transform rotate-180">
                            {deg}
                          </span>
                        )}
                      </div>
                    );
                  })}

                  <div className="absolute inset-7 flex flex-col items-center justify-between text-xs font-bold">
                    <span className="text-red-400 font-mono text-sm">N · ش</span>
                    <span className="text-slate-400 font-mono text-xs">S · ج</span>
                  </div>

                  <div className="absolute inset-7 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400 font-mono text-xs">W · غ</span>
                    <span className="text-slate-400 font-mono text-xs">E · ق</span>
                  </div>

                  {/* Sun Azimuth Indicator */}
                  {sunPos.isSunUp && (
                    <div
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      style={{ transform: `rotate(${sunPos.azimuth}deg)` }}
                    >
                      <div className="w-1 h-28 relative -top-14 origin-bottom flex flex-col items-center">
                        <div className="w-4 h-4 rounded-full bg-amber-400 border border-amber-200 shadow-sm" />
                      </div>
                    </div>
                  )}

                  {/* Qibla Needle */}
                  <div
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    style={{ transform: `rotate(${qiblaAngle}deg)` }}
                  >
                    <div className="w-1.5 h-28 bg-gradient-to-t from-emerald-600 via-amber-400 to-amber-300 rounded-full relative -top-14 origin-bottom flex flex-col items-center z-20">
                      <div className="absolute -top-5 w-8 h-8 rounded-xl bg-slate-900 border-2 border-amber-400 flex items-center justify-center text-xs shadow-md">
                        🕋
                      </div>
                    </div>
                  </div>
                </div>

                {/* Central Hub */}
                <div
                  className={`w-11 h-11 rounded-full border-2 shadow-lg z-30 flex items-center justify-center transition-colors ${
                    isLockedOnQibla
                      ? 'bg-emerald-600 border-white text-white'
                      : 'bg-slate-900 border-emerald-500/50 text-emerald-400'
                  }`}
                >
                  {isLockedOnQibla ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Crosshair className="w-4 h-4" />
                  )}
                </div>
              </div>

              {activeMode === 'manual' && (
                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>اسحب القرص بإصبعك لتدوير البوصلة يدوياً</span>
                </p>
              )}
            </div>
          )}

          {/* MODE 2: AR Camera */}
          {activeMode === 'ar' && (
            <div className="w-full relative rounded-2xl overflow-hidden bg-black aspect-[3/4] max-h-[440px] flex items-center justify-center border border-slate-800">
              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-400/50 border-b border-dashed border-emerald-400 pointer-events-none" />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div
                      className={`w-24 h-24 rounded-full border-2 border-dashed flex items-center justify-center transition-all ${
                        isLockedOnQibla
                          ? 'border-emerald-400 scale-110 bg-emerald-500/20'
                          : 'border-white/50'
                      }`}
                    />
                  </div>
                  <div
                    className="absolute pointer-events-none transition-transform duration-150 flex flex-col items-center"
                    style={{
                      transform: `translate(${relativeQiblaDiff * 6}px, -18px)`,
                      opacity: Math.abs(relativeQiblaDiff) < 45 ? 1 : 0.25,
                    }}
                  >
                    <div
                      className={`p-3 rounded-2xl backdrop-blur-md border flex items-center gap-2 shadow-xl ${
                        isLockedOnQibla
                          ? 'bg-emerald-700/90 border-white text-white scale-110'
                          : 'bg-black/75 border-amber-400/80 text-amber-300'
                      }`}
                    >
                      <span className="text-xl">🕋</span>
                      <div className="text-right">
                        <span className="text-xs font-bold block">الكعبة المشرفة</span>
                        <span className="text-[10px] font-mono tabular-nums block">
                          {distanceKm.toLocaleString('ar-EG')} كم
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="absolute top-3 inset-x-3 bg-black/65 backdrop-blur-md text-white p-3 rounded-xl border border-white/10 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-emerald-400" />
                      <span>تتبع مباشر عبر الكاميرا</span>
                    </div>
                    <span className="font-mono font-bold text-emerald-400 tabular-nums" dir="ltr">
                      {Math.round(relativeQiblaDiff)}°
                    </span>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center text-white space-y-4">
                  <Camera className="w-10 h-10 mx-auto text-emerald-400" />
                  <h3 className="font-bold text-sm">كاميرا الواقع المعزز</h3>
                  <p className="text-xs text-slate-300 max-w-xs mx-auto">
                    {cameraError ||
                      'يرجى السماح بصلاحية الكاميرا لعرض موقع الكعبة المشرفة في الأفق المباشر.'}
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="min-h-[44px] py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    تفعيل الكاميرا
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MODE 3: Solar Alignment */}
          {activeMode === 'sun' && (
            <div className="w-full space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Sun className="w-5 h-5 text-amber-500" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    تحديد القبلة بمسار الشمس والظل
                  </h3>
                </div>
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  {sunPos.isSunUp ? 'الشمس ظاهرة الآن' : 'ليلاً / قبل الشروق'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 bg-stone-50 dark:bg-slate-800/60 rounded-xl">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    زاوية الشمس
                  </span>
                  <span
                    className="text-base sm:text-lg font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400"
                    dir="ltr"
                  >
                    {sunPos.azimuth.toFixed(1)}°
                  </span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-slate-800/60 rounded-xl">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    زاوية القبلة
                  </span>
                  <span
                    className="text-base sm:text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400"
                    dir="ltr"
                  >
                    {qiblaAngle.toFixed(1)}°
                  </span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-slate-800/60 rounded-xl">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    اتجاه الظل
                  </span>
                  <span
                    className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-800 dark:text-slate-100"
                    dir="ltr"
                  >
                    {sunPos.shadowAzimuth.toFixed(1)}°
                  </span>
                </div>
              </div>

              <div className="p-4 bg-stone-50 dark:bg-slate-800/50 rounded-2xl text-xs leading-relaxed space-y-1.5 text-slate-700 dark:text-slate-300">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mb-2">
                  <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>طريقة التحديد بالظل</span>
                </h4>
                <p>1. ضع شاخصاً عمودياً على أرض مستوية في وضح النهار.</p>
                <p>
                  2. يمتد خط الظل نحو زاوية{' '}
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                    {sunPos.shadowAzimuth.toFixed(1)}°
                  </span>
                  .
                </p>
                <p>
                  3. الفرق بين الظل والقبلة يساوي{' '}
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {Math.abs(Math.round(qiblaAngle - sunPos.shadowAzimuth))}°
                  </span>
                  .
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Geodetic Details Column */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131b22] p-5 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>البيانات الجغرافية والإحداثيات</span>
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 bg-stone-50 dark:bg-slate-800/60 rounded-xl">
              <span className="text-slate-500 dark:text-slate-400 block mb-1">خط العرض</span>
              <span
                className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100"
                dir="ltr"
              >
                {userLat.toFixed(4)}° N
              </span>
            </div>

            <div className="p-3.5 bg-stone-50 dark:bg-slate-800/60 rounded-xl">
              <span className="text-slate-500 dark:text-slate-400 block mb-1">خط الطول</span>
              <span
                className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100"
                dir="ltr"
              >
                {userLng.toFixed(4)}° E
              </span>
            </div>

            <div className="p-3.5 bg-stone-50 dark:bg-slate-800/60 rounded-xl">
              <span className="text-slate-500 dark:text-slate-400 block mb-1">جهة القبلة</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {directionMeta.ar}
              </span>
            </div>

            <div className="p-3.5 bg-stone-50 dark:bg-slate-800/60 rounded-xl">
              <span className="text-slate-500 dark:text-slate-400 block mb-1">إحداثيات الكعبة</span>
              <span
                className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100"
                dir="ltr"
              >
                21.4225° N
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Calibration Bottom Sheet / Modal */}
      <AnimatePresence>
        {showCalibrationGuide && (
          <div
            onClick={() => setShowCalibrationGuide(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#131b22] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 pb-safe shadow-2xl border-t sm:border border-stone-200 dark:border-slate-800 text-center space-y-4"
            >
              <div className="w-10 h-1 bg-stone-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <RefreshCw className="w-6 h-6" />
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                معايرة بوصلة الهاتف
              </h3>

              <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed text-right">
                <p>1. حرّك هاتفك في الهواء على شكل رقم (8) أو علامة (∞) ثلاث مرات.</p>
                <p>2. ضع الهاتف مستوياً وموازياً لسطح الأرض.</p>
                <p>3. ابتعد عن الأجسام المعدنية وأغطية الهواتف المغناطيسية.</p>
              </div>

              <button
                type="button"
                onClick={() => setShowCalibrationGuide(false)}
                className="w-full min-h-[48px] py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl text-sm transition-colors cursor-pointer"
              >
                فهمت ذلك
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
