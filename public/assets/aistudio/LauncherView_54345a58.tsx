import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Bell,
  BellOff,
  Bluetooth,
  BookOpen,
  Brain,
  Calculator,
  Calendar,
  Camera,
  CheckSquare,
  Clock,
  ExternalLink,
  FolderOpen,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Music,
  Play,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Unlock,
  Upload,
  Video,
  Watch,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { BONE31_ICON_IMAGE } from '../data/initialData';
import type {
  FlashcardItem,
  MainTab,
  OsAppItem,
  OsFunctionToggle,
  PlannerEntry,
  StudyTask,
  SubjectFolder,
  WorkspaceSection,
} from '../types/os';

interface LauncherViewProps {
  schoolModeActive: boolean;
  pinConfigured: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  apps: OsAppItem[];
  functions: OsFunctionToggle[];
  subjects: SubjectFolder[];
  planner: PlannerEntry[];
  tasks: StudyTask[];
  flashcards: FlashcardItem[];
  timetableImage: string | null;
  onUploadTimetableImage: (dataUrl: string | null) => void;
  onToggleTask: (id: string) => void;
  onOpenSubject: (subjectId: string) => void;
  onQuickAiAsk: (prompt: string) => void;
  onToggleSchoolMode: () => void;
  onOpenApp: (app: OsAppItem) => void;
  onNavigateTab: (tab: MainTab, workspaceTarget?: WorkspaceSection) => void;
  onOpenControlCenter: () => void;
  onRestartTutorial: () => void;
  isOnline: boolean;
}

const WEEKDAY_ORDER: Array<PlannerEntry['day']> = [
  'Montag',
  'Dienstag',
  'Mittwoch',
  'Donnerstag',
  'Freitag',
];

function parseDurationMinutes(timeRange: string): number | null {
  const match = timeRange.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  const diff = end - start;
  return diff > 0 ? diff : null;
}

function getStartMinutes(timeRange: string): number {
  const match = timeRange.match(/(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

function renderAppIcon(iconKey: OsAppItem['iconKey']) {
  const cls = 'h-6 w-6';
  switch (iconKey) {
    case 'folder':
      return <FolderOpen className={cls} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={cls} aria-hidden="true" />;
    case 'brain':
      return <Brain className={cls} aria-hidden="true" />;
    case 'watch':
      return <Watch className={cls} aria-hidden="true" />;
    case 'calculator':
      return <Calculator className={cls} aria-hidden="true" />;
    case 'video':
      return <Video className={cls} aria-hidden="true" />;
    case 'message':
      return <MessageSquare className={cls} aria-hidden="true" />;
    case 'music':
      return <Music className={cls} aria-hidden="true" />;
    case 'gamepad':
      return <Gamepad2 className={cls} aria-hidden="true" />;
    case 'globe':
      return <Globe className={cls} aria-hidden="true" />;
    default:
      return <FolderOpen className={cls} aria-hidden="true" />;
  }
}

function renderFunctionIcon(fn: OsFunctionToggle, effectiveAllowed: boolean) {
  const cls = 'h-4 w-4';
  switch (fn.iconKey) {
    case 'wifi':
      return effectiveAllowed ? <Wifi className={cls} aria-hidden="true" /> : <WifiOff className={cls} aria-hidden="true" />;
    case 'bell':
      return effectiveAllowed ? <Bell className={cls} aria-hidden="true" /> : <BellOff className={cls} aria-hidden="true" />;
    case 'mic':
      return effectiveAllowed ? <Mic className={cls} aria-hidden="true" /> : <MicOff className={cls} aria-hidden="true" />;
    case 'layers':
      return <Layers className={cls} aria-hidden="true" />;
    case 'camera':
      return <Camera className={cls} aria-hidden="true" />;
    case 'bluetooth':
      return <Bluetooth className={cls} aria-hidden="true" />;
  }
}

export const LauncherView: React.FC<LauncherViewProps> = ({
  schoolModeActive,
  pinConfigured,
  darkMode,
  onToggleDarkMode,
  apps,
  functions,
  subjects,
  planner,
  tasks,
  flashcards,
  timetableImage,
  onUploadTimetableImage,
  onToggleTask,
  onOpenSubject,
  onQuickAiAsk,
  onToggleSchoolMode,
  onOpenApp,
  onNavigateTab,
  onOpenControlCenter,
  onRestartTutorial,
  isOnline,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [activeLeisurePreview, setActiveLeisurePreview] = useState<OsAppItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [emblemError, setEmblemError] = useState(false);
  const [quickAiPrompt, setQuickAiPrompt] = useState('');
  const [timetableLightbox, setTimetableLightbox] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);
  const [batteryInfo, setBatteryInfo] = useState<{ level: number; charging: boolean } | null>(null);
  const timetableInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener?: (evt: string, fn: () => void) => void;
        removeEventListener?: (evt: string, fn: () => void) => void;
      }>;
    };
    if (!nav.getBattery) return;
    let active = true;
    let batteryObj: Awaited<ReturnType<NonNullable<typeof nav.getBattery>>> | null = null;

    const syncBattery = () => {
      if (!active || !batteryObj) return;
      setBatteryInfo({
        level: Math.round(batteryObj.level * 100),
        charging: batteryObj.charging,
      });
    };

    void nav
      .getBattery()
      .then((bat) => {
        if (!active) return;
        batteryObj = bat;
        syncBattery();
        bat.addEventListener?.('levelchange', syncBattery);
        bat.addEventListener?.('chargingchange', syncBattery);
      })
      .catch(() => {
        // Web Battery API restricted by browser privacy policy
      });

    return () => {
      active = false;
      batteryObj?.removeEventListener?.('levelchange', syncBattery);
      batteryObj?.removeEventListener?.('chargingchange', syncBattery);
    };
  }, []);

  // Compute next lesson + duration from planner
  const nextLesson = useMemo(() => {
    const jsDay = now.getDay(); // 0=Sun, 1=Mon..5=Fri, 6=Sat
    const currentDayIdx = jsDay >= 1 && jsDay <= 5 ? jsDay - 1 : 0;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const openEntries = planner.filter((p) => !p.completed);
    const pool = openEntries.length > 0 ? openEntries : planner;
    if (pool.length === 0) return null;

    const sorted = [...pool].sort((a, b) => {
      const aDay = WEEKDAY_ORDER.indexOf(a.day);
      const bDay = WEEKDAY_ORDER.indexOf(b.day);
      const aWrap = (aDay - currentDayIdx + 5) % 5;
      const bWrap = (bDay - currentDayIdx + 5) % 5;
      const aTime = getStartMinutes(a.timeRange);
      const bTime = getStartMinutes(b.timeRange);
      const aFinal = aWrap === 0 && aTime < nowMinutes ? aWrap + 5 : aWrap;
      const bFinal = bWrap === 0 && bTime < nowMinutes ? bWrap + 5 : bWrap;
      if (aFinal !== bFinal) return aFinal - bFinal;
      return aTime - bTime;
    });

    const chosen = sorted[0];
    const durationMin = parseDurationMinutes(chosen.timeRange);
    return {
      entry: chosen,
      durationMin,
    };
  }, [now, planner]);

  // Compute real learning progress
  const learningProgress = useMemo(() => {
    const total = tasks.length + flashcards.length + planner.length;
    if (total === 0) return { percent: 0, doneCount: 0, totalCount: 0 };
    const done =
      tasks.filter((t) => t.done).length +
      flashcards.filter((c) => c.mastered).length +
      planner.filter((p) => p.completed).length;
    return {
      percent: Math.round((done / total) * 100),
      doneCount: done,
      totalCount: total,
    };
  }, [tasks, flashcards, planner]);

  // Real notifications derived from exams, high-priority tasks, and device status
  const notificationsAllowed =
    !schoolModeActive || (functions.find((f) => f.id === 'notifications')?.allowedInSchoolMode ?? false);

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; kind: string }> = [];
    planner
      .filter((p) => p.kind === 'Klausur' && !p.completed)
      .forEach((exam) => {
        items.push({
          id: `exam-${exam.id}`,
          title: `Klausur: ${exam.subject}`,
          detail: `${exam.day}, ${exam.timeRange} · ${exam.room}`,
          kind: 'Termin',
        });
      });
    tasks
      .filter((t) => !t.done && t.priority === 'Hoch')
      .forEach((task) => {
        items.push({
          id: `task-${task.id}`,
          title: task.title,
          detail: `${task.subject} · Fällig: ${task.dueDate}`,
          kind: 'Priorität Hoch',
        });
      });
    if (!pinConfigured) {
      items.push({
        id: 'sys-pin',
        title: 'Administrator-PIN noch offen',
        detail: 'Wird beim ersten Aktivieren von „Schulbeginn“ automatisch eingerichtet.',
        kind: 'Sicherheit',
      });
    }
    return items.filter((n) => !dismissedNotifs.includes(n.id));
  }, [dismissedNotifs, pinConfigured, planner, tasks]);

  const visibleApps = apps.filter((app) => {
    if (schoolModeActive && !app.allowedInSchoolMode) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        app.name.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const hiddenAppsCount = apps.filter((a) => !a.allowedInSchoolMode).length;
  const approvedAppsCount = apps.filter((a) => a.allowedInSchoolMode).length;

  const formattedTime = now.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = now.toLocaleDateString('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const handleLaunch = (app: OsAppItem) => {
    if (app.mainTabTarget) {
      onOpenApp(app);
      return;
    }
    setActiveLeisurePreview(app);
  };

  const handleTimetableFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadTimetableImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const openTasks = tasks.filter((t) => !t.done);

  return (
    <div className="skoolz-boot-reveal mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* ROW 1: OS Command Hero + Next Class & Gerätestatus */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="liquid-glass flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {emblemError ? (
                <div className="skoolz-mark h-14 w-14 shrink-0" aria-hidden="true">
                  S<span>Z</span>
                </div>
              ) : (
                <img
                  src={BONE31_ICON_IMAGE}
                  alt="Skoolz OS Emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemError(true)}
                  className="h-14 w-14 rounded-2xl border border-slate-200/80 object-cover shadow-xs dark:border-slate-700"
                />
              )}
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Skoolz Tablet-System ·{' '}
                  {schoolModeActive ? 'Schulmodus aktiv (Flugmodus-Prinzip)' : 'Freizeit-Modus aktiv'}
                </p>
                <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#0F1E2E] sm:text-3xl dark:text-slate-100">
                  {schoolModeActive
                    ? 'Fokussierter Unterrichtsbetrieb'
                    : 'Dein Schulalltag an einem Ort'}
                </h1>
              </div>
            </div>

            <div className="text-right">
              <div className="text-3xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                {formattedTime}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{formattedDate}</div>
            </div>
          </div>

          {/* Direct Quick AI Bar on Start Screen */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickAiPrompt.trim()) return;
              onQuickAiAsk(quickAiPrompt.trim());
              setQuickAiPrompt('');
            }}
            className="mt-5 flex flex-wrap gap-2.5 sm:flex-nowrap"
          >
            <div className="relative flex-1 min-w-[220px]">
              <Sparkles
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#1565A0] dark:text-sky-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={quickAiPrompt}
                onChange={(e) => setQuickAiPrompt(e.target.value)}
                placeholder="KI-Assistent direkt fragen, z. B. Erkläre die 5 WHO-Momente…"
                aria-label="Schnellfrage an den KI-Assistenten"
                className="w-full rounded-xl border border-slate-200/90 bg-white/90 py-2.5 pr-3.5 pl-10 text-sm text-[#0F1E2E] placeholder:text-slate-400 focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={!quickAiPrompt.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1565A0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#115385] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>KI fragen</span>
            </button>
          </form>

          {/* Subject Quick Access (CE-System 2er–5er Reihe) */}
          <div className="mt-5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Schnellzugriff Fächer (CE-System 2er–5er Reihe)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {subjects.map((subj) => (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => onOpenSubject(subj.id)}
                  className="group flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white/80 p-2.5 text-left transition-colors hover:border-[#1565A0]/60 dark:border-slate-700/70 dark:bg-slate-900/65 dark:hover:border-sky-400/60"
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                    style={{ backgroundColor: subj.accentHex }}
                  >
                    {subj.shortCode}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#0F1E2E] group-hover:text-[#1565A0] dark:text-slate-100 dark:group-hover:text-sky-400">
                      {subj.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {subj.ceReihe} · {subj.room}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-200/70 pt-5 dark:border-slate-700/60">
            <button
              type="button"
              onClick={onToggleSchoolMode}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                schoolModeActive
                  ? 'bg-[#0F1E2E] text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600'
                  : 'bg-[#1565A0] text-white hover:bg-[#115385]'
              }`}
            >
              {schoolModeActive ? (
                <>
                  <Unlock className="h-4 w-4" aria-hidden="true" />
                  <span>Schulfrei (PIN)</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Schulbeginn</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenControlCenter}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/85 px-3.5 py-2 text-sm font-medium text-[#0F1E2E] transition-colors hover:bg-white whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
              <span>Kontrollzentrum</span>
            </button>

            <button
              type="button"
              onClick={onRestartTutorial}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/85 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Play className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
              <span>Team-Tutorial</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/85 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {darkMode ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>Hell</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#1565A0]" aria-hidden="true" />
                  <span>Dunkel</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Gerätestatus & Nächste Unterrichtsstunde */}
        <aside className="liquid-glass flex flex-col justify-between rounded-3xl p-6 lg:col-span-4">
          <div className="space-y-5">
            {/* Nächste Unterrichtsstunde & Dauer */}
            <div className="rounded-2xl border border-[#1565A0]/20 bg-[#1565A0]/8 p-4 dark:border-sky-500/25 dark:bg-sky-950/35">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1565A0] dark:text-sky-400">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Nächste Unterrichtsstunde</span>
                </span>
                {nextLesson?.durationMin && (
                  <span className="font-mono-tabular">{nextLesson.durationMin} Min</span>
                )}
              </div>
              {nextLesson ? (
                <div className="mt-2">
                  <p className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                    {nextLesson.entry.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 font-mono-tabular dark:text-slate-300">
                    {nextLesson.entry.day} · {nextLesson.entry.timeRange} · {nextLesson.entry.room}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  Keine offenen Einträge im Schulplaner.
                </p>
              )}
            </div>

            {/* Gerätestatus */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">
                  Gerätestatus & Regeln
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigateTab('permissions')}
                  className="text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
                >
                  Verwalten
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-slate-200/80 bg-white/75 p-2.5 dark:border-slate-700/70 dark:bg-slate-900/60">
                  <span className="text-slate-500 dark:text-slate-400">Netzwerk</span>
                  <p className="mt-0.5 font-semibold text-[#0F1E2E] dark:text-slate-100">
                    {isOnline ? 'Online' : 'Offline'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white/75 p-2.5 dark:border-slate-700/70 dark:bg-slate-900/60">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    {batteryInfo?.charging ? (
                      <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Battery className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Akku</span>
                  </span>
                  <p className="mt-0.5 font-semibold font-mono-tabular text-[#0F1E2E] dark:text-slate-100">
                    {batteryInfo
                      ? `${batteryInfo.level}%${batteryInfo.charging ? ' (Lädt)' : ''}`
                      : 'Web-Modus'}
                  </p>
                </div>
              </div>

              <ul className="mt-3 divide-y divide-slate-100/90 dark:divide-slate-800/80">
                {functions.slice(0, 4).map((fn) => {
                  const effectiveActive = schoolModeActive ? fn.allowedInSchoolMode : true;
                  return (
                    <li key={fn.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="text-[#1565A0] dark:text-sky-400">
                          {renderFunctionIcon(fn, effectiveActive)}
                        </span>
                        <span className="truncate text-xs font-medium text-[#0F1E2E] dark:text-slate-100">
                          {fn.label}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold font-mono-tabular ${
                          effectiveActive
                            ? 'text-[#1565A0] dark:text-sky-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {effectiveActive ? 'EIN' : 'AUS'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs text-slate-500 dark:border-slate-700/60 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
              <span>{pinConfigured ? '6-stelliger PIN aktiv' : 'PIN bei erstem Start'}</span>
            </span>
            <span className="font-mono-tabular">
              {approvedAppsCount}/{apps.length} Apps
            </span>
          </div>
        </aside>
      </section>

      {/* ROW 2: Stundenplan als festes Bild + Hausaufgaben/Termine + Lernfortschritt + Benachrichtigungen */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Stundenplan als festes Bild */}
        <div className="liquid-glass rounded-3xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                Stundenplan (festes Bild)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hinterlege deinen Schulstundenplan als Foto oder Screenshot
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                ref={timetableInputRef}
                type="file"
                accept="image/*"
                onChange={handleTimetableFile}
                className="hidden"
                aria-label="Stundenplan-Bild auswählen"
              />
              <button
                type="button"
                onClick={() => timetableInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-[#1565A0] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-sky-400"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{timetableImage ? 'Ersetzen' : 'Bild laden'}</span>
              </button>
              {timetableImage && (
                <button
                  type="button"
                  onClick={() => onUploadTimetableImage(null)}
                  aria-label="Stundenplan-Bild entfernen"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {timetableImage ? (
            <div className="mt-4 relative overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <img
                src={timetableImage}
                alt="Hinterlegter Stundenplan"
                className="max-h-60 w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setTimetableLightbox(true)}
                aria-label="Stundenplan vergrößern"
                className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-slate-900"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vergrößern</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white/50 p-4 dark:border-slate-700 dark:bg-slate-900/40">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <ImageIcon className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                  <span>Aktueller Wochenplan (aus Schulplaner)</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('workspace', 'planner')}
                  className="text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
                >
                  Bearbeiten →
                </button>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs">
                {planner.slice(0, 4).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/85 px-2.5 py-1.5 dark:bg-slate-800/80"
                  >
                    <span className="font-semibold text-[#0F1E2E] dark:text-slate-100">
                      {p.day.slice(0, 2)} · {p.subject}
                    </span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {p.timeRange}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Hausaufgaben & Lernfortschritt */}
        <div className="liquid-glass rounded-3xl p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
              Hausaufgaben & Lernfortschritt
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('workspace', 'learning')}
              className="text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
            >
              Lernzentrum →
            </button>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white/75 p-3.5 dark:border-slate-700/70 dark:bg-slate-900/60">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Gesamtfortschritt
              </span>
              <span className="font-bold font-mono-tabular text-[#1565A0] dark:text-sky-400">
                {learningProgress.percent}% ({learningProgress.doneCount}/{learningProgress.totalCount})
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1565A0] to-sky-400 transition-all duration-300"
                style={{ width: `${learningProgress.percent}%` }}
              />
            </div>
          </div>

          <ul className="mt-4 divide-y divide-slate-100/90 dark:divide-slate-800">
            {openTasks.length === 0 ? (
              <li className="py-4 text-xs text-slate-500 dark:text-slate-400">
                Alle Hausaufgaben erledigt.
              </li>
            ) : (
              openTasks.slice(0, 4).map((task) => (
                <li key={task.id} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="flex w-full items-start gap-2.5 text-left"
                  >
                    {task.done ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#1565A0]" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F1E2E] dark:text-slate-100">
                        {task.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {task.subject} · Fällig: {task.dueDate}
                      </p>
                    </div>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        {/* Benachrichtigungen */}
        <div className="liquid-glass rounded-3xl p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
              Benachrichtigungen
            </h2>
            {notificationsAllowed && notifications.length > 0 && (
              <button
                type="button"
                onClick={() => setDismissedNotifs(notifications.map((n) => n.id))}
                className="text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
              >
                Alle gelesen
              </button>
            )}
          </div>

          {!notificationsAllowed ? (
            <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white/60 p-5 text-center dark:border-slate-700/70 dark:bg-slate-900/50">
              <BellOff className="h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Stumm im Schulmodus
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Meldungen werden nach Unterrichtsschluss wieder angezeigt.
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
              Keine offenen Hinweise oder Klausurerinnerungen.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {notifications.slice(0, 4).map((n) => (
                <li
                  key={n.id}
                  className="rounded-xl border border-slate-200/80 bg-white/80 p-3 dark:border-slate-700/70 dark:bg-slate-900/65"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1565A0] dark:text-sky-400">
                      {n.kind}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDismissedNotifs((prev) => [...prev, n.id])}
                      aria-label="Benachrichtigung schließen"
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#0F1E2E] dark:text-slate-100">
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{n.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ROW 3: Installed OS Apps Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-[#0F1E2E] dark:text-slate-100">
              Installierte Apps & Werkzeuge
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {schoolModeActive
                ? `${visibleApps.length} freigegebene Apps sichtbar · ${hiddenAppsCount} Freizeit-Apps verborgen`
                : `${apps.length} Apps im System · Klicke zum Starten oder verwalte Regeln unter Freigaben`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="App suchen…"
              aria-label="Installierte Apps durchsuchen"
              className="w-56 rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2 text-sm text-[#0F1E2E] placeholder:text-slate-400 focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={() => onNavigateTab('permissions')}
              className="rounded-xl border border-slate-200 bg-white/85 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Apps verwalten
            </button>
          </div>
        </div>

        {visibleApps.length === 0 ? (
          <div className="liquid-glass rounded-2xl p-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Keine sichtbare App entspricht deiner Suche „{searchQuery}“
              {schoolModeActive ? ' (Freizeit-Apps sind im Schulmodus ausgeblendet).' : '.'}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-3 text-sm font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
            >
              Suche zurücksetzen
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => handleLaunch(app)}
                className="group liquid-glass flex flex-col justify-between rounded-2xl p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#1565A0]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565A0] dark:hover:border-sky-500/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: app.accentHex }}
                    >
                      {renderAppIcon(app.iconKey)}
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {app.allowedInSchoolMode ? 'Schul-Freigabe' : 'Freizeit'}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-[#0F1E2E] group-hover:text-[#1565A0] dark:text-slate-100 dark:group-hover:text-sky-400">
                    {app.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {app.category} · {app.developer}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 line-clamp-2 dark:text-slate-300">
                    {app.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-200/70 pt-3 text-xs font-semibold text-[#1565A0] dark:border-slate-700/60 dark:text-sky-400">
                  {app.mainTabTarget
                    ? 'Im Workspace öffnen →'
                    : app.externalUrl
                      ? 'Web-App öffnen →'
                      : 'App-Details & Freigabe →'}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Lightbox for full timetable image */}
      {timetableLightbox && timetableImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Stundenplan-Vollansicht"
          onClick={() => setTimetableLightbox(false)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-auto rounded-2xl bg-white p-3 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTimetableLightbox(false)}
              aria-label="Vollansicht schließen"
              className="absolute top-4 right-4 rounded-full bg-slate-900/75 p-2 text-white hover:bg-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={timetableImage}
              alt="Vollansicht Stundenplan"
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Modal for external Web-Apps or Android APK leisure apps */}
      {activeLeisurePreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leisure-preview-title"
        >
          <div className="liquid-glass w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: activeLeisurePreview.accentHex }}
              >
                {renderAppIcon(activeLeisurePreview.iconKey)}
              </div>
              <div>
                <h3 id="leisure-preview-title" className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                  {activeLeisurePreview.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeLeisurePreview.category} · {activeLeisurePreview.developer}
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeLeisurePreview.description}
            </p>
            <p className="mt-3 rounded-xl border border-slate-200 bg-[#F6F9FC] p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {activeLeisurePreview.externalUrl ? (
                <>
                  Hinterlegte Web-Adresse:{' '}
                  <span className="font-mono-tabular text-[#1565A0] dark:text-sky-400">
                    {activeLeisurePreview.externalUrl}
                  </span>
                </>
              ) : (
                <>
                  Hinweis: In dieser Web-Version können externe Android-APKs nicht direkt gestartet werden. Auf dem Tablet startet hier das verknüpfte Android-Paket ({activeLeisurePreview.allowedInSchoolMode ? 'im Schulmodus freigegeben' : 'im Schulmodus blockiert'}).
                </>
              )}
            </p>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveLeisurePreview(null);
                  onNavigateTab('permissions');
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Freigabe anpassen
              </button>
              {activeLeisurePreview.externalUrl ? (
                <a
                  href={activeLeisurePreview.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setActiveLeisurePreview(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115385]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>Web-App öffnen</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveLeisurePreview(null)}
                  className="rounded-xl bg-[#1565A0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115385]"
                >
                  Schließen
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
