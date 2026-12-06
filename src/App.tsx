/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, X } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { CompanionDevicesView } from './components/CompanionDevicesView';
import { ControlCenterModal } from './components/ControlCenterModal';
import { DesignShowcaseView } from './components/DesignShowcaseView';
import { DevicePairingModal } from './components/DevicePairingModal';
import { DirectAccessDrawer } from './components/DirectAccessDrawer';
import { GmailInboxModal } from './components/GmailInboxModal';
import { LauncherView } from './components/LauncherView';
import { PermissionsView } from './components/PermissionsView';
import { PinModal } from './components/PinModal';
import { SkoolzLifecycleOverlay } from './components/SkoolzLifecycleOverlay';
import { SkoolzTutorialView } from './components/SkoolzTutorialView';
import { TabletDock } from './components/TabletDock';
import { TopBar } from './components/TopBar';
import { WorkspaceView } from './components/WorkspaceView';
import {
  INITIAL_APPS,
  INITIAL_DOCUMENTS,
  INITIAL_FILES,
  INITIAL_FLASHCARDS,
  INITIAL_FUNCTIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PFLEGIAS_BOOKS,
  INITIAL_PLANNER,
  INITIAL_SUBJECTS,
  INITIAL_TASKS,
  INITIAL_USER,
  INITIAL_WHATSAPP_CHATS,
} from './data/initialData';
import { getCrossDeviceTheme } from './data/themes';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  CrossDeviceThemeId,
  FlashcardItem,
  IntroStyle,
  LifecycleStage,
  MainTab,
  NotificationItem,
  OsAppItem,
  OsFileItem,
  OsFunctionKey,
  OsFunctionToggle,
  PairedDeviceInfo,
  PflegiasBook,
  PflegiasChapter,
  PinCredential,
  PlannerEntry,
  StudyDocument,
  StudyTask,
  SubjectFolder,
  SystemErrorLog,
  TabletBootSetupState,
  TutorialAudioMode,
  UserProfile,
  WatchStickerId,
  WhatsAppChatItem,
  WorkspaceSection,
} from './types/os';
import { createPinHash } from './utils/crypto';
import {
  fetchGmailInbox,
  initGmailAuth,
  logoutGmail,
  signInWithGmail,
  type GmailMessageSummary,
} from './utils/gmailAuth';
import { clearIntroVideoFile, saveIntroVideoFile } from './utils/videoStore';

const STORAGE_KEY = 'skoolz_os_v2_state';

const DEFAULT_BOOT_SETUP: TabletBootSetupState = {
  setupCompleted: false,
  tabletStartEnabled: false,
  taskTakeoverEnabled: false,
  cameraGranted: 'pending',
  micGranted: 'pending',
  notificationsGranted: 'pending',
  storagePersisted: false,
  lastCheckedAt: null,
};

interface PersistedState {
  user: UserProfile;
  pinCredential: PinCredential | null;
  introStyle: IntroStyle;
  bootModeEnabled?: boolean;
  tabletBootSetup?: TabletBootSetupState;
  tutorialCompleted: boolean;
  tutorialAudioMode: TutorialAudioMode;
  schoolModeActive: boolean;
  darkMode: boolean;
  themeId?: CrossDeviceThemeId;
  smokedGlassV2?: boolean;
  brightness: number;
  volume: number;
  timetableImageUrl: string | null;
  watchStickerId: WatchStickerId;
  watchStickerNote: string;
  phoneDevice: PairedDeviceInfo;
  watchDevice?: PairedDeviceInfo;
  subjects: SubjectFolder[];
  documents: StudyDocument[];
  books?: PflegiasBook[];
  files: OsFileItem[];
  planner: PlannerEntry[];
  flashcards: FlashcardItem[];
  tasks: StudyTask[];
  apps: OsAppItem[];
  functions: OsFunctionToggle[];
  notifications: NotificationItem[];
  whatsAppChats?: WhatsAppChatItem[];
  gmailAllowedSenders?: Record<string, boolean>;
}

const LEGACY_SUBJECT_UPGRADE: Record<string, string> = {
  'Anatomie & Physiologie': 'CE 02 · Anatomie & Physiologie',
  'Pharmakologie & Arznei': 'CE 04 · Pharmakologie & Arznei',
  'Hygiene & Krankenpflege': 'CE 03 · Hygiene & Krankenpflege',
  'Deutsch & Fachenglisch': 'CE 01 · Ausbildungsstart & ISBAR',
};

function upgradeCeLabel(label: string): string {
  return LEGACY_SUBJECT_UPGRADE[label] ?? label;
}

function loadSavedState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (Array.isArray(parsed.subjects)) {
      parsed.subjects = parsed.subjects.map((s) => ({ ...s, name: upgradeCeLabel(s.name) }));
    }
    if (Array.isArray(parsed.planner)) {
      parsed.planner = parsed.planner.map((p) => ({ ...p, subject: upgradeCeLabel(p.subject) }));
    }
    if (Array.isArray(parsed.flashcards)) {
      parsed.flashcards = parsed.flashcards.map((c) => ({ ...c, subject: upgradeCeLabel(c.subject) }));
    }
    if (Array.isArray(parsed.tasks)) {
      parsed.tasks = parsed.tasks.map((t) => ({ ...t, subject: upgradeCeLabel(t.subject) }));
    }
    return parsed;
  } catch {
    return {};
  }
}

export default function App() {
  const [saved] = useState<Partial<PersistedState>>(() => loadSavedState());

  const [bootModeEnabled, setBootModeEnabled] = useState<boolean>(
    saved.bootModeEnabled ?? true
  );
  const [tabletBootSetup, setTabletBootSetup] = useState<TabletBootSetupState>(
    saved.tabletBootSetup ?? DEFAULT_BOOT_SETUP
  );
  const pwaInstall = usePWAInstall();

  // Lifecycle & Navigation (Anmeldung zuerst, danach erst Booten)
  const [lifecycleStage, setLifecycleStage] = useState<LifecycleStage>('auth');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<MainTab>('launcher');
  const [previousTab, setPreviousTab] = useState<MainTab>('launcher');
  const [companionFocus, setCompanionFocus] = useState<'phone' | 'watch'>('phone');
  const [gmailModalOpen, setGmailModalOpen] = useState<boolean>(false);
  const [gmailUser, setGmailUser] = useState<FirebaseUser | null>(null);
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [gmailMessages, setGmailMessages] = useState<GmailMessageSummary[]>([]);
  const [gmailLoading, setGmailLoading] = useState<boolean>(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSection>('folders');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    saved.subjects?.[0]?.id ?? INITIAL_SUBJECTS[0].id
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // User, Auth & Intro Preferences
  const [user, setUser] = useState<UserProfile>(saved.user ?? INITIAL_USER);
  const [pinCredential, setPinCredential] = useState<PinCredential | null>(
    saved.pinCredential ?? null
  );
  const [introStyle, setIntroStyle] = useState<IntroStyle>(saved.introStyle ?? 'hauptschule');
  const [tutorialCompleted, setTutorialCompleted] = useState<boolean>(
    saved.tutorialCompleted ?? false
  );
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(false);
  const [tutorialAudioMode, setTutorialAudioMode] = useState<TutorialAudioMode>(
    saved.tutorialAudioMode ?? 'sound'
  );

  // OS Display & Mode Controls (Always starts light Pearl-White, zero dark blue)
  const [schoolModeActive, setSchoolModeActive] = useState<boolean>(
    saved.schoolModeActive ?? true
  );
  const [themeId, setThemeId] = useState<CrossDeviceThemeId>(() => {
    if (saved.smokedGlassV2 && saved.themeId) return saved.themeId;
    return 'graphite-copper';
  });
  const activeTheme = getCrossDeviceTheme(themeId);
  const darkMode = activeTheme.mode === 'dark';
  const [brightness, setBrightness] = useState<number>(saved.brightness ?? 100);
  const [volume, setVolume] = useState<number>(saved.volume ?? 85);
  const [controlCenterOpen, setControlCenterOpen] = useState<boolean>(false);
  const [directAccessOpen, setDirectAccessOpen] = useState<boolean>(false);
  const [pairingModalOpen, setPairingModalOpen] = useState<boolean>(false);
  const [pinUnlockOpen, setPinUnlockOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Companion, Timetable & Content State
  const [timetableImageUrl, setTimetableImageUrl] = useState<string | null>(
    saved.timetableImageUrl ?? null
  );
  const [watchStickerId, setWatchStickerId] = useState<WatchStickerId>(
    saved.watchStickerId ?? 'ratte'
  );
  const [watchStickerNote, setWatchStickerNote] = useState<string>(
    saved.watchStickerNote ?? 'Lernfokus'
  );
  const [phoneDevice, setPhoneDevice] = useState<PairedDeviceInfo>(() => {
    if (saved.phoneDevice) {
      return {
        ...saved.phoneDevice,
        appInstalled: saved.phoneDevice.appInstalled ?? saved.phoneDevice.connected,
        pairedAt: saved.phoneDevice.pairedAt ?? null,
      };
    }
    return {
      deviceName: 'Kein Telefon gekoppelt',
      connected: false,
      appInstalled: false,
      pairedAt: null,
      lastSynced: 'Noch nicht mit Tablet verbunden',
    };
  });
  const [watchDevice, setWatchDevice] = useState<PairedDeviceInfo>(
    saved.watchDevice ?? {
      deviceName: 'Keine Uhr gekoppelt',
      connected: false,
      appInstalled: false,
      pairedAt: null,
      lastSynced: 'Noch nicht mit Tablet verbunden',
    }
  );

  const [subjects, setSubjects] = useState<SubjectFolder[]>(saved.subjects ?? INITIAL_SUBJECTS);
  const [documents, setDocuments] = useState<StudyDocument[]>(saved.documents ?? INITIAL_DOCUMENTS);
  const [books, setBooks] = useState<PflegiasBook[]>(() => {
    if (!Array.isArray(saved.books) || saved.books.length === 0) return INITIAL_PFLEGIAS_BOOKS;
    return saved.books.map((savedBook) => {
      const starter = INITIAL_PFLEGIAS_BOOKS.find((b) => b.id === savedBook.id);
      if (starter && savedBook.chapters.length < starter.chapters.length) {
        return { ...savedBook, chapters: starter.chapters };
      }
      return savedBook;
    });
  });
  const [files, setFiles] = useState<OsFileItem[]>(saved.files ?? INITIAL_FILES);
  const [planner, setPlanner] = useState<PlannerEntry[]>(saved.planner ?? INITIAL_PLANNER);
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(
    saved.flashcards ?? INITIAL_FLASHCARDS
  );
  const [tasks, setTasks] = useState<StudyTask[]>(saved.tasks ?? INITIAL_TASKS);
  const [apps, setApps] = useState<OsAppItem[]>(() => {
    if (!Array.isArray(saved.apps) || saved.apps.length === 0) return INITIAL_APPS;
    const existingIds = new Set(saved.apps.map((a) => a.id));
    const missing = INITIAL_APPS.filter((a) => !existingIds.has(a.id));
    return [...saved.apps, ...missing];
  });
  const [functions, setFunctions] = useState<OsFunctionToggle[]>(
    saved.functions ?? INITIAL_FUNCTIONS
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    saved.notifications ?? INITIAL_NOTIFICATIONS
  );
  const [whatsAppChats, setWhatsAppChats] = useState<WhatsAppChatItem[]>(
    Array.isArray(saved.whatsAppChats) && saved.whatsAppChats.length > 0
      ? saved.whatsAppChats
      : INITIAL_WHATSAPP_CHATS
  );
  const [gmailAllowedSenders, setGmailAllowedSenders] = useState<Record<string, boolean>>(
    saved.gmailAllowedSenders && typeof saved.gmailAllowedSenders === 'object'
      ? saved.gmailAllowedSenders
      : {}
  );
  const [errorLogs, setErrorLogs] = useState<SystemErrorLog[]>([]);

  // Apply Unified Cross-Device Theme Tokens & Dark/Light Class across Tablet, Phone & Watch
  useEffect(() => {
    const t = getCrossDeviceTheme(themeId);
    const root = document.documentElement;
    root.classList.toggle('dark', t.mode === 'dark');
    root.setAttribute('data-skoolz-theme', t.id);

    root.style.setProperty('--sk-canvas', t.canvasHex);
    root.style.setProperty('--sk-surface', t.surfaceHex);
    root.style.setProperty('--sk-surface-muted', t.surfaceMutedHex);
    root.style.setProperty('--sk-text', t.textHex);
    root.style.setProperty('--sk-text-muted', t.textMutedHex);
    root.style.setProperty('--sk-border', t.borderHex);
    root.style.setProperty('--sk-accent', t.accentHex);
    root.style.setProperty('--sk-accent-hover', t.accentHoverHex);
    root.style.setProperty('--sk-accent-soft', t.accentSoftHex);
    root.style.setProperty('--sk-bezel', t.bezelHex);
    root.style.setProperty('--sk-watch-face', t.watchFaceHex);
    root.style.setProperty('--sk-glow-1', t.glow1Rgba);
    root.style.setProperty('--sk-glow-2', t.glow2Rgba);

    // Propagate theme accent into Tailwind v4 color tokens across all devices
    root.style.setProperty('--color-teal-700', t.accentHex);
    root.style.setProperty('--color-teal-600', t.accentHex);
    root.style.setProperty('--color-teal-800', t.accentHoverHex);
    root.style.setProperty('--color-teal-50', t.accentSoftHex);
    root.style.setProperty(
      '--color-teal-300',
      `color-mix(in srgb, ${t.accentHex} 45%, white)`
    );
    root.style.setProperty(
      '--color-teal-400',
      `color-mix(in srgb, ${t.accentHex} 58%, white)`
    );
    root.style.setProperty(
      '--color-teal-900',
      t.mode === 'dark' ? '#f4f4f5' : `color-mix(in srgb, ${t.accentHex} 75%, black)`
    );
    root.style.setProperty(
      '--color-teal-950',
      `color-mix(in srgb, ${t.accentHex} 24%, ${t.surfaceHex})`
    );
  }, [themeId]);

  // Persist OS State to localStorage
  useEffect(() => {
    const payload: PersistedState = {
      user,
      pinCredential,
      introStyle,
      bootModeEnabled,
      tabletBootSetup,
      tutorialCompleted,
      tutorialAudioMode,
      schoolModeActive,
      darkMode,
      themeId,
      smokedGlassV2: true,
      brightness,
      volume,
      timetableImageUrl,
      watchStickerId,
      watchStickerNote,
      phoneDevice,
      watchDevice,
      subjects,
      documents,
      books,
      files,
      planner,
      flashcards,
      tasks,
      apps,
      functions,
      notifications,
      whatsAppChats,
      gmailAllowedSenders,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota warnings on large uploaded timetable images
    }
  }, [
    user,
    pinCredential,
    introStyle,
    bootModeEnabled,
    tabletBootSetup,
    tutorialCompleted,
    tutorialAudioMode,
    schoolModeActive,
    darkMode,
    themeId,
    brightness,
    volume,
    timetableImageUrl,
    watchStickerId,
    watchStickerNote,
    phoneDevice,
    watchDevice,
    subjects,
    documents,
    books,
    files,
    planner,
    flashcards,
    tasks,
    apps,
    functions,
    notifications,
    whatsAppChats,
    gmailAllowedSenders,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      showToast('100%-Vollbildmodus ist im Vorschaufenster eingeschränkt – Tablet-Layout bleibt voll aktiv.');
    }
  }, [showToast]);

  const extractGmailSenderKey = (from: string): string => {
    const match = from.match(/<([^>]+)>/);
    return (match ? match[1] : from).trim().toLowerCase();
  };

  const loadGmailMessages = useCallback(async (token: string) => {
    setGmailLoading(true);
    setGmailError(null);
    try {
      const items = await fetchGmailInbox(token);
      setGmailMessages(items);
      setGmailAllowedSenders((prev) => {
        const next = { ...prev };
        let allowedAssigned = Object.keys(next).length;
        for (const msg of items) {
          const key = extractGmailSenderKey(msg.from);
          if (key && !(key in next)) {
            next[key] = allowedAssigned < 2;
            allowedAssigned += 1;
          }
        }
        return next;
      });
    } catch (err) {
      setGmailError(
        err instanceof Error ? err.message : 'Gmail-Posteingang konnte nicht abgerufen werden.'
      );
    } finally {
      setGmailLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = initGmailAuth(
      (fbUser, token) => {
        setGmailUser(fbUser);
        setGmailToken(token);
        void loadGmailMessages(token);
      },
      () => {
        setGmailUser(null);
        setGmailToken(null);
        setGmailMessages([]);
      }
    );
    return unsubscribe;
  }, [loadGmailMessages]);

  const handleGmailSignIn = useCallback(async () => {
    setGmailLoading(true);
    setGmailError(null);
    try {
      const res = await signInWithGmail();
      if (res) {
        setGmailUser(res.user);
        setGmailToken(res.accessToken);
        await loadGmailMessages(res.accessToken);
        showToast(
          res.user.email
            ? `Gmail verbunden: ${res.user.email}`
            : 'Gmail-Konto erfolgreich verbunden.'
        );
      }
    } catch (err) {
      setGmailError(
        err instanceof Error ? err.message : 'Google-Anmeldung wurde abgebrochen.'
      );
    } finally {
      setGmailLoading(false);
    }
  }, [loadGmailMessages, showToast]);

  const handleGmailSignOut = useCallback(async () => {
    try {
      await logoutGmail();
    } finally {
      setGmailUser(null);
      setGmailToken(null);
      setGmailMessages([]);
      setGmailError(null);
      showToast('Von Gmail abgemeldet.');
    }
  }, [showToast]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 4200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const handleLogError = useCallback((source: string, message: string) => {
    const entry: SystemErrorLog = {
      id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      source,
      message,
    };
    setErrorLogs((prev) => [entry, ...prev].slice(0, 40));
  }, []);

  const handleUpdateBootSetup = useCallback((patch: Partial<TabletBootSetupState>) => {
    setTabletBootSetup((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSyncFunctionAllowed = useCallback((key: OsFunctionKey, allowed: boolean) => {
    setFunctions((prev) =>
      prev.map((f) => (f.key === key ? { ...f, allowedInSchoolMode: allowed } : f))
    );
  }, []);

  const isFnAllowed = (key: OsFunctionKey) =>
    functions.find((f) => f.key === key)?.allowedInSchoolMode ?? true;

  const wifiAllowed = isFnAllowed('wifi');
  const bluetoothAllowed = isFnAllowed('bluetooth');
  const notificationsAllowed = isFnAllowed('notifications');
  const cameraAllowed = isFnAllowed('camera');
  const multitaskingAllowed = isFnAllowed('multitasking');

  const handleToggleSchoolMode = () => {
    if (schoolModeActive) {
      setPinUnlockOpen(true);
    } else {
      setSchoolModeActive(true);
      showToast('Schulmodus aktiviert: Freizeit-Apps pausiert & Mitteilungen stumm.');
    }
  };

  const handleSelectTab = (tab: MainTab) => {
    if (tab === 'tutorial') {
      setPreviousTab(activeTab === 'tutorial' ? 'launcher' : activeTab);
      setTutorialOpen(true);
      return;
    }
    setActiveTab(tab);
  };

  const handleNavigate = (tab: MainTab, section?: WorkspaceSection, subjectId?: string) => {
    if (tab === 'tutorial') {
      setPreviousTab(activeTab === 'tutorial' ? 'launcher' : activeTab);
      setTutorialOpen(true);
      return;
    }
    setActiveTab(tab);
    if (section) {
      setWorkspaceSection(section);
    }
    if (subjectId) {
      setSelectedSubjectId(subjectId);
    }
  };

  const handleEnterApp = (completedTourPreviously: boolean) => {
    setIsAuthenticated(true);
    setLifecycleStage('app');
    if (!completedTourPreviously) {
      setTutorialOpen(true);
    }
  };

  const handleAfterAuthSuccess = () => {
    setIsAuthenticated(true);
    if (bootModeEnabled) {
      setLifecycleStage('boot');
    } else {
      setLifecycleStage('intro');
    }
  };

  // Document & File Actions
  const handleAddSubject = (subj: Omit<SubjectFolder, 'id'>) => {
    const newId = `subj-${Date.now()}`;
    setSubjects((prev) => [...prev, { ...subj, id: newId }]);
    setSelectedSubjectId(newId);
  };

  const handleSaveDocument = (doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => {
    const newDoc: StudyDocument = {
      ...doc,
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: 'Gerade eben',
    };
    setDocuments((prev) => [...prev, newDoc]);
  };

  const handleUpdateDocument = (id: string, patch: Partial<StudyDocument>) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: 'Gerade eben' } : d))
    );
  };

  const handleDeleteDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleAddBook = (book: Omit<PflegiasBook, 'id'>): string => {
    const id = `book-${Date.now()}`;
    setBooks((prev) => [...prev, { ...book, id }]);
    showToast(`Digitales Buch „${book.title}“ angelegt.`);
    return id;
  };

  const handleAddBookChapter = (bookId: string, chapter: Omit<PflegiasChapter, 'id'>) => {
    const chapId = `ch-${Date.now()}`;
    setBooks((prev) =>
      prev.map((b) =>
        b.id === bookId ? { ...b, chapters: [...b.chapters, { ...chapter, id: chapId }] } : b
      )
    );
    showToast(`Seite „${chapter.title}“ ins Buch eingeheftet.`);
  };

  const handleDeleteBook = (bookId: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
  };

  const handleAddFile = (file: OsFileItem) => {
    setFiles((prev) => [file, ...prev]);
  };

  const handleDeleteFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleAddFileAndDoc = (
    file: OsFileItem,
    doc: Omit<StudyDocument, 'id' | 'updatedAt'>
  ) => {
    setFiles((prev) => [file, ...prev]);
    handleSaveDocument(doc);
    setPhoneDevice((prev) => ({ ...prev, lastSynced: 'Gerade eben per PDF-Sync' }));
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: 'Handy-PDF synchronisiert',
        body: `„${file.name}“ wurde im Ordner ${file.folder} abgelegt.`,
        timeLabel: 'Jetzt',
        category: 'Sync',
        read: false,
      },
      ...prev,
    ]);
  };

  const handleTogglePlanner = (id: string) => {
    setPlanner((prev) => prev.map((p) => (p.id === id ? { ...p, completed: !p.completed } : p)));
  };

  const handleAddPlannerEntry = (entry: Omit<PlannerEntry, 'id'>) => {
    setPlanner((prev) => [...prev, { ...entry, id: `pl-${Date.now()}` }]);
  };

  const handleDeletePlannerEntry = (id: string) => {
    setPlanner((prev) => prev.filter((p) => p.id !== id));
  };

  const handleToggleFlashcard = (id: string) => {
    setFlashcards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, mastered: !c.mastered } : c))
    );
  };

  const handleAddFlashcards = (cards: Array<{ subject: string; front: string; back: string }>) => {
    const mapped: FlashcardItem[] = cards.map((c, idx) => ({
      id: `fc-${Date.now()}-${idx}`,
      subject: c.subject,
      front: c.front,
      back: c.back,
      mastered: false,
    }));
    setFlashcards((prev) => [...mapped, ...prev]);
  };

  const handleDeleteFlashcard = (id: string) => {
    setFlashcards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleAddTask = (task: Omit<StudyTask, 'id'>) => {
    setTasks((prev) => [{ ...task, id: `task-${Date.now()}` }, ...prev]);
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  const handleResetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSubjects(INITIAL_SUBJECTS);
    setSelectedSubjectId(INITIAL_SUBJECTS[0].id);
    setDocuments(INITIAL_DOCUMENTS);
    setBooks(INITIAL_PFLEGIAS_BOOKS);
    setFiles(INITIAL_FILES);
    setPlanner(INITIAL_PLANNER);
    setFlashcards(INITIAL_FLASHCARDS);
    setTasks(INITIAL_TASKS);
    setApps(INITIAL_APPS);
    setFunctions(INITIAL_FUNCTIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setTimetableImageUrl(null);
    setWatchStickerId('ratte');
    setWatchStickerNote('Lernfokus');
    setThemeId('graphite-copper');
    setBootModeEnabled(true);
    setTabletBootSetup(DEFAULT_BOOT_SETUP);
    setPhoneDevice({
      deviceName: 'Kein Telefon gekoppelt',
      connected: false,
      appInstalled: false,
      pairedAt: null,
      lastSynced: 'Noch nicht mit Tablet verbunden',
    });
    setWatchDevice({
      deviceName: 'Keine Uhr gekoppelt',
      connected: false,
      appInstalled: false,
      pairedAt: null,
      lastSynced: 'Noch nicht mit Tablet verbunden',
    });
    showToast('Alle Demo-Daten, Design-Einstellungen und Geräteverbindungen wurden zurückgesetzt.');
  };

  const handleExportBackup = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      user,
      subjects,
      documents,
      books,
      files,
      planner,
      flashcards,
      tasks,
      apps,
      functions,
      watchStickerId,
      watchStickerNote,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skoolz-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON-Backup erfolgreich exportiert.');
  };

  const handleImportBackup = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PersistedState>;
      if (Array.isArray(parsed.subjects)) setSubjects(parsed.subjects);
      if (Array.isArray(parsed.documents)) setDocuments(parsed.documents);
      if (Array.isArray(parsed.books)) setBooks(parsed.books);
      if (Array.isArray(parsed.files)) setFiles(parsed.files);
      if (Array.isArray(parsed.planner)) setPlanner(parsed.planner);
      if (Array.isArray(parsed.flashcards)) setFlashcards(parsed.flashcards);
      if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
      if (Array.isArray(parsed.apps)) setApps(parsed.apps);
      if (Array.isArray(parsed.functions)) setFunctions(parsed.functions);
      if (parsed.user) setUser(parsed.user);
      if (parsed.watchStickerId) setWatchStickerId(parsed.watchStickerId);
      if (parsed.watchStickerNote !== undefined) setWatchStickerNote(parsed.watchStickerNote);
      showToast('Backup erfolgreich wiederhergestellt.');
    } catch {
      handleLogError('Backup-Import', 'Ungültiges JSON-Format beim Einspielen.');
      showToast('Backup-Datei konnte nicht gelesen werden.');
    }
  };

  const handleToggleWhatsAppAllowed = useCallback((chatId: string) => {
    setWhatsAppChats((prev) =>
      prev.map((c) =>
        c.id === chatId ? { ...c, allowedInSchoolMode: !c.allowedInSchoolMode } : c
      )
    );
  }, []);

  const handleSendWhatsAppReply = useCallback((chatId: string, text: string) => {
    const timeLabel = new Date().toLocaleTimeString('de-DE', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setWhatsAppChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              lastMessage: `Du: ${text}`,
              timeLabel,
              unreadCount: 0,
              messages: [
                ...c.messages,
                { id: `wa-msg-${Date.now()}`, sender: 'me', text, timeLabel },
              ],
            }
          : c
      )
    );
  }, []);

  const handleAddWhatsAppChat = useCallback((contactName: string) => {
    const timeLabel = new Date().toLocaleTimeString('de-DE', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newChat: WhatsAppChatItem = {
      id: `wa-custom-${Date.now()}`,
      contactName,
      groupLabel: 'Einzeln zugelassen',
      lastMessage: 'Chat im Mitteilungs-Center freigegeben.',
      timeLabel,
      unreadCount: 0,
      allowedInSchoolMode: true,
      messages: [
        {
          id: `wa-m-${Date.now()}`,
          sender: 'them',
          text: `${contactName} wurde einzeln im Mitteilungs-Center zugelassen.`,
          timeLabel,
        },
      ],
    };
    setWhatsAppChats((prev) => [newChat, ...prev]);
  }, []);

  const handleToggleGmailSenderAllowed = useCallback((senderKey: string) => {
    const key = senderKey.trim().toLowerCase();
    if (!key) return;
    setGmailAllowedSenders((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleAddGmailSenderAllowed = useCallback((sender: string) => {
    const key = sender.trim().toLowerCase();
    if (!key) return;
    setGmailAllowedSenders((prev) => ({ ...prev, [key]: true }));
  }, []);

  // Lifecycle Screens (Boot / Intro / Auth / Outro)
  if (lifecycleStage !== 'app') {
    return (
      <div className="skoolz-shell min-h-screen" style={{ filter: `brightness(${brightness}%)` }}>
        <SkoolzLifecycleOverlay
          stage={lifecycleStage}
          introStyle={introStyle}
          onChangeIntroStyle={setIntroStyle}
          user={user}
          pinCredential={pinCredential}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          bootModeEnabled={bootModeEnabled}
          onSetBootModeEnabled={setBootModeEnabled}
          bootSetup={tabletBootSetup}
          onUpdateBootSetup={handleUpdateBootSetup}
          onSyncFunctionAllowed={handleSyncFunctionAllowed}
          pwaInstall={pwaInstall}
          onFinishBoot={() => setLifecycleStage('intro')}
          onSkipBootToAuth={() => handleEnterApp(tutorialCompleted)}
          onSkipAuthAndBoot={() => handleEnterApp(tutorialCompleted)}
          onFinishIntro={() =>
            isAuthenticated ? handleEnterApp(tutorialCompleted) : setLifecycleStage('auth')
          }
          onCompleteAuth={(profile, newCred) => {
            setUser(profile);
            setPinCredential(newCred);
            handleAfterAuthSuccess();
          }}
          onUnlockExisting={handleAfterAuthSuccess}
          onFinishOutro={() => {
            setIsAuthenticated(false);
            setLifecycleStage('auth');
          }}
        />
      </div>
    );
  }

  const nextLessonSummary = (() => {
    const next = planner.find((p) => !p.completed) ?? planner[0];
    return next ? `${next.timeRange} · ${next.subject}` : 'Keine Stunde';
  })();

  const shouldIgnoreSwipeTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;
    return Boolean(target.closest('input, textarea, select, [role="slider"]'));
  };

  const drawerBusy = controlCenterOpen || directAccessOpen;

  return (
    <div
      className="skoolz-shell min-h-screen pb-24 transition-colors"
      style={{ filter: `brightness(${brightness}%)` }}
      onTouchStart={(e) => {
        if (drawerBusy || e.touches.length !== 1 || shouldIgnoreSwipeTarget(e.target)) {
          swipeStartRef.current = null;
          return;
        }
        swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchMove={(e) => {
        if (!swipeStartRef.current || drawerBusy || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - swipeStartRef.current.x;
        const dy = e.touches[0].clientY - swipeStartRef.current.y;
        const vw = window.innerWidth;
        const leftThreshold = swipeStartRef.current.x <= 120 ? 48 : 85;
        const rightThreshold = swipeStartRef.current.x >= vw - 120 ? 48 : 85;
        if (dx >= leftThreshold && Math.abs(dx) > Math.abs(dy) * 1.45) {
          swipeStartRef.current = null;
          setControlCenterOpen(true);
        } else if (dx <= -rightThreshold && Math.abs(dx) > Math.abs(dy) * 1.45) {
          swipeStartRef.current = null;
          setDirectAccessOpen(true);
        }
      }}
      onTouchEnd={() => {
        swipeStartRef.current = null;
      }}
      onPointerDown={(e) => {
        if (
          e.pointerType === 'touch' ||
          drawerBusy ||
          e.button !== 0 ||
          shouldIgnoreSwipeTarget(e.target)
        ) {
          return;
        }
        const vw = window.innerWidth;
        if (e.clientX <= 120 || e.clientX >= vw - 120) {
          swipeStartRef.current = { x: e.clientX, y: e.clientY };
        }
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch' || !swipeStartRef.current || drawerBusy) return;
        if ((e.buttons & 1) === 0) {
          swipeStartRef.current = null;
          return;
        }
        const dx = e.clientX - swipeStartRef.current.x;
        const dy = e.clientY - swipeStartRef.current.y;
        const vw = window.innerWidth;
        if (
          swipeStartRef.current.x <= 120 &&
          dx >= 48 &&
          Math.abs(dx) > Math.abs(dy) * 1.45
        ) {
          swipeStartRef.current = null;
          setControlCenterOpen(true);
        } else if (
          swipeStartRef.current.x >= vw - 120 &&
          dx <= -48 &&
          Math.abs(dx) > Math.abs(dy) * 1.45
        ) {
          swipeStartRef.current = null;
          setDirectAccessOpen(true);
        }
      }}
      onPointerUp={() => {
        swipeStartRef.current = null;
      }}
    >
      {/* Left-Edge Swipe Handle to Reveal Kontrollzentrum */}
      {!drawerBusy && (
        <div
          onClick={() => setControlCenterOpen(true)}
          title="Von links nach rechts wischen für Kontrollzentrum"
          aria-label="Kontrollzentrum von links öffnen"
          className="group fixed inset-y-16 left-0 z-30 flex w-4 cursor-pointer items-center justify-start"
        >
          <span className="h-20 w-1 rounded-r-full bg-zinc-400/35 transition-all group-hover:h-28 group-hover:w-1.5 group-hover:bg-[var(--sk-accent)] dark:bg-white/20" />
        </div>
      )}

      {/* Right-Edge Swipe Handle to Reveal CE-Schulordner Direktzugriff */}
      {!drawerBusy && (
        <div
          onClick={() => setDirectAccessOpen(true)}
          title="Von rechts nach links wischen für CE-Ordner Direktzugriff"
          aria-label="Direktzugriff von rechts öffnen"
          className="group fixed inset-y-16 right-0 z-30 flex w-4 cursor-pointer items-center justify-end"
        >
          <span className="h-20 w-1 rounded-l-full bg-zinc-400/35 transition-all group-hover:h-28 group-hover:w-1.5 group-hover:bg-[var(--sk-accent)] dark:bg-white/20" />
        </div>
      )}
      <TopBar
        activeTab={tutorialOpen ? 'tutorial' : activeTab}
        companionFocus={companionFocus}
        phoneConnected={phoneDevice.connected}
        watchConnected={watchDevice.connected}
        gmailConnected={Boolean(gmailToken)}
        gmailEmail={gmailUser?.email ?? null}
        gmailUnreadCount={gmailMessages.filter((m) => m.unread).length}
        onSelectTab={handleSelectTab}
        onSelectCompanion={(target) => {
          setCompanionFocus(target);
          setActiveTab('companion');
        }}
        onOpenGmail={() => setGmailModalOpen(true)}
        schoolModeActive={schoolModeActive}
        onToggleSchoolMode={handleToggleSchoolMode}
        onOpenControlCenter={() => setControlCenterOpen(true)}
        onOpenTutorial={() => {
          setPreviousTab(activeTab === 'tutorial' ? 'launcher' : activeTab);
          setTutorialOpen(true);
        }}
        onLogout={() => {
          setIsAuthenticated(false);
          setLifecycleStage('outro');
        }}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {toastMessage && (
        <div className="mx-auto mt-3 max-w-[1440px] px-4 sm:px-6">
          <div className="liquid-glass flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-xs font-semibold text-zinc-900 shadow-sm dark:text-zinc-100">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--sk-accent)]" aria-hidden="true" />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Hinweis schließen"
              className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.994 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === 'launcher' && (
              <LauncherView
                user={user}
                schoolModeActive={schoolModeActive}
                wifiAllowed={wifiAllowed}
                cameraAllowed={cameraAllowed}
                bluetoothAllowed={bluetoothAllowed}
                notificationsAllowed={notificationsAllowed}
                volume={volume}
                documentsCount={documents.length}
                filesCount={files.length}
                timetableImageUrl={timetableImageUrl}
                onUploadTimetableImage={setTimetableImageUrl}
                subjects={subjects}
                planner={planner}
                flashcards={flashcards}
                tasks={tasks}
                apps={apps}
                notifications={notifications}
                phoneConnected={phoneDevice.connected}
                watchConnected={watchDevice.connected}
                onDismissNotification={(id) =>
                  setNotifications((prev) => prev.filter((n) => n.id !== id))
                }
                onClearNotifications={handleClearNotifications}
                onNavigate={handleNavigate}
                onToggleTask={handleToggleTask}
                onChangeVolume={setVolume}
                onToggleSchoolMode={handleToggleSchoolMode}
                onToggleFunction={(key) => handleSyncFunctionAllowed(key, !isFnAllowed(key))}
                onOpenControlCenter={() => setControlCenterOpen(true)}
                onOpenDesigns={() => setActiveTab('designs')}
                onBlockedAction={showToast}
                onLogError={handleLogError}
                whatsAppChats={whatsAppChats}
                onToggleWhatsAppAllowed={handleToggleWhatsAppAllowed}
                onSendWhatsAppReply={handleSendWhatsAppReply}
                onAddWhatsAppChat={handleAddWhatsAppChat}
                gmailConnected={Boolean(gmailToken)}
                gmailAccessToken={gmailToken}
                gmailEmail={gmailUser?.email ?? null}
                gmailMessages={gmailMessages}
                gmailLoading={gmailLoading}
                gmailAllowedSenders={gmailAllowedSenders}
                onSignInGmail={() => void handleGmailSignIn()}
                onRefreshGmail={() => {
                  if (gmailToken) void loadGmailMessages(gmailToken);
                }}
                onToggleGmailSenderAllowed={handleToggleGmailSenderAllowed}
                onAddGmailSenderAllowed={handleAddGmailSenderAllowed}
              />
            )}

            {activeTab === 'workspace' && (
              <WorkspaceView
                activeSection={workspaceSection}
                onChangeSection={setWorkspaceSection}
                selectedSubjectId={selectedSubjectId}
                onChangeSelectedSubjectId={setSelectedSubjectId}
                subjects={subjects}
                documents={documents}
                files={files}
                books={books}
                planner={planner}
                flashcards={flashcards}
                tasks={tasks}
                schoolModeActive={schoolModeActive}
                wifiAllowed={wifiAllowed}
                cameraAllowed={cameraAllowed}
                multitaskingAllowed={multitaskingAllowed}
                onAddSubject={handleAddSubject}
                onSaveDocument={handleSaveDocument}
                onUpdateDocument={handleUpdateDocument}
                onDeleteDocument={handleDeleteDocument}
                onAddBook={handleAddBook}
                onAddBookChapter={handleAddBookChapter}
                onDeleteBook={handleDeleteBook}
                onAddFile={handleAddFile}
                onDeleteFile={handleDeleteFile}
                onTogglePlanner={handleTogglePlanner}
                onAddPlannerEntry={handleAddPlannerEntry}
                onDeletePlannerEntry={handleDeletePlannerEntry}
                onToggleFlashcard={handleToggleFlashcard}
                onAddFlashcards={handleAddFlashcards}
                onDeleteFlashcard={handleDeleteFlashcard}
                onToggleTask={handleToggleTask}
                onAddTask={handleAddTask}
                onDeleteTask={handleDeleteTask}
                onLogError={handleLogError}
              />
            )}

            {activeTab === 'companion' && (
              <CompanionDevicesView
                user={user}
                preferredFocus={companionFocus}
                schoolModeActive={schoolModeActive}
                bluetoothAllowed={bluetoothAllowed}
                phoneDevice={phoneDevice}
                watchDevice={watchDevice}
                subjects={subjects}
                documents={documents}
                files={files}
                planner={planner}
                flashcards={flashcards}
                watchStickerId={watchStickerId}
                watchStickerNote={watchStickerNote}
                onToggleBluetoothPair={() =>
                  setPhoneDevice((prev) => ({
                    ...prev,
                    connected: !prev.connected,
                    lastSynced: !prev.connected ? 'Gerade verbunden' : 'Getrennt',
                  }))
                }
                onOpenPairingModal={() => setPairingModalOpen(true)}
                onOpenDesignShowcase={() => setActiveTab('designs')}
                onChangeWatchSticker={setWatchStickerId}
                onChangeWatchStickerNote={setWatchStickerNote}
                onToggleFlashcardMastered={handleToggleFlashcard}
                onToggleSchoolMode={handleToggleSchoolMode}
                onAddFileAndDoc={handleAddFileAndDoc}
                onDeleteFile={handleDeleteFile}
                onAddSubject={handleAddSubject}
                onAddSpickzettel={handleSaveDocument}
                onDeleteSpickzettel={handleDeleteDocument}
              />
            )}

            {activeTab === 'designs' && (
              <DesignShowcaseView
                activeThemeId={themeId}
                onSelectTheme={(id) => {
                  setThemeId(id);
                  const chosen = getCrossDeviceTheme(id);
                  showToast(
                    `Design „${chosen.number}. ${chosen.name}“ auf Tablet, Handy & Watch angewendet.`
                  );
                }}
                onOpenCompanion={() => setActiveTab('companion')}
              />
            )}

            {activeTab === 'permissions' && (
              <PermissionsView
                user={user}
                schoolModeActive={schoolModeActive}
                introStyle={introStyle}
                onChangeIntroStyle={setIntroStyle}
                onReplayIntro={() => setLifecycleStage('intro')}
                onReplayTutorial={() => {
                  setPreviousTab('permissions');
                  setTutorialOpen(true);
                }}
                bootModeEnabled={bootModeEnabled}
                onToggleBootMode={() => {
                  setBootModeEnabled((v) => !v);
                  showToast(
                    !bootModeEnabled
                      ? '100%-Tablet-Bootmodus beim Systemstart aktiviert.'
                      : 'Direktstart ohne Boot-Screen aktiviert.'
                  );
                }}
                onRebootBootMode={() => {
                  setTabletBootSetup((prev) => ({ ...prev, setupCompleted: false }));
                  setLifecycleStage('boot');
                }}
                tabletBootSetup={tabletBootSetup}
                pwaInstall={pwaInstall}
                onToggleSchoolMode={handleToggleSchoolMode}
                apps={apps}
                onToggleAppPermission={(id) =>
                  setApps((prev) =>
                    prev.map((a) =>
                      a.id === id ? { ...a, allowedInSchoolMode: !a.allowedInSchoolMode } : a
                    )
                  )
                }
                onAddCustomApp={(app) =>
                  setApps((prev) => [...prev, { ...app, id: `app-custom-${Date.now()}` }])
                }
                functions={functions}
                onToggleFunctionPermission={(key) =>
                  setFunctions((prev) =>
                    prev.map((f) =>
                      f.key === key ? { ...f, allowedInSchoolMode: !f.allowedInSchoolMode } : f
                    )
                  )
                }
                onChangePin={async (newPin) => {
                  const cred = await createPinHash(newPin);
                  setPinCredential(cred);
                  showToast('System-PIN erfolgreich aktualisiert.');
                }}
                onUploadIntroVideo={async (file) => {
                  await saveIntroVideoFile(file);
                  setIntroStyle('comic3panel');
                }}
                onResetIntroVideo={async () => {
                  await clearIntroVideoFile();
                }}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onResetAllData={handleResetAllData}
                errorLogs={errorLogs}
                onClearLogs={() => setErrorLogs([])}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <TabletDock
        activeTab={tutorialOpen ? 'tutorial' : activeTab}
        workspaceSection={workspaceSection}
        isFullscreen={isFullscreen}
        onNavigate={handleNavigate}
        onOpenControlCenter={() => setControlCenterOpen(true)}
        onOpenTutorial={() => {
          setPreviousTab(activeTab === 'tutorial' ? 'launcher' : activeTab);
          setTutorialOpen(true);
        }}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {tutorialOpen && (
        <SkoolzTutorialView
          completedPreviously={tutorialCompleted}
          masterVolume={volume}
          wifiAllowed={wifiAllowed}
          schoolModeActive={schoolModeActive}
          initialAudioMode={tutorialAudioMode}
          onAudioModeChange={setTutorialAudioMode}
          onLogError={handleLogError}
          onComplete={() => {
            setTutorialCompleted(true);
            setTutorialOpen(false);
            setActiveTab(previousTab);
          }}
          onClosePopup={() => {
            setTutorialOpen(false);
            setActiveTab(previousTab);
          }}
        />
      )}

      <ControlCenterModal
        open={controlCenterOpen}
        onClose={() => setControlCenterOpen(false)}
        brightness={brightness}
        onChangeBrightness={setBrightness}
        volume={volume}
        onChangeVolume={setVolume}
        darkMode={darkMode}
        onToggleDarkMode={() =>
          setThemeId((prev) =>
            getCrossDeviceTheme(prev).mode === 'dark' ? 'pearl-teal' : 'graphite-copper'
          )
        }
        schoolModeActive={schoolModeActive}
        onToggleSchoolMode={handleToggleSchoolMode}
        wifiAllowed={wifiAllowed}
        onToggleWifi={() => handleSyncFunctionAllowed('wifi', !wifiAllowed)}
        cameraAllowed={cameraAllowed}
        onToggleCamera={() => handleSyncFunctionAllowed('camera', !cameraAllowed)}
        bluetoothAllowed={bluetoothAllowed}
        onToggleBluetooth={() => handleSyncFunctionAllowed('bluetooth', !bluetoothAllowed)}
        notificationsAllowed={notificationsAllowed}
        onToggleNotifications={() =>
          handleSyncFunctionAllowed('notifications', !notificationsAllowed)
        }
        notificationsCount={notifications.length}
        phoneConnected={phoneDevice.connected}
        watchConnected={watchDevice.connected}
        nextLessonSummary={nextLessonSummary}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onNavigate={handleNavigate}
        onRebootBootMode={() => setLifecycleStage('boot')}
        onOpenDevicePairing={() => setPairingModalOpen(true)}
        onOpenDesigns={() => setActiveTab('designs')}
      />

      <DevicePairingModal
        open={pairingModalOpen}
        onClose={() => setPairingModalOpen(false)}
        bluetoothAllowed={bluetoothAllowed}
        schoolModeActive={schoolModeActive}
        phoneDevice={phoneDevice}
        watchDevice={watchDevice}
        onUpdatePhone={(next) => {
          setPhoneDevice(next);
          if (next.connected && next.appInstalled) {
            showToast(`Handy „${next.deviceName}“ verbunden & Phone-App installiert.`);
            setNotifications((prev) => [
              {
                id: `notif-phone-${Date.now()}`,
                title: 'Handy verbunden & App installiert',
                body: `${next.deviceName} ist bereit. Als Nächstes Smartwatch verbinden.`,
                timeLabel: 'Jetzt',
                category: 'Sync',
                read: false,
              },
              ...prev,
            ]);
          }
        }}
        onUpdateWatch={(next) => {
          setWatchDevice(next);
          if (next.connected && next.appInstalled) {
            showToast(`Smartwatch „${next.deviceName}“ verbunden & Watch-App installiert.`);
            setNotifications((prev) => [
              {
                id: `notif-watch-${Date.now()}`,
                title: 'Smartwatch verbunden & Watch-App installiert',
                body: `${next.deviceName} synchronisiert ab sofort Spickzettel & Timer.`,
                timeLabel: 'Jetzt',
                category: 'Sync',
                read: false,
              },
              ...prev,
            ]);
          }
        }}
      />

      <PinModal
        open={pinUnlockOpen}
        pinCredential={pinCredential}
        onSuccess={() => {
          setPinUnlockOpen(false);
          setSchoolModeActive(false);
          showToast('Schulfrei aktiviert: Alle Apps und Mitteilungen sind wieder frei.');
        }}
        onCancel={() => setPinUnlockOpen(false)}
      />

      <GmailInboxModal
        open={gmailModalOpen}
        onClose={() => setGmailModalOpen(false)}
        accessToken={gmailToken}
        userEmail={gmailUser?.email ?? null}
        userName={gmailUser?.displayName ?? null}
        messages={gmailMessages}
        loading={gmailLoading}
        error={gmailError}
        onSignIn={() => void handleGmailSignIn()}
        onRefresh={() => {
          if (gmailToken) void loadGmailMessages(gmailToken);
        }}
        onSignOut={() => void handleGmailSignOut()}
      />

      <DirectAccessDrawer
        open={directAccessOpen}
        onClose={() => setDirectAccessOpen(false)}
        subjects={subjects}
        documents={documents}
        filesCount={files.length}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
