import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  Film,
  FolderOpen,
  Globe,
  GraduationCap,
  ImagePlus,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Monitor,
  Music,
  Palette,
  PlaySquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { BONE31_ICON_IMAGE } from '../data/initialData';
import { fetchGmailMessageBody, type GmailMessageSummary } from '../utils/gmailAuth';
import type {
  FlashcardItem,
  MainTab,
  NotificationItem,
  OsAppItem,
  OsFunctionKey,
  PlannerEntry,
  StudyTask,
  SubjectFolder,
  UserProfile,
  WhatsAppChatItem,
  WorkspaceSection,
} from '../types/os';

interface LauncherViewProps {
  user: UserProfile;
  schoolModeActive: boolean;
  wifiAllowed: boolean;
  cameraAllowed?: boolean;
  bluetoothAllowed?: boolean;
  notificationsAllowed: boolean;
  volume?: number;
  documentsCount?: number;
  filesCount?: number;
  timetableImageUrl: string | null;
  onUploadTimetableImage: (dataUrl: string | null) => void;
  subjects: SubjectFolder[];
  planner: PlannerEntry[];
  flashcards: FlashcardItem[];
  tasks: StudyTask[];
  apps: OsAppItem[];
  notifications: NotificationItem[];
  phoneConnected?: boolean;
  watchConnected?: boolean;
  onDismissNotification: (id: string) => void;
  onClearNotifications?: () => void;
  onNavigate: (tab: MainTab, section?: WorkspaceSection, subjectId?: string) => void;
  onToggleTask: (id: string) => void;
  onChangeVolume?: (val: number) => void;
  onToggleSchoolMode?: () => void;
  onToggleFunction?: (key: OsFunctionKey) => void;
  onOpenControlCenter?: () => void;
  onOpenDesigns?: () => void;
  onBlockedAction: (reason: string) => void;
  onLogError?: (source: string, message: string) => void;
  whatsAppChats?: WhatsAppChatItem[];
  onToggleWhatsAppAllowed?: (chatId: string) => void;
  onSendWhatsAppReply?: (chatId: string, text: string) => void;
  onAddWhatsAppChat?: (contactName: string) => void;
  gmailConnected?: boolean;
  gmailAccessToken?: string | null;
  gmailEmail?: string | null;
  gmailMessages?: GmailMessageSummary[];
  gmailLoading?: boolean;
  gmailAllowedSenders?: Record<string, boolean>;
  onSignInGmail?: () => void;
  onRefreshGmail?: () => void;
  onToggleGmailSenderAllowed?: (senderKey: string) => void;
  onAddGmailSenderAllowed?: (sender: string) => void;
}

function getAppGlyph(app: OsAppItem) {
  switch (app.id) {
    case 'app-ordner':
      return FolderOpen;
    case 'app-dateien':
      return Monitor;
    case 'app-pflegias':
      return BookOpen;
    case 'app-ki':
      return Sparkles;
    case 'app-planer':
      return CalendarClock;
    case 'app-companion':
      return Smartphone;
    case 'app-rechner':
      return Calculator;
    case 'app-designs':
      return Palette;
    case 'app-freigaben':
      return ShieldCheck;
    case 'app-tutorial':
      return GraduationCap;
    case 'app-wikipedia':
      return Globe;
    case 'app-youtube':
      return PlaySquare;
    case 'app-tiktok':
      return Video;
    case 'app-spotify':
      return Music;
    case 'app-instagram':
      return Camera;
    case 'app-netflix':
      return Film;
    default:
      return Sparkles;
  }
}

const bentoContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const bentoCard = {
  hidden: { opacity: 0, y: 14, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 320, damping: 26 },
  },
};

export const LauncherView: React.FC<LauncherViewProps> = ({
  user,
  schoolModeActive,
  wifiAllowed,
  notificationsAllowed,
  documentsCount = 0,
  filesCount = 0,
  timetableImageUrl,
  onUploadTimetableImage,
  subjects,
  planner,
  flashcards,
  tasks,
  apps,
  notifications,
  onDismissNotification,
  onClearNotifications,
  onNavigate,
  onToggleTask,
  onBlockedAction,
  onLogError,
  whatsAppChats = [],
  onToggleWhatsAppAllowed,
  onSendWhatsAppReply,
  onAddWhatsAppChat,
  gmailConnected = false,
  gmailAccessToken = null,
  gmailEmail = null,
  gmailMessages = [],
  gmailLoading = false,
  gmailAllowedSenders = {},
  onSignInGmail,
  onRefreshGmail,
  onToggleGmailSenderAllowed,
  onAddGmailSenderAllowed,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [appQuery, setAppQuery] = useState('');
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickReply, setQuickReply] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [timetableLightbox, setTimetableLightbox] = useState(false);
  const [externalNotice, setExternalNotice] = useState<{ name: string; url: string } | null>(
    null
  );
  const [openChatId, setOpenChatId] = useState<string | null>(null);
  const [waReplyDraft, setWaReplyDraft] = useState('');
  const [addingWaContact, setAddingWaContact] = useState(false);
  const [newWaContactName, setNewWaContactName] = useState('');
  const [openGmailId, setOpenGmailId] = useState<string | null>(null);
  const [gmailBodyMap, setGmailBodyMap] = useState<Record<string, string>>({});
  const [gmailBodyLoadingId, setGmailBodyLoadingId] = useState<string | null>(null);
  const [addingGmailSender, setAddingGmailSender] = useState(false);
  const [newGmailSender, setNewGmailSender] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextLesson = useMemo(() => planner.find((p) => !p.completed) ?? planner[0], [planner]);
  const openTasks = useMemo(() => tasks.filter((t) => !t.done), [tasks]);
  const masteredCount = useMemo(() => flashcards.filter((c) => c.mastered).length, [flashcards]);
  const progressPct = useMemo(
    () => (flashcards.length ? Math.round((masteredCount / flashcards.length) * 100) : 0),
    [flashcards.length, masteredCount]
  );

  const folderFillPct = useMemo(() => {
    const total = Math.max(subjects.length * 4, documentsCount + filesCount);
    if (total === 0) return 24;
    return Math.min(96, Math.max(20, Math.round(((documentsCount + filesCount) / total) * 100)));
  }, [documentsCount, filesCount, subjects.length]);

  const filteredApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)
    );
  }, [apps, appQuery]);

  const notificationsMuted = schoolModeActive && !notificationsAllowed;
  const onlineBlocked = schoolModeActive && !wifiAllowed;

  const handleTimetablePick = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleQuickAiAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = quickPrompt.trim();
    if (!prompt || quickLoading) return;
    if (onlineBlocked) {
      onBlockedAction('WLAN & KI-Suche sind im Schulmodus unter Freigaben gesperrt.');
      return;
    }

    setQuickLoading(true);
    setQuickReply(null);
    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: nextLesson?.subject ?? 'Unterricht',
          message: prompt,
          contextDocs: `Klasse: ${user.className}`,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        const msg = data.error ?? 'KI-Antwort konnte nicht geladen werden.';
        setQuickReply(msg);
        onLogError?.('Start-KI', msg);
        return;
      }
      setQuickReply(data.reply);
      setQuickPrompt('');
    } catch {
      const msg = 'Verbindung zum Gemini-Server fehlgeschlagen.';
      setQuickReply(msg);
      onLogError?.('Start-KI', msg);
    } finally {
      setQuickLoading(false);
    }
  };

  const handleAppLaunch = (app: OsAppItem) => {
    const blocked = schoolModeActive && !app.allowedInSchoolMode;
    if (blocked) {
      onBlockedAction(`„${app.name}“ ist im Schulmodus gesperrt (unter Freigaben anpassbar).`);
      return;
    }
    if (app.actionTarget) {
      onNavigate(app.actionTarget.tab, app.actionTarget.section);
      return;
    }
    if (app.url) {
      try {
        const parsed = new URL(app.url);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          setExternalNotice({ name: app.name, url: parsed.href });
        }
      } catch {
        onBlockedAction(`Ungültige URL für „${app.name}“.`);
      }
    }
  };

  return (
    <motion.div
      variants={bentoContainer}
      initial="hidden"
      animate="show"
      className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6"
    >
      {/* Top Greeting Header & Clean Time Pill */}
      <motion.section
        variants={bentoCard}
        className="flex flex-wrap items-center justify-between gap-4 px-1"
      >
        <div className="flex items-center gap-3.5">
          <img
            src={BONE31_ICON_IMAGE}
            alt={user.name}
            className="h-11 w-11 rounded-2xl border border-zinc-200/80 object-cover shadow-md dark:border-white/15"
          />
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Willkommen zurück · {user.className}
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
              {user.name}
            </h1>
          </div>
        </div>

        <div className="smoked-subcard flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200">
          <CalendarClock className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
          <span className="font-mono-tabular font-semibold">
            {now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="text-zinc-400">·</span>
          <span>
            {now.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'short' })}
          </span>
        </div>
      </motion.section>

      {/* Main Rearranged Smoked-Glass Bento Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (6 cols): Tick-Ruler Metric Cards, Schnelle KI-Lernfrage & Aufgaben-Schnellcheck */}
        <div className="space-y-5 lg:col-span-6">
          {/* Row 1: Two Signature Tick-Ruler Cards (Lernfortschritt + CE-Ordner & Material) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Metric Card 1: Lernfortschritt */}
            <motion.section
              variants={bentoCard}
              whileHover={{ y: -2 }}
              className="liquid-glass relative flex flex-col justify-between rounded-[26px] p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="smoked-subcard flex h-10 w-10 items-center justify-center rounded-2xl text-zinc-800 dark:text-zinc-100">
                  <Sparkles className="h-4 w-4 text-[var(--sk-accent)]" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('workspace', 'learning')}
                  aria-label="Lernworkspace öffnen"
                  className="smoked-subcard flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 transition hover:scale-105 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
                >
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5">
                <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                  Lernfortschritt
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {masteredCount} von {flashcards.length} Lernkarten sicher
                </p>
              </div>

              <div className="mt-5">
                <div className="relative h-6 overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-100/80 dark:border-white/10 dark:bg-white/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(progressPct, 6)}%` }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full rounded-md bg-gradient-to-r from-zinc-300 via-zinc-400 to-zinc-600 dark:from-white/12 dark:via-white/28 dark:to-white/50"
                  >
                    <span className="absolute right-0 top-0 bottom-0 w-[2px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
                  </motion.div>
                </div>
                <div className="ruler-ticks mt-2 h-2 w-full opacity-75" aria-hidden="true" />
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-zinc-500 font-mono-tabular dark:text-zinc-400">
                  <span>0%</span>
                  <span className="font-bold text-zinc-800 dark:text-zinc-100">{progressPct}%</span>
                </div>
              </div>
            </motion.section>

            {/* Metric Card 2: Floating Elevated CE-Schulordner Card */}
            <motion.section
              variants={bentoCard}
              whileHover={{ y: -4, scale: 1.01 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className="liquid-glass relative flex flex-col justify-between rounded-[26px] p-5 shadow-[0_28px_56px_-18px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="smoked-subcard flex h-10 w-10 items-center justify-center rounded-2xl text-zinc-800 dark:text-zinc-100">
                  <FolderOpen className="h-4 w-4" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('workspace', 'folders')}
                  aria-label="CE-Schulordner öffnen"
                  className="smoked-subcard flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 transition hover:scale-105 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
                >
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5">
                <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                  CE-Ordner &amp; Material
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {documentsCount} Notizen · {filesCount} Dateien · {openTasks.length} Aufgaben offen
                </p>
              </div>

              <div className="mt-5">
                <div className="relative h-6 overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-100/80 dark:border-white/10 dark:bg-white/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${folderFillPct}%` }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full rounded-md bg-gradient-to-r from-zinc-300 via-zinc-400 to-zinc-600 dark:from-white/12 dark:via-white/28 dark:to-white/50"
                  >
                    <span className="absolute right-0 top-0 bottom-0 w-[2px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
                  </motion.div>
                </div>
                <div className="ruler-ticks mt-2 h-2 w-full opacity-75" aria-hidden="true" />
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-zinc-500 font-mono-tabular dark:text-zinc-400">
                  <span>0</span>
                  <span className="font-bold text-zinc-800 dark:text-zinc-100">
                    {subjects.length} Fächer
                  </span>
                </div>
              </div>
            </motion.section>
          </div>

          {/* Row 2: Quick Gemini KI Prompt Card */}
          <motion.section variants={bentoCard} className="liquid-glass rounded-[26px] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="smoked-subcard flex h-9 w-9 items-center justify-center rounded-xl text-[var(--sk-accent)]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Schnelle KI-Lernfrage
                  </h2>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Fachbezug: {nextLesson?.subject ?? 'Unterricht'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('workspace', 'learning')}
                aria-label="Zum KI-Lernstudio"
                className="smoked-subcard flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 transition hover:scale-105 dark:text-zinc-200"
              >
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleQuickAiAsk} className="mt-3.5 flex gap-2">
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Begriff oder Lernfrage eingeben …"
                className="smoked-subcard flex-1 rounded-xl px-3.5 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.96 }}
                disabled={quickLoading || !quickPrompt.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--sk-accent)] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[var(--sk-accent-hover)] disabled:opacity-45"
              >
                {quickLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Fragen</span>
              </motion.button>
            </form>

            <AnimatePresence>
              {quickReply && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="smoked-subcard mt-3 rounded-2xl p-3 text-xs leading-relaxed text-zinc-800 dark:text-zinc-100"
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--sk-accent)]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>KI-Kurzantwort</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickReply(null)}
                      aria-label="Antwort schließen"
                      className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap">{quickReply}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>

          {/* Row 3: Aufgaben-Schnellcheck */}
          <motion.section variants={bentoCard} className="liquid-glass rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Aufgaben-Schnellcheck
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('workspace', 'learning')}
                aria-label="Alle Aufgaben öffnen"
                className="smoked-subcard flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 transition hover:scale-105 dark:text-zinc-200"
              >
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {tasks.slice(0, 4).map((task) => (
                <motion.button
                  key={task.id}
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onToggleTask(task.id)}
                  className="smoked-subcard flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition hover:brightness-105"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        task.done
                          ? 'text-[var(--sk-accent)]'
                          : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p
                        className={`truncate font-semibold ${
                          task.done
                            ? 'text-zinc-400 line-through dark:text-zinc-500'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {task.subject}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-zinc-500 font-mono-tabular dark:text-zinc-400">
                    {task.dueDate}
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.section>
        </div>

        {/* RIGHT COLUMN (6 cols): Stundenplan + Mitteilungs-Center & einzelne WhatsApp-Chats */}
        <div className="space-y-5 lg:col-span-6">
          {/* Stundenplan */}
          <motion.section variants={bentoCard} className="liquid-glass rounded-[26px] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Stundenplan
              </h2>
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleTimetablePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="smoked-subcard inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-zinc-700 transition hover:brightness-110 dark:text-zinc-200"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                  <span>{timetableImageUrl ? 'Ändern' : 'Foto'}</span>
                </button>
                {timetableImageUrl && (
                  <button
                    type="button"
                    onClick={() => onUploadTimetableImage(null)}
                    aria-label="Stundenplanbild entfernen"
                    className="smoked-subcard rounded-full p-1.5 text-zinc-500 hover:text-red-500 dark:text-zinc-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {timetableImageUrl ? (
              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                onClick={() => setTimetableLightbox(true)}
                className="smoked-subcard mt-3 block w-full overflow-hidden rounded-2xl"
              >
                <img
                  src={timetableImageUrl}
                  alt="Eigener Stundenplan"
                  className="h-28 w-full object-cover"
                />
              </motion.button>
            ) : (
              <div className="smoked-subcard mt-3 space-y-1.5 rounded-2xl p-3">
                {planner.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="truncate pr-2 font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.day.slice(0, 2)} · {item.subject}
                    </span>
                    <span className="shrink-0 text-zinc-500 font-mono-tabular dark:text-zinc-400">
                      {item.timeRange}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </motion.section>

          {/* Mitteilungs-Center: Kurs E-Mail & Gmail einzeln zulassen */}
          <motion.section variants={bentoCard} className="liquid-glass rounded-[26px] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[var(--sk-accent)]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Mitteilungs-Center · Kurs E-Mail &amp; Gmail
                </h2>
              </div>
              {!notificationsMuted && notifications.length > 0 && onClearNotifications && (
                <button
                  type="button"
                  onClick={onClearNotifications}
                  className="text-xs font-semibold text-[var(--sk-accent)] hover:underline"
                >
                  Hinweise leeren
                </button>
              )}
            </div>

            {/* 1. Kurs E-Mail einzeln zulassen & anzeigen */}
            <div className="mt-3.5 border-b border-zinc-200/80 pb-3.5 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                  Kurs E-Mail einzeln zulassen (
                  {whatsAppChats.filter((c) => c.allowedInSchoolMode).length}/{whatsAppChats.length})
                </span>
                {onAddWhatsAppChat && (
                  <button
                    type="button"
                    onClick={() => setAddingWaContact((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sk-accent)] hover:underline"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    <span>Kurs E-Mail</span>
                  </button>
                )}
              </div>

              {addingWaContact && onAddWhatsAppChat && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newWaContactName.trim();
                    if (!trimmed) return;
                    onAddWhatsAppChat(trimmed);
                    setNewWaContactName('');
                    setAddingWaContact(false);
                  }}
                  className="mt-2 flex gap-2"
                >
                  <input
                    type="text"
                    value={newWaContactName}
                    onChange={(e) => setNewWaContactName(e.target.value)}
                    placeholder="Kurs-E-Mail-Absender oder Gruppe …"
                    className="smoked-subcard flex-1 rounded-xl px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[var(--sk-accent)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--sk-accent-hover)]"
                  >
                    Zulassen
                  </button>
                </form>
              )}

              <div className="mt-2 flex flex-wrap gap-1.5">
                {whatsAppChats.map((chat) => (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => onToggleWhatsAppAllowed?.(chat.id)}
                    title={
                      chat.allowedInSchoolMode
                        ? `${chat.contactName} sperren`
                        : `${chat.contactName} zulassen`
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      chat.allowedInSchoolMode
                        ? 'border-[var(--sk-accent)]/45 bg-[var(--sk-accent)]/15 text-zinc-900 dark:text-white'
                        : 'border-zinc-200/80 bg-white/40 text-zinc-500 hover:text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span
                      className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                        chat.allowedInSchoolMode
                          ? 'bg-[var(--sk-accent)] text-white'
                          : 'bg-zinc-300 dark:bg-white/15'
                      }`}
                    >
                      {chat.allowedInSchoolMode && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <span>{chat.contactName}</span>
                  </button>
                ))}
              </div>

              <div className="mt-3 space-y-2">
                {whatsAppChats.filter((c) => c.allowedInSchoolMode).length === 0 ? (
                  <p className="smoked-subcard rounded-xl px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                    Keine Kurs E-Mails zugelassen. Oben einzelne Absender zum Anzeigen antippen.
                  </p>
                ) : (
                  whatsAppChats
                    .filter((c) => c.allowedInSchoolMode)
                    .map((chat) => {
                      const isOpen = openChatId === chat.id;
                      return (
                        <div key={chat.id} className="smoked-subcard rounded-2xl p-3">
                          <button
                            type="button"
                            onClick={() => setOpenChatId(isOpen ? null : chat.id)}
                            className="flex w-full items-start justify-between gap-2 text-left"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                                <span className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                  {chat.contactName}
                                </span>
                                {chat.groupLabel && (
                                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                    · {chat.groupLabel}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-xs text-zinc-600 dark:text-zinc-300">
                                {chat.lastMessage}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span className="text-[10px] text-zinc-500 font-mono-tabular dark:text-zinc-400">
                                {chat.timeLabel}
                              </span>
                              {chat.unreadCount > 0 && (
                                <span className="rounded-full bg-[var(--sk-accent)] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white font-mono-tabular">
                                  {chat.unreadCount}
                                </span>
                              )}
                            </div>
                          </button>

                          {isOpen && (
                            <div className="mt-2.5 space-y-2 border-t border-zinc-200/80 pt-2.5 dark:border-white/10">
                              <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                                {chat.messages.map((m) => (
                                  <div
                                    key={m.id}
                                    className={`flex ${
                                      m.sender === 'me' ? 'justify-end' : 'justify-start'
                                    }`}
                                  >
                                    <div
                                      className={`max-w-[85%] rounded-xl px-2.5 py-1.5 text-[11px] ${
                                        m.sender === 'me'
                                          ? 'bg-[var(--sk-accent)] text-white'
                                          : 'bg-zinc-200/80 text-zinc-900 dark:bg-white/10 dark:text-zinc-100'
                                      }`}
                                    >
                                      <p>{m.text}</p>
                                      <span className="mt-0.5 block text-right text-[9px] opacity-75 font-mono-tabular">
                                        {m.timeLabel}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {onSendWhatsAppReply && (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const txt = waReplyDraft.trim();
                                    if (!txt) return;
                                    onSendWhatsAppReply(chat.id, txt);
                                    setWaReplyDraft('');
                                  }}
                                  className="flex gap-1.5"
                                >
                                  <input
                                    type="text"
                                    value={waReplyDraft}
                                    onChange={(e) => setWaReplyDraft(e.target.value)}
                                    placeholder={`Antwort an ${chat.contactName} …`}
                                    className="smoked-subcard flex-1 rounded-xl px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                                  />
                                  <button
                                    type="submit"
                                    aria-label="Kurs E-Mail-Antwort senden"
                                    className="inline-flex items-center justify-center rounded-xl bg-[var(--sk-accent)] px-2.5 py-1.5 text-white hover:bg-[var(--sk-accent-hover)]"
                                  >
                                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </form>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                )}
              </div>
            </div>

            {/* 2. Gmail einzeln zulassen & anzeigen */}
            {(() => {
              const senderEntries = new Map<string, string>();
              for (const msg of gmailMessages) {
                const match = msg.from.match(/<([^>]+)>/);
                const key = (match ? match[1] : msg.from).trim().toLowerCase();
                const label = msg.from.replace(/<[^>]+>/g, '').trim() || msg.from;
                if (key && !senderEntries.has(key)) senderEntries.set(key, label);
              }
              for (const key of Object.keys(gmailAllowedSenders)) {
                if (key && !senderEntries.has(key)) senderEntries.set(key, key);
              }
              const senderList = Array.from(senderEntries.entries());
              const allowedCount = senderList.filter(([k]) => Boolean(gmailAllowedSenders[k])).length;
              const allowedManualKeys = Object.entries(gmailAllowedSenders)
                .filter(([, v]) => Boolean(v))
                .map(([k]) => k);
              const visibleGmailMessages = gmailMessages.filter((msg) => {
                const match = msg.from.match(/<([^>]+)>/);
                const key = (match ? match[1] : msg.from).trim().toLowerCase();
                if (key in gmailAllowedSenders) return Boolean(gmailAllowedSenders[key]);
                const fromLower = msg.from.toLowerCase();
                return allowedManualKeys.some((allowedKey) => fromLower.includes(allowedKey));
              });

              return (
                <div className="mt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                      <Mail className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                      <span>
                        Gmail einzeln zulassen{' '}
                        {gmailConnected ? `(${allowedCount}/${senderList.length})` : ''}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      {gmailConnected && onRefreshGmail && (
                        <button
                          type="button"
                          onClick={onRefreshGmail}
                          disabled={gmailLoading}
                          title="Gmail aktualisieren"
                          aria-label="Gmail aktualisieren"
                          className="text-zinc-500 hover:text-[var(--sk-accent)] disabled:opacity-45 dark:text-zinc-300"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${gmailLoading ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                      {gmailConnected && onAddGmailSenderAllowed && (
                        <button
                          type="button"
                          onClick={() => setAddingGmailSender((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sk-accent)] hover:underline"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>Absender</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {!gmailConnected ? (
                    <div className="smoked-subcard mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
                      <span className="text-xs text-zinc-600 dark:text-zinc-300">
                        Gmail verbinden, um Absender einzeln zuzulassen und hier anzuzeigen.
                      </span>
                      {onSignInGmail && (
                        <button
                          type="button"
                          onClick={onSignInGmail}
                          disabled={gmailLoading}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sk-accent)] px-3 py-1 text-[11px] font-bold text-white hover:bg-[var(--sk-accent-hover)] disabled:opacity-50"
                        >
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          <span>{gmailLoading ? 'Verbindet …' : 'Gmail anmelden'}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {addingGmailSender && onAddGmailSenderAllowed && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const trimmed = newGmailSender.trim();
                            if (!trimmed) return;
                            onAddGmailSenderAllowed(trimmed);
                            setNewGmailSender('');
                            setAddingGmailSender(false);
                          }}
                          className="mt-2 flex gap-2"
                        >
                          <input
                            type="text"
                            value={newGmailSender}
                            onChange={(e) => setNewGmailSender(e.target.value)}
                            placeholder="Gmail-Absender oder Adresse …"
                            className="smoked-subcard flex-1 rounded-xl px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-[var(--sk-accent)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--sk-accent-hover)]"
                          >
                            Zulassen
                          </button>
                        </form>
                      )}

                      {senderList.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {senderList.map(([key, label]) => {
                            const allowed = Boolean(gmailAllowedSenders[key]);
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => onToggleGmailSenderAllowed?.(key)}
                                title={allowed ? `${label} sperren` : `${label} zulassen`}
                                className={`inline-flex max-w-[180px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                                  allowed
                                    ? 'border-[var(--sk-accent)]/45 bg-[var(--sk-accent)]/15 text-zinc-900 dark:text-white'
                                    : 'border-zinc-200/80 bg-white/40 text-zinc-500 hover:text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-zinc-200'
                                }`}
                              >
                                <span
                                  className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${
                                    allowed
                                      ? 'bg-[var(--sk-accent)] text-white'
                                      : 'bg-zinc-300 dark:bg-white/15'
                                  }`}
                                >
                                  {allowed && <Check className="h-2.5 w-2.5" />}
                                </span>
                                <span className="truncate">{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="mt-3 space-y-2">
                        {gmailLoading && gmailMessages.length === 0 ? (
                          <div className="smoked-subcard flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs text-zinc-500">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--sk-accent)]" />
                            <span>Gmail wird geladen ({gmailEmail ?? ''}) …</span>
                          </div>
                        ) : visibleGmailMessages.length === 0 ? (
                          <p className="smoked-subcard rounded-xl px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                            Keine Gmail-Absender zugelassen oder keine passenden E-Mails vorhanden.
                          </p>
                        ) : (
                          visibleGmailMessages.slice(0, 4).map((msg) => {
                            const isOpen = openGmailId === msg.id;
                            const bodyText = gmailBodyMap[msg.id];
                            return (
                              <div key={msg.id} className="smoked-subcard rounded-2xl p-3">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (isOpen) {
                                      setOpenGmailId(null);
                                      return;
                                    }
                                    setOpenGmailId(msg.id);
                                    if (!bodyText && gmailAccessToken) {
                                      setGmailBodyLoadingId(msg.id);
                                      try {
                                        const txt = await fetchGmailMessageBody(
                                          gmailAccessToken,
                                          msg.id
                                        );
                                        setGmailBodyMap((prev) => ({ ...prev, [msg.id]: txt }));
                                      } catch {
                                        setGmailBodyMap((prev) => ({
                                          ...prev,
                                          [msg.id]: msg.snippet || '(Kein Inhalt)',
                                        }));
                                      } finally {
                                        setGmailBodyLoadingId(null);
                                      }
                                    }
                                  }}
                                  className="flex w-full items-start justify-between gap-2 text-left"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      {msg.unread && (
                                        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--sk-accent)]" />
                                      )}
                                      <span className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                        {msg.from.replace(/<[^>]+>/g, '').trim()}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 truncate text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                                      {msg.subject}
                                    </p>
                                    <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                                      {msg.snippet}
                                    </p>
                                  </div>
                                </button>

                                {isOpen && (
                                  <div className="mt-2.5 border-t border-zinc-200/80 pt-2.5 dark:border-white/10">
                                    {gmailBodyLoadingId === msg.id ? (
                                      <div className="flex items-center gap-2 py-2 text-[11px] text-zinc-500">
                                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--sk-accent)]" />
                                        <span>E-Mail wird geladen …</span>
                                      </div>
                                    ) : (
                                      <div className="max-h-36 overflow-y-auto whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-200">
                                        {bodyText || msg.snippet}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {/* System-Hinweise */}
            <div className="mt-3.5 border-t border-zinc-200/80 pt-3 dark:border-white/10">
              {notificationsMuted ? (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  System-Hinweise pausiert (zugelassene Kurs E-Mails &amp; Gmail aktiv).
                </p>
              ) : notifications.length === 0 ? (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Keine ungelesenen System-Hinweise.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <AnimatePresence>
                    {notifications.slice(0, 2).map((n) => (
                      <motion.div
                        key={n.id}
                        layout
                        initial={{ opacity: 0, x: 6 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="smoked-subcard flex items-start justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                            {n.title}
                          </p>
                          <p className="truncate text-zinc-500 dark:text-zinc-400">{n.body}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDismissNotification(n.id)}
                          aria-label="Mitteilung ausblenden"
                          className="shrink-0 text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </motion.section>
        </div>
      </div>

      {/* Alle Tablet-Apps – nur im Schulfrei-Modus sichtbar */}
      <AnimatePresence>
        {!schoolModeActive && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="liquid-glass rounded-[28px] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="smoked-subcard flex h-10 w-10 items-center justify-center rounded-2xl text-[var(--sk-accent)]">
                  <Monitor className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    Alle Tablet-Apps · Schulfrei-Modus
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {filteredApps.length} Apps direkt im Smoked-Glass-Launcher verfügbar
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={appQuery}
                  onChange={(e) => setAppQuery(e.target.value)}
                  placeholder="Tablet-App suchen …"
                  className="smoked-subcard w-full rounded-full py-2 pl-8 pr-4 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                />
              </div>
            </div>

            <AnimatePresence>
              {externalNotice && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="smoked-subcard mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                >
                  <span>
                    Tablet-App <strong>{externalNotice.name}</strong> ist bereit:
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={externalNotice.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--sk-accent)] px-3 py-1 font-bold text-white hover:bg-[var(--sk-accent-hover)]"
                    >
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      <span>Öffnen</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setExternalNotice(null)}
                      aria-label="Hinweis schließen"
                      className="p-1 text-zinc-500 hover:text-zinc-900 dark:text-zinc-300"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              {filteredApps.map((app) => {
                const blocked = schoolModeActive && !app.allowedInSchoolMode;
                const AppIcon = getAppGlyph(app);
                return (
                  <motion.button
                    key={app.id}
                    type="button"
                    whileHover={blocked ? { scale: 1 } : { y: -3, scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                    onClick={() => handleAppLaunch(app)}
                    className={`glass-app-tile group flex items-center gap-3.5 rounded-2xl p-3.5 text-left transition ${
                      blocked ? 'opacity-55' : 'hover:border-white/25'
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${
                        blocked
                          ? 'border-zinc-200 bg-zinc-200/70 text-zinc-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400'
                          : 'border-[var(--sk-accent)]/30 bg-[var(--sk-accent)]/15 text-[var(--sk-accent)]'
                      }`}
                    >
                      {blocked ? (
                        <Lock className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <AppIcon className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {app.name}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {app.category}
                      </p>
                    </div>

                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-zinc-400 opacity-0 transition group-hover:opacity-100 group-hover:text-[var(--sk-accent)]"
                      aria-hidden="true"
                    />
                  </motion.button>
                );
              })}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Timetable Lightbox */}
      <AnimatePresence>
        {timetableLightbox && timetableImageUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            onClick={() => setTimetableLightbox(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass relative max-w-4xl overflow-hidden rounded-3xl p-3"
            >
              <button
                type="button"
                onClick={() => setTimetableLightbox(false)}
                aria-label="Vorschau schließen"
                className="absolute right-4 top-4 rounded-full bg-black/70 p-2 text-white hover:bg-black"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <img
                src={timetableImageUrl}
                alt="Vergrößerter Stundenplan"
                className="max-h-[82vh] w-auto rounded-2xl object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
