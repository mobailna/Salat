import React, { useState, useRef, useEffect } from 'react';
import {
  Volume2,
  Play,
  Pause,
  X,
  Music,
  Clock,
  Sparkles,
  Upload,
  Check,
  VolumeX,
  Volume1,
  Copy,
  Shuffle,
  ListOrdered,
  FileAudio,
  Trash2,
  Plus,
  Dices,
} from 'lucide-react';
import { ATHAN_AUDIO_URLS, POST_PRAYER_DUA_DATA, fileToDataUrl } from '../utils/audio';
import { AppSettings, PostPrayerDuaAudioFile } from '../types';
import { speakArabicText, stopSpeaking } from '../utils';

interface AthanPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  prayerName?: string;
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  initialTab?: 'athan' | 'dua';
}

const ATHAN_TRACKS = [
  { id: 'custom', name: 'ملف الأذان المرفوع (اذان.mp3)', maqam: 'الملف الافتراضي المخصص', duration: 'مخصص' },
  { id: 'makkah', name: 'أذان المسجد الحرام - مكة المكرمة', maqam: 'المقام الحجازي (الشيخ علي ملا)', duration: '3:45' },
  { id: 'madinah', name: 'أذان المسجد النبوي - المدينة المنورة', maqam: 'المقام المدني الشريف', duration: '3:20' },
  { id: 'quds', name: 'أذان المسجد الأقصى المبارك - القدس', maqam: 'المقام البياتي العريق', duration: '3:30' },
  { id: 'egypt', name: 'أذان الجامع الأزهر - مصر', maqam: 'الشيخ محمد رفعت', duration: '3:50' },
  { id: 'takbeer', name: 'تكبيرات العيد والأيام المباركة', maqam: 'المسجد الحرام بمكة', duration: '4:10' },
];

export default function AthanPlayerModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  initialTab = 'athan',
}: AthanPlayerModalProps) {
  const [activeTab, setActiveTab] = useState<'athan' | 'dua'>(initialTab);
  const [selectedTrack, setSelectedTrack] = useState<string>(settings.athanSound || 'custom');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPlayingDua, setIsPlayingDua] = useState<boolean>(false);
  const [playingDuaFileId, setPlayingDuaFileId] = useState<string | null>(null);
  const [isSpeakingDua, setIsSpeakingDua] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.85);
  const [copied, setCopied] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const duaAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputAthanRef = useRef<HTMLInputElement | null>(null);
  const fileInputMultiDuaRef = useRef<HTMLInputElement | null>(null);

  const duaFiles: PostPrayerDuaAudioFile[] =
    settings.postPrayerDuaFiles && settings.postPrayerDuaFiles.length > 0
      ? settings.postPrayerDuaFiles
      : [
          {
            id: 'default_dua_1',
            name: settings.customPostPrayerDuaName || 'دعاء بعد الصلاة (أذكار الاستغفار والسلام)',
            audioUrl: settings.customPostPrayerDuaAudioUrl || '/audio/post_prayer_dua.mp3',
            size: '1.2 MB',
            addedAt: 'افتراضي',
          },
        ];

  const playMode = settings.postPrayerDuaPlayMode || 'random';

  const showNotice = (text: string, tone: 'info' | 'warn' = 'info') => {
    setNotice({ text, tone });
    setTimeout(() => setNotice(null), 4000);
  };

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      if (duaAudioRef.current) {
        duaAudioRef.current.pause();
        setIsPlayingDua(false);
      }
      stopSpeaking();
      setIsSpeakingDua(false);
      setPlayingDuaFileId(null);
    }
  }, [isOpen]);

  const togglePlayAthan = (trackId: string) => {
    if (!audioRef.current) return;

    if (duaAudioRef.current && isPlayingDua) {
      duaAudioRef.current.pause();
      setIsPlayingDua(false);
      setPlayingDuaFileId(null);
    }
    stopSpeaking();
    setIsSpeakingDua(false);

    if (selectedTrack === trackId && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setSelectedTrack(trackId);

      let src = ATHAN_AUDIO_URLS[trackId] || ATHAN_AUDIO_URLS.makkah;
      if (trackId === 'custom' && settings.customAthanAudioUrl) {
        src = settings.customAthanAudioUrl;
      }

      audioRef.current.src = src;
      audioRef.current.volume = volume;
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          if (trackId === 'custom' && audioRef.current) {
            audioRef.current.src = ATHAN_AUDIO_URLS.makkah;
            audioRef.current
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => setIsPlaying(false));
          } else {
            setIsPlaying(false);
          }
        });
    }
  };

  const togglePlayDuaFile = (file: PostPrayerDuaAudioFile) => {
    if (!duaAudioRef.current) return;

    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    stopSpeaking();
    setIsSpeakingDua(false);

    if (isPlayingDua && playingDuaFileId === file.id) {
      duaAudioRef.current.pause();
      setIsPlayingDua(false);
      setPlayingDuaFileId(null);
    } else {
      duaAudioRef.current.src = file.audioUrl;
      duaAudioRef.current.volume = volume;
      duaAudioRef.current
        .play()
        .then(() => {
          setIsPlayingDua(true);
          setPlayingDuaFileId(file.id);
        })
        .catch(() => {
          setIsPlayingDua(false);
          setPlayingDuaFileId(null);
          handleReadDuaTTS();
        });
    }
  };

  const handleTestRandomDua = () => {
    if (duaFiles.length === 0) return;
    const randomIndex = Math.floor(Math.random() * duaFiles.length);
    const chosenFile = duaFiles[randomIndex];
    showNotice(`تم اختيار «${chosenFile.name}» عشوائياً`, 'info');
    togglePlayDuaFile(chosenFile);
  };

  const handleReadDuaTTS = () => {
    if (isSpeakingDua) {
      stopSpeaking();
      setIsSpeakingDua(false);
    } else {
      if (audioRef.current) audioRef.current.pause();
      if (duaAudioRef.current) duaAudioRef.current.pause();
      setIsPlaying(false);
      setIsPlayingDua(false);
      setPlayingDuaFileId(null);

      setIsSpeakingDua(true);
      speakArabicText(POST_PRAYER_DUA_DATA.fullText, () => {
        setIsSpeakingDua(false);
      });
    }
  };

  const handleCustomAthanUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const file = files[0];
      try {
        const dataUrl = await fileToDataUrl(file);
        onUpdateSettings({
          ...settings,
          customAthanAudioUrl: dataUrl,
          customAthanName: file.name,
          athanSound: 'custom',
        });
        setSelectedTrack('custom');
        showNotice(`تم حفظ ملف الأذان «${file.name}»`, 'info');
      } catch (err) {
        console.error('Failed to read athan file:', err);
      }
    }
  };

  const handleMultipleDuaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const newFiles: PostPrayerDuaAudioFile[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      try {
        const dataUrl = await fileToDataUrl(file);
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        newFiles.push({
          id: `dua_audio_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 5)}`,
          name: file.name,
          audioUrl: dataUrl,
          size: `${sizeMb} MB`,
          addedAt: 'مرفوع حديثاً',
        });
      } catch (err) {
        console.error('Failed to read file:', file.name, err);
      }
    }

    if (newFiles.length > 0) {
      const updatedList = [...duaFiles, ...newFiles];
      onUpdateSettings({
        ...settings,
        postPrayerDuaFiles: updatedList,
        customPostPrayerDuaAudioUrl: updatedList[0].audioUrl,
        customPostPrayerDuaName: updatedList[0].name,
      });
      showNotice(`تمت إضافة ${newFiles.length} ملف دعاء بنجاح`, 'info');
    }

    if (e.target) {
      e.target.value = '';
    }
  };

  const handleDeleteDuaFile = (fileId: string) => {
    if (duaFiles.length <= 1) {
      showNotice('يجب الإبقاء على ملف دعاء واحد على الأقل.', 'warn');
      return;
    }

    if (playingDuaFileId === fileId && duaAudioRef.current) {
      duaAudioRef.current.pause();
      setIsPlayingDua(false);
      setPlayingDuaFileId(null);
    }

    const updatedList = duaFiles.filter((f) => f.id !== fileId);
    onUpdateSettings({
      ...settings,
      postPrayerDuaFiles: updatedList,
      customPostPrayerDuaAudioUrl: updatedList[0]?.audioUrl,
      customPostPrayerDuaName: updatedList[0]?.name,
    });
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) audioRef.current.volume = val;
    if (duaAudioRef.current) duaAudioRef.current.volume = val;
  };

  const handleCopyDua = () => {
    navigator.clipboard.writeText(POST_PRAYER_DUA_DATA.fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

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

        <audio ref={audioRef} onEnded={() => setIsPlaying(false)} onError={() => setIsPlaying(false)} />
        <audio
          ref={duaAudioRef}
          onEnded={() => {
            setIsPlayingDua(false);
            setPlayingDuaFileId(null);
          }}
          onError={() => {
            setIsPlayingDua(false);
            setPlayingDuaFileId(null);
          }}
        />

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-[#0a2f20] text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-2xl flex items-center justify-center">
              <Volume2 className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">صوت الأذان ودعاء بعد الصلاة</h2>
              <p className="text-xs text-emerald-100/80">
                تخصيص نغمة الأذان وتشغيل الأدعية العشوائية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="grid grid-cols-2 bg-slate-100 dark:bg-[#0d141a] p-1.5 gap-1.5 border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('athan')}
            className={`min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-2 transition-all ${
              activeTab === 'athan'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Music className="w-4 h-4 shrink-0" />
            <span className="truncate">صوت الأذان</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dua')}
            className={`min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-2 transition-all ${
              activeTab === 'dua'
                ? 'bg-white dark:bg-[#131b22] text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span className="truncate tabular-nums">أدعية بعد الصلاة ({duaFiles.length})</span>
          </button>
        </div>

        {/* Inline Notice Banner */}
        {notice && (
          <div
            className={`px-4 py-2.5 text-xs font-bold flex items-center justify-between border-b ${
              notice.tone === 'warn'
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            <span>{notice.text}</span>
            <Dices className="w-4 h-4 shrink-0" />
          </div>
        )}

        {/* Tab 1: Athan Player */}
        {activeTab === 'athan' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <label className="min-h-[56px] p-4 bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl flex items-center justify-between gap-3 cursor-pointer">
              <div className="space-y-0.5">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 block">
                  تشغيل الأذان تلقائياً عند دخول الوقت
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  يعمل عند أذان الفجر والظهر والعصر والمغرب والعشاء
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoAthanEnabled}
                onChange={(e) => onUpdateSettings({ ...settings, autoAthanEnabled: e.target.checked })}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer shrink-0"
              />
            </label>

            {/* Custom Athan Upload */}
            <div className="p-4 bg-slate-50 dark:bg-[#0d141a] border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-right">
                <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white truncate">
                    {settings.customAthanName ? `الملف الحالي: ${settings.customAthanName}` : 'رفع ملف أذان مخصص'}
                  </h4>
                  <span className="text-[11px] text-slate-400">MP3, WAV, OGG</span>
                </div>
              </div>

              <input
                type="file"
                ref={fileInputAthanRef}
                accept="audio/*"
                onChange={handleCustomAthanUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputAthanRef.current?.click()}
                className="min-h-[44px] px-4 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0"
              >
                <Upload className="w-4 h-4" />
                <span>رفع ملف الأذان</span>
              </button>
            </div>

            {/* Track Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                اختر نغمة الأذان المعتمدة
              </label>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {ATHAN_TRACKS.map((track) => {
                  const isSelected = selectedTrack === track.id;
                  const isThisPlaying = isSelected && isPlaying;

                  return (
                    <div
                      key={track.id}
                      onClick={() => {
                        onUpdateSettings({ ...settings, athanSound: track.id });
                        togglePlayAthan(track.id);
                      }}
                      className={`min-h-[56px] flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 shadow-xs'
                          : 'bg-white dark:bg-[#0d141a] border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                            isThisPlaying
                              ? 'bg-emerald-700 text-white shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isThisPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 translate-x-[-1px]" />}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                            {track.name}
                          </h4>
                          <span className="text-[11px] text-slate-400 block truncate">{track.maqam}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">{track.duration}</span>
                        {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Volume Control */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-xs text-slate-500 font-bold shrink-0">الصوت</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={handleVolumeChange}
                className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
              <span className="text-xs font-mono tabular-nums font-bold text-slate-600 dark:text-slate-300 w-10 text-left">
                {Math.round(volume * 100)}%
              </span>
            </div>
          </div>
        )}

        {/* Tab 2: Post-Prayer Dua */}
        {activeTab === 'dua' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <label className="min-h-[56px] p-4 bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200 dark:border-teal-800/50 rounded-2xl flex items-center justify-between gap-3 cursor-pointer">
              <div className="space-y-0.5">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 block">
                  تشغيل دعاء بعد الصلاة تلقائياً
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  يعمل بعد انقضاء المدة المحددة عقب الأذان
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPostPrayerDuaEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, autoPostPrayerDuaEnabled: e.target.checked })
                }
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer shrink-0"
              />
            </label>

            {/* Playback Mode Selector */}
            <div className="p-4 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Shuffle className="w-4 h-4 text-emerald-600" />
                  <span>نمط تشغيل الأدعية بعد الصلاة</span>
                </h4>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, postPrayerDuaPlayMode: 'random' })}
                  className={`min-h-[68px] p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                    playMode === 'random'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                      : 'bg-white dark:bg-[#131b22] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Shuffle className="w-4 h-4" />
                  <span className="text-xs font-bold">عشوائي</span>
                  <span className="text-[10px] opacity-80 hidden sm:inline">مختلف كل صلاة</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, postPrayerDuaPlayMode: 'sequential' })}
                  className={`min-h-[68px] p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                    playMode === 'sequential'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                      : 'bg-white dark:bg-[#131b22] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <ListOrdered className="w-4 h-4" />
                  <span className="text-xs font-bold">بالتتابع</span>
                  <span className="text-[10px] opacity-80 hidden sm:inline">بالترتيب</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, postPrayerDuaPlayMode: 'single' })}
                  className={`min-h-[68px] p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                    playMode === 'single'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                      : 'bg-white dark:bg-[#131b22] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <FileAudio className="w-4 h-4" />
                  <span className="text-xs font-bold">ملف محدد</span>
                  <span className="text-[10px] opacity-80 hidden sm:inline">المختار فقط</span>
                </button>
              </div>
            </div>

            {/* Adjustable Delay Minutes */}
            <div className="p-4 bg-slate-50 dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  توقيت التشغيل بعد الأذان
                </span>
                <span className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg">
                  {settings.postPrayerDuaDelayMinutes} د
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-mono tabular-nums text-slate-400">1 د</span>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="1"
                  value={settings.postPrayerDuaDelayMinutes}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      postPrayerDuaDelayMinutes: parseInt(e.target.value, 10),
                    })
                  }
                  className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <span className="text-xs font-mono tabular-nums text-slate-400">30 د</span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[3, 5, 7, 10, 15, 20].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, postPrayerDuaDelayMinutes: mins })}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                      settings.postPrayerDuaDelayMinutes === mins
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white dark:bg-[#131b22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {mins === 5 ? '5 د (افتراضي)' : `${mins} د`}
                  </button>
                ))}
              </div>
            </div>

            {/* Multiple Dua Audio Files */}
            <div className="p-4 bg-white dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                    <FileAudio className="w-4 h-4 text-emerald-600" />
                    <span className="tabular-nums">ملفات الأدعية المرفوعة ({duaFiles.length})</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    ارفع عدة ملفات صوتية ليتم التبديل بينها تلقائياً
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTestRandomDua}
                    className="min-h-[44px] px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Dices className="w-4 h-4" />
                    <span>تجربة عشوائي</span>
                  </button>

                  <input
                    type="file"
                    ref={fileInputMultiDuaRef}
                    accept="audio/*"
                    multiple
                    onChange={handleMultipleDuaUpload}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputMultiDuaRef.current?.click()}
                    className="min-h-[44px] px-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>رفع ملفات</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto">
                {duaFiles.map((file, idx) => {
                  const isThisPlaying = isPlayingDua && playingDuaFileId === file.id;
                  const isSelected = settings.selectedPostPrayerDuaFileId === file.id;

                  return (
                    <div
                      key={file.id}
                      className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                        isThisPlaying
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                          : isSelected
                          ? 'bg-slate-50 dark:bg-slate-800/60 border-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-50/70 dark:bg-[#131b22] border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden text-right">
                        <button
                          type="button"
                          onClick={() => togglePlayDuaFile(file)}
                          className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                            isThisPlaying
                              ? 'bg-emerald-700 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                          }`}
                          aria-label="تشغيل أو إيقاف"
                        >
                          {isThisPlaying ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4 fill-current translate-x-[-1px]" />
                          )}
                        </button>

                        <div className="overflow-hidden">
                          <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {idx + 1}. {file.name}
                          </h5>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 tabular-nums">
                            {file.size && <span>{file.size}</span>}
                            {file.addedAt && <span>· {file.addedAt}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {playMode === 'single' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                ...settings,
                                selectedPostPrayerDuaFileId: file.id,
                                customPostPrayerDuaAudioUrl: file.audioUrl,
                                customPostPrayerDuaName: file.name,
                              })
                            }
                            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-xs font-bold ${
                              isSelected
                                ? 'bg-emerald-700 text-white'
                                : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                            }`}
                            title="اختيار هذا الملف"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteDuaFile(file.id)}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors"
                          title="حذف هذا الملف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Smart TTS Reader */}
            <div className="p-4 bg-white dark:bg-[#0d141a] border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  النص الشرعي لأدعية ما بعد الصلاة
                </h4>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReadDuaTTS}
                    className="min-h-[40px] px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    {isSpeakingDua ? (
                      <>
                        <VolumeX className="w-4 h-4 text-red-500" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Volume1 className="w-4 h-4 text-emerald-600" />
                        <span>قراءة صوتية</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyDua}
                    className="min-h-[40px] px-2.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold"
                  >
                    <Copy className="w-4 h-4" />
                    <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-[#131b22] rounded-xl border border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-amiri text-right whitespace-pre-line max-h-36 overflow-y-auto">
                {POST_PRAYER_DUA_DATA.fullText}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d141a]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            {activeTab === 'athan'
              ? 'يتم حفظ نغمة الأذان مباشرة'
              : `تشغيل الدعاء (${playMode === 'random' ? 'عشوائياً' : playMode === 'sequential' ? 'بالتتابع' : 'الملف المحدد'}) بعد ${settings.postPrayerDuaDelayMinutes} دقائق`}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-6 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm transition-colors"
          >
            تم والحفظ
          </button>
        </div>
      </div>
    </div>
  );
}
