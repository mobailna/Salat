import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  CheckCircle2,
  Server,
  Terminal,
  X,
  Copy,
  Check,
  Package,
  Share,
  MoreVertical,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InstallModal({ isOpen, onClose }: InstallModalProps) {
  const [activeTab, setActiveTab] = useState<'mobile' | 'apk' | 'hosting'>('mobile');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (!isOpen) return null;

  const copyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const apkBuildCommands = `npm run build
npx cap sync android
cd android && ./gradlew assembleDebug`;

  const sampleNginxConfig = `server {
    listen 80;
    server_name azkari.example.com;
    root /var/www/azkari/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \\.(js|css|png|jpg|jpeg|gif|ico|svg|mp3)$ {
        expires 1y;
        add_header Cache-Control "public, no-transform";
    }
}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131b22] w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 mb-1 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-200/70 dark:border-emerald-800/40">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                تثبيت التطبيق ونسخة أندرويد
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تثبيت فوري على الهاتف أو تصدير حزمة أندرويد APK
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

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 p-2 bg-slate-100 dark:bg-[#0d141a] border-b border-slate-200 dark:border-slate-800 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('mobile')}
            className={`min-h-[44px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'mobile'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span className="truncate">تطبيق الهاتف</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('apk')}
            className={`min-h-[44px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'apk'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span className="truncate">أندرويد APK</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hosting')}
            className={`min-h-[44px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'hosting'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Server className="w-4 h-4 shrink-0" />
            <span className="truncate">الاستضافة</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'mobile' && (
            <div className="space-y-4">
              {/* Direct PWA Install Banner */}
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                      {isInstalled
                        ? 'التطبيق مثبت ويعمل بوضع التطبيق المستقل'
                        : 'تثبيت فوري كتطبيق هاتف مستقل (PWA)'}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mt-1">
                      يعمل التطبيق بملء الشاشة مع دعم العمل دون إنترنت، حفظ الأذكار، والتنبيهات الصوتية.
                    </p>
                  </div>
                </div>

                {isInstallable && !isInstalled && (
                  <button
                    type="button"
                    onClick={install}
                    className="w-full min-h-[46px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    تثبيت تطبيق أذكاري الآن
                  </button>
                )}
              </div>

              {/* Android Chrome */}
              <div className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <MoreVertical className="w-4 h-4 text-emerald-600" />
                  على هواتف أندرويد (Google Chrome)
                </h4>
                <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside pr-1 leading-relaxed">
                  <li>افتح المنصة في متصفح <b>Chrome</b>.</li>
                  <li>اضغط على زر القائمة الجانبية في أعلى الشاشة.</li>
                  <li>اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>
                </ol>
              </div>

              {/* iOS Safari */}
              <div className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Share className="w-4 h-4 text-emerald-600" />
                  على هواتف آيفون وآيباد (Safari)
                </h4>
                <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside pr-1 leading-relaxed">
                  <li>افتح المنصة في متصفح <b>Safari</b>.</li>
                  <li>اضغط على أيقونة المشاركة في شريط الأدوات السفلي.</li>
                  <li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> ثم اضغط <b>«إضافة»</b>.</li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'apk' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 space-y-2">
                <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
                  <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  مشروع أندرويد الأصلي جاهز للتصدير (Capacitor)
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  تم تجهيز إعدادات أندرويد الكاملة وحزمة المشروع داخل مجلد{' '}
                  <code className="font-mono bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded text-emerald-700 dark:text-emerald-300">
                    android/
                  </code>{' '}
                  مع صلاحيات الموقع الجغرافي والكاميرا والاهتزاز، لتوليد ملف APK مباشرة عبر Android Studio أو سطر الأوامر.
                </p>
              </div>

              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-white space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-400">أوامر بناء ملف APK على جهازك</span>
                  <button
                    type="button"
                    onClick={() => copyCode('apk', apkBuildCommands)}
                    className="min-h-[36px] flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 bg-slate-800 px-3 py-1 rounded-lg transition-colors"
                  >
                    {copiedId === 'apk' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === 'apk' ? 'تم النسخ' : 'نسخ الأوامر'}
                  </button>
                </div>
                <pre className="text-xs font-mono text-emerald-300 overflow-x-auto p-1 leading-relaxed" dir="ltr">
                  {apkBuildCommands}
                </pre>
                <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-800">
                  يتوفر ملف APK الناتج في المسار:{' '}
                  <span className="font-mono text-slate-200" dir="ltr">
                    android/app/build/outputs/apk/debug/app-debug.apk
                  </span>
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                <h4 className="text-xs font-bold text-slate-800 dark:text-white">
                  البديل السريع بدون تثبيت Android Studio:
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  بعد نشر التطبيق على أي استضافة HTTPS، يمكنك إدخال رابط الموقع في منصة <b>PWABuilder</b> لاستخراج حزمة APK موقعة جاهزة للنشر على Google Play أو التثبيت المباشر.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'hosting' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-[#0d141a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-600" />
                  خطوات البناء والنشر على السيرفر
                </h4>
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <p>1. قم ببناء النسخة الإنتاجية عبر الأمر:</p>
                  <pre className="p-2.5 bg-slate-900 text-emerald-400 font-mono rounded-xl text-xs" dir="ltr">
                    npm run build
                  </pre>
                  <p>
                    2. ارفع محتويات مجلد{' '}
                    <code className="bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-emerald-700 dark:text-emerald-400 font-mono">
                      dist/
                    </code>{' '}
                    إلى استضافتك (Vercel، Cloudflare Pages، Netlify، Nginx، cPanel).
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-white">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-slate-400">nginx.conf</span>
                  <button
                    type="button"
                    onClick={() => copyCode('nginx', sampleNginxConfig)}
                    className="min-h-[36px] flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 bg-slate-800 px-3 py-1 rounded-lg transition-colors"
                  >
                    {copiedId === 'nginx' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === 'nginx' ? 'تم النسخ' : 'نسخ الإعدادات'}
                  </button>
                </div>
                <pre className="text-xs font-mono text-slate-300 overflow-x-auto max-h-40 p-1" dir="ltr">
                  {sampleNginxConfig}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d141a]/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-6 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold rounded-xl text-sm transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
