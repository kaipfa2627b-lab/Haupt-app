import { useCallback, useEffect, useState } from 'react';
import { ControlCenterModal } from './components/ControlCenterModal';
import { LauncherView } from './components/LauncherView';
import { PermissionsView } from './components/PermissionsView';
import { PinModal, type PinModalMode } from './components/PinModal';
import { SkoolzLifecycleOverlay } from './components/SkoolzLifecycleOverlay';
import { SkoolzTutorialView } from './components/SkoolzTutorialView';
import { TopBar } from './components/TopBar';
import { WearWatchView } from './components/WearWatchView';
import { WorkspaceView } from './components/WorkspaceView';
import {
  INITIAL_DOCUMENTS,
  INITIAL_FLASHCARDS,
  INITIAL_OS_APPS,
  INITIAL_OS_FUNCTIONS,
  INITIAL_PFLEGIAS_BOOKS,
  INITIAL_PLANNER,
  INITIAL_SUBJECTS,
  INITIAL_TASKS,
} from './data/initialData';
import type {
  ChatMessage,
  FlashcardItem,
  HighlightColor,
  LearningSubTab,
  MainTab,
  OsAppItem,
  OsFunctionToggle,
  OutroVariant,
  PinCredential,
  PlannerEntry,
  StudyDocument,
  StudyTask,
  SystemErrorLog,
  SystemPhase,
  TutorialAudioMode,
  UserProfile,
  WatchStickerId,
  WorkspaceSection,
} from './types/os';
import { createPinCredential, verifyPinCredential } from './utils/crypto';

const STORAGE_KEYS = {
  tutorialCompleted: 'skoolz_tutorial_completed',
  userProfile: 'skoolz_user_profile',
  signedIn: 'skoolz_signed_in',
  preferredAudioMode: 'skoolz_tutorial_audio_mode',
  schoolMode: 'schulordner_school_mode',
  darkMode: 'schulordner_dark_mode',
  pinCred: 'schulordner_pin_cred',
  apps: 'schulordner_apps',
  functions: 'schulordner_functions',
  docs: 'schulordner_docs',
  planner: 'schulordner_planner',
  flashcards: 'schulordner_flashcards',
  tasks: 'schulordner_tasks',
  timetableImage: 'skoolz_timetable_image',
  brightness: 'skoolz_brightness',
  volume: 'skoolz_volume',
  errorLogs: 'skoolz_error_logs',
  watchSticker: 'skoolz_watch_sticker',
  watchStickerNote: 'skoolz_watch_sticker_note',
} as const;

const WELCOME_CHAT_MSG: ChatMessage = {
  id: 'msg-welcome',
  role: 'assistant',
  text: 'Hallo! Wähle ein Fach als Ordner-Kontext aus und stelle mir eine Frage zu deinen Notizen, Arbeitsblättern oder Prüfungsthemen.',
  timestamp: 'Jetzt',
};

const KIND_LABELS: Record<StudyDocument['kind'], string> = {
  notiz: 'Notiz',
  schulbuchseite: 'Schulbuchseite',
  arbeitsblatt: 'Arbeitsblatt',
  email: 'E-Mail',
  praesentation: 'Präsentation',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [tutorialCompleted, setTutorialCompleted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.tutorialCompleted) === 'true';
    } catch {
      return false;
    }
  });

  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    loadJson<UserProfile | null>(STORAGE_KEYS.userProfile, null)
  );
  const [signedIn, setSignedIn] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.signedIn, false)
  );
  const [preferredAudioMode, setPreferredAudioMode] = useState<TutorialAudioMode>(() =>
    loadJson<TutorialAudioMode>(STORAGE_KEYS.preferredAudioMode, 'sound')
  );
  const [systemPhase, setSystemPhase] = useState<SystemPhase>('intro');
  const [outroVariant, setOutroVariant] = useState<OutroVariant>('tutorial_complete');

  const [activeTab, setActiveTab] = useState<MainTab>(() => {
    try {
      const done = window.localStorage.getItem(STORAGE_KEYS.tutorialCompleted) === 'true';
      return done ? 'launcher' : 'tutorial';
    } catch {
      return 'tutorial';
    }
  });

  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.darkMode, false)
  );
  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSection>('dashboard');
  const [learningTab, setLearningTab] = useState<LearningSubTab>('ai');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(INITIAL_SUBJECTS[0].id);
  const [aiSubjectId, setAiSubjectId] = useState<string>(INITIAL_SUBJECTS[0].id);
  const [splitScreen, setSplitScreen] = useState<boolean>(false);
  const [controlCenterOpen, setControlCenterOpen] = useState<boolean>(false);

  const [schoolModeActive, setSchoolModeActive] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.schoolMode, false)
  );
  const [pinCredential, setPinCredential] = useState<PinCredential | null>(() =>
    loadJson<PinCredential | null>(STORAGE_KEYS.pinCred, null)
  );

  const [apps, setApps] = useState<OsAppItem[]>(() =>
    loadJson<OsAppItem[]>(STORAGE_KEYS.apps, INITIAL_OS_APPS)
  );
  const [functions, setFunctions] = useState<OsFunctionToggle[]>(() =>
    loadJson<OsFunctionToggle[]>(STORAGE_KEYS.functions, INITIAL_OS_FUNCTIONS)
  );
  const [documents, setDocuments] = useState<StudyDocument[]>(() =>
    loadJson<StudyDocument[]>(STORAGE_KEYS.docs, INITIAL_DOCUMENTS)
  );
  const [planner, setPlanner] = useState<PlannerEntry[]>(() =>
    loadJson<PlannerEntry[]>(STORAGE_KEYS.planner, INITIAL_PLANNER)
  );
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(() =>
    loadJson<FlashcardItem[]>(STORAGE_KEYS.flashcards, INITIAL_FLASHCARDS)
  );
  const [tasks, setTasks] = useState<StudyTask[]>(() =>
    loadJson<StudyTask[]>(STORAGE_KEYS.tasks, INITIAL_TASKS)
  );
  const [timetableImage, setTimetableImage] = useState<string | null>(() =>
    loadJson<string | null>(STORAGE_KEYS.timetableImage, null)
  );
  const [brightness, setBrightness] = useState<number>(() =>
    loadJson<number>(STORAGE_KEYS.brightness, 100)
  );
  const [volume, setVolume] = useState<number>(() =>
    loadJson<number>(STORAGE_KEYS.volume, 85)
  );
  const [errorLogs, setErrorLogs] = useState<SystemErrorLog[]>(() =>
    loadJson<SystemErrorLog[]>(STORAGE_KEYS.errorLogs, [])
  );
  const [watchStickerId, setWatchStickerId] = useState<WatchStickerId>(() =>
    loadJson<WatchStickerId>(STORAGE_KEYS.watchSticker, 'ratte')
  );
  const [watchStickerNote, setWatchStickerNote] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.watchStickerNote, 'Lernfokus')
  );

  // Live hardware/browser telemetry
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([WELCOME_CHAT_MSG]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // PIN modal state
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<PinModalMode>('verify');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const appendErrorLog = useCallback((source: string, message: string) => {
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

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    window.localStorage.setItem(STORAGE_KEYS.darkMode, JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.schoolMode, JSON.stringify(schoolModeActive));
  }, [schoolModeActive]);

  useEffect(() => {
    if (pinCredential) {
      window.localStorage.setItem(STORAGE_KEYS.pinCred, JSON.stringify(pinCredential));
    }
  }, [pinCredential]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.apps, JSON.stringify(apps));
  }, [apps]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.functions, JSON.stringify(functions));
  }, [functions]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.docs, JSON.stringify(documents));
  }, [documents]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.planner, JSON.stringify(planner));
  }, [planner]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.flashcards, JSON.stringify(flashcards));
  }, [flashcards]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  }, [tasks]);

  const handleUpdateTimetableImage = useCallback(
    (dataUrl: string | null) => {
      try {
        if (dataUrl) {
          window.localStorage.setItem(STORAGE_KEYS.timetableImage, JSON.stringify(dataUrl));
        } else {
          window.localStorage.removeItem(STORAGE_KEYS.timetableImage);
        }
        setTimetableImage(dataUrl);
      } catch {
        appendErrorLog('Stundenplan-Bild', 'Das Bild war für localStorage zu groß.');
      }
    },
    [appendErrorLog]
  );

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.brightness, JSON.stringify(brightness));
  }, [brightness]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.volume, JSON.stringify(volume));
  }, [volume]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.errorLogs, JSON.stringify(errorLogs));
  }, [errorLogs]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.watchSticker, JSON.stringify(watchStickerId));
  }, [watchStickerId]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.watchStickerNote, JSON.stringify(watchStickerNote));
  }, [watchStickerNote]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onWinError = (e: ErrorEvent) => {
      if (e.message) appendErrorLog('Runtime', e.message);
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      appendErrorLog('Async', String(e.reason ?? 'Unbekannter Fehler'));
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('fullscreenchange', onFullscreen);
    window.addEventListener('error', onWinError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('fullscreenchange', onFullscreen);
      window.removeEventListener('error', onWinError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [appendErrorLog]);

  useEffect(() => {
    if (userProfile) {
      window.localStorage.setItem(STORAGE_KEYS.userProfile, JSON.stringify(userProfile));
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.userProfile);
    }
  }, [userProfile]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.signedIn, JSON.stringify(signedIn));
  }, [signedIn]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.preferredAudioMode,
      JSON.stringify(preferredAudioMode)
    );
  }, [preferredAudioMode]);

  const finishTutorial = () => {
    window.localStorage.setItem(STORAGE_KEYS.tutorialCompleted, 'true');
    setTutorialCompleted(true);
    setOutroVariant('tutorial_complete');
    setSystemPhase('outro');
  };

  const handleFinishIntro = useCallback(() => {
    if (!userProfile || !signedIn) {
      setSystemPhase('anmeldung');
    } else {
      setSystemPhase('ready');
    }
  }, [userProfile, signedIn]);

  const handleCompleteSetup = async (
    profile: UserProfile,
    pinSixDigits: string
  ): Promise<string | null> => {
    try {
      const cred = await createPinCredential(pinSixDigits);
      setPinCredential(cred);
      setUserProfile(profile);
      setSignedIn(true);
      setActiveTab(tutorialCompleted ? 'launcher' : 'tutorial');
      setSystemPhase('ready');
      return null;
    } catch {
      return 'Einrichtung konnte nicht gespeichert werden.';
    }
  };

  const handleSignInExisting = () => {
    setSignedIn(true);
    setActiveTab(tutorialCompleted ? 'launcher' : 'tutorial');
    setSystemPhase('ready');
  };

  const handleResetProfileToSetup = () => {
    requestProtectedAction(() => {
      setUserProfile(null);
      setSignedIn(false);
    }, Boolean(pinCredential));
  };

  const handleTriggerLogout = () => {
    setOutroVariant('logout');
    setSystemPhase('outro');
  };

  const handleFinishOutro = useCallback(() => {
    if (outroVariant === 'tutorial_complete') {
      setActiveTab('launcher');
      setSystemPhase('ready');
    } else {
      setSignedIn(false);
      setSystemPhase('anmeldung');
    }
  }, [outroVariant]);

  const requestProtectedAction = (action: () => void, alwaysRequirePin = false) => {
    if (!pinCredential) {
      setPinModalMode('setup');
      setPendingAction(() => action);
      setPinModalOpen(true);
      return;
    }

    if (schoolModeActive || alwaysRequirePin) {
      setPinModalMode('verify');
      setPendingAction(() => action);
      setPinModalOpen(true);
      return;
    }

    action();
  };

  const handleToggleSchoolMode = () => {
    if (!schoolModeActive) {
      if (!pinCredential) {
        setPinModalMode('setup');
        setPendingAction(() => () => setSchoolModeActive(true));
        setPinModalOpen(true);
      } else {
        setSchoolModeActive(true);
      }
    } else {
      requestProtectedAction(() => setSchoolModeActive(false), true);
    }
  };

  const handleRequestChangePin = () => {
    if (!pinCredential) {
      setPinModalMode('setup');
      setPendingAction(null);
      setPinModalOpen(true);
    } else {
      setPinModalMode('change');
      setPendingAction(null);
      setPinModalOpen(true);
    }
  };

  const handlePinConfirm = async (pin: string, newPin?: string): Promise<string | null> => {
    if (pinModalMode === 'setup') {
      if (!newPin || newPin !== pin) {
        return 'Bitte gib zweimal denselben 6-stelligen PIN ein.';
      }
      const cred = await createPinCredential(newPin);
      setPinCredential(cred);
      setPinModalOpen(false);
      if (pendingAction) {
        const fn = pendingAction;
        setPendingAction(null);
        fn();
      }
      return null;
    }

    if (pinModalMode === 'verify') {
      if (!pinCredential) return 'Kein PIN konfiguriert.';
      const ok = await verifyPinCredential(pin, pinCredential);
      if (!ok) {
        return 'PIN nicht korrekt. Bitte erneut versuchen.';
      }
      setPinModalOpen(false);
      if (pendingAction) {
        const fn = pendingAction;
        setPendingAction(null);
        fn();
      }
      return null;
    }

    if (!pinCredential) return 'Kein PIN konfiguriert.';
    if (!newPin) {
      const ok = await verifyPinCredential(pin, pinCredential);
      return ok ? null : 'Aktueller PIN ist nicht korrekt.';
    }
    const cred = await createPinCredential(newPin);
    setPinCredential(cred);
    setPinModalOpen(false);
    return null;
  };

  const handleOpenApp = (app: OsAppItem) => {
    if (app.mainTabTarget === 'workspace') {
      setWorkspaceSection(app.workspaceTarget ?? 'dashboard');
      setActiveTab('workspace');
    } else if (app.mainTabTarget) {
      setActiveTab(app.mainTabTarget);
    }
  };

  const handleToggleFunction = (id: string) => {
    requestProtectedAction(() => {
      setFunctions((prev) =>
        prev.map((fn) =>
          fn.id === id ? { ...fn, allowedInSchoolMode: !fn.allowedInSchoolMode } : fn
        )
      );
    });
  };

  const handleToggleApp = (id: string) => {
    requestProtectedAction(() => {
      setApps((prev) =>
        prev.map((app) =>
          app.id === id ? { ...app, allowedInSchoolMode: !app.allowedInSchoolMode } : app
        )
      );
    });
  };

  const handleAddCustomApp = (
    name: string,
    category: string,
    allowedInSchoolMode: boolean,
    externalUrl?: string,
    onDone?: () => void
  ) => {
    requestProtectedAction(() => {
      const created: OsAppItem = {
        id: `custom-${Date.now()}`,
        name,
        category,
        developer: externalUrl ? 'Web-App' : 'Benutzerdefiniert',
        description: externalUrl
          ? `Installierte Web-Anwendung (${category}).`
          : `Manuell hinzugefügte Anwendung (${category}).`,
        allowedInSchoolMode,
        isCoreLearning: category === 'Lernwerkzeug' || category === 'Fachliteratur',
        accentHex: '#1565A0',
        iconKey: 'globe',
        externalUrl,
      };
      setApps((prev) => [created, ...prev]);
      onDone?.();
    });
  };

  const handleRemoveApp = (id: string) => {
    requestProtectedAction(() => {
      setApps((prev) => prev.filter((a) => a.id !== id));
    });
  };

  const handleSaveDocument = (updated: StudyDocument) => {
    setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  };

  const handleAddDocument = (doc: Omit<StudyDocument, 'id' | 'updatedAt'>): string => {
    const id = `doc-${Date.now()}`;
    const created: StudyDocument = {
      ...doc,
      id,
      updatedAt: 'Gerade eben',
    };
    setDocuments((prev) => [created, ...prev]);
    return id;
  };

  const handleDeleteDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleAddHighlight = (docId: string, text: string, color: HighlightColor) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? {
              ...d,
              updatedAt: 'Gerade eben',
              highlights: [
                ...(d.highlights ?? []),
                { id: `hl-${Date.now()}`, text, color },
              ],
            }
          : d
      )
    );
  };

  const wifiAllowed = functions.find((f) => f.id === 'wifi')?.allowedInSchoolMode ?? true;
  const cameraAllowed = functions.find((f) => f.id === 'camera')?.allowedInSchoolMode ?? true;
  const multitaskingAllowed =
    functions.find((f) => f.id === 'multitasking')?.allowedInSchoolMode ?? true;
  const bluetoothAllowed = functions.find((f) => f.id === 'bluetooth')?.allowedInSchoolMode ?? true;

  const handleSendChatPrompt = async (prompt: string) => {
    const clean = prompt.trim();
    if (!clean || chatLoading) return;
    if (schoolModeActive && !wifiAllowed) {
      setChatError('WLAN/Internet ist im Schulmodus gesperrt. Schalte es unter „Freigaben“ frei.');
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedHistory = [...chatMessages, userMsg];
    setChatMessages(updatedHistory);
    setChatError(null);
    setChatLoading(true);

    const subj = INITIAL_SUBJECTS.find((s) => s.id === aiSubjectId);
    const subjDocs = documents
      .filter((d) => d.subjectId === aiSubjectId)
      .map((d) => `[${KIND_LABELS[d.kind]}: ${d.title}]\n${d.content}`)
      .join('\n\n');

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedHistory.map((m) => ({ role: m.role, text: m.text })),
          contextSubject: subj?.name ?? 'Allgemeines Lernen',
          contextContent: subjDocs,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        const msg = data.error ?? 'Antwort konnte nicht geladen werden.';
        setChatError(msg);
        appendErrorLog('Gemini Tutor', msg);
        return;
      }
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          timestamp: new Date().toLocaleTimeString('de-DE', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch {
      const msg = 'Verbindung zum SchulOrdner AI Server fehlgeschlagen.';
      setChatError(msg);
      appendErrorLog('Gemini Tutor', msg);
    } finally {
      setChatLoading(false);
    }
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {
        appendErrorLog('Vollbild', 'Vollbildmodus vom Browser blockiert.');
      });
    } else {
      void document.exitFullscreen?.();
    }
  };

  const handleExportBackup = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      userProfile,
      apps,
      functions,
      documents,
      planner,
      flashcards,
      tasks,
      timetableImage,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skoolz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = (jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as {
        userProfile?: UserProfile | null;
        apps?: OsAppItem[];
        functions?: OsFunctionToggle[];
        documents?: StudyDocument[];
        planner?: PlannerEntry[];
        flashcards?: FlashcardItem[];
        tasks?: StudyTask[];
        timetableImage?: string | null;
      };
      if (!Array.isArray(parsed.documents) || !Array.isArray(parsed.planner)) {
        return { ok: false, message: 'Ungültige Backup-Datei: Dokumente oder Planer fehlen.' };
      }
      if (parsed.userProfile) setUserProfile(parsed.userProfile);
      if (Array.isArray(parsed.apps)) setApps(parsed.apps);
      if (Array.isArray(parsed.functions)) setFunctions(parsed.functions);
      setDocuments(parsed.documents);
      setPlanner(parsed.planner);
      if (Array.isArray(parsed.flashcards)) setFlashcards(parsed.flashcards);
      if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
      if (parsed.timetableImage !== undefined) {
        handleUpdateTimetableImage(parsed.timetableImage);
      }
      return {
        ok: true,
        message: `Backup wiederhergestellt (${parsed.documents.length} Dokumente, ${parsed.planner.length} Termine).`,
      };
    } catch {
      return { ok: false, message: 'JSON-Datei konnte nicht gelesen werden.' };
    }
  };

  return (
    <div
      className="skoolz-shell min-h-screen transition-colors"
      style={{ filter: brightness < 100 ? `brightness(${brightness}%)` : undefined }}
    >
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (!tutorialCompleted && tab !== 'tutorial') return;
          setActiveTab(tab);
        }}
        schoolModeActive={schoolModeActive}
        onToggleSchoolMode={() => {
          if (!tutorialCompleted) return;
          handleToggleSchoolMode();
        }}
        onOpenControlCenter={() => {
          if (!tutorialCompleted) return;
          setControlCenterOpen(true);
        }}
        onTriggerLogout={handleTriggerLogout}
        userName={userProfile?.displayName}
        tutorialLocked={!tutorialCompleted}
      />

      <main className="pb-12">
        {(activeTab === 'launcher' || activeTab === 'tutorial') && (
          <LauncherView
            schoolModeActive={schoolModeActive}
            pinConfigured={Boolean(pinCredential)}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            apps={apps}
            functions={functions}
            subjects={INITIAL_SUBJECTS}
            planner={planner}
            tasks={tasks}
            flashcards={flashcards}
            timetableImage={timetableImage}
            onUploadTimetableImage={handleUpdateTimetableImage}
            onToggleTask={(id) =>
              setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
            }
            onOpenSubject={(subjId) => {
              setSelectedSubjectId(subjId);
              setWorkspaceSection('folders');
              setActiveTab('workspace');
            }}
            onQuickAiAsk={(prompt) => {
              setWorkspaceSection('learning');
              setLearningTab('ai');
              setActiveTab('workspace');
              void handleSendChatPrompt(prompt);
            }}
            onToggleSchoolMode={handleToggleSchoolMode}
            onOpenApp={handleOpenApp}
            onNavigateTab={(tab, section) => {
              if (section) setWorkspaceSection(section);
              setActiveTab(tab);
            }}
            onOpenControlCenter={() => setControlCenterOpen(true)}
            onRestartTutorial={() => setActiveTab('tutorial')}
            isOnline={isOnline}
          />
        )}

        {activeTab === 'tutorial' && (
          <SkoolzTutorialView
            completedPreviously={tutorialCompleted}
            masterVolume={volume}
            wifiAllowed={wifiAllowed}
            schoolModeActive={schoolModeActive}
            initialAudioMode={preferredAudioMode}
            onAudioModeChange={setPreferredAudioMode}
            onLogError={appendErrorLog}
            onClosePopup={() => setActiveTab('launcher')}
            onComplete={finishTutorial}
          />
        )}

        {activeTab === 'workspace' && (
          <WorkspaceView
            section={workspaceSection}
            onChangeSection={setWorkspaceSection}
            learningTab={learningTab}
            onChangeLearningTab={setLearningTab}
            selectedSubjectId={selectedSubjectId}
            onChangeSelectedSubjectId={setSelectedSubjectId}
            splitScreen={splitScreen}
            onToggleSplitScreen={() => setSplitScreen((s) => !s)}
            subjects={INITIAL_SUBJECTS}
            documents={documents}
            onSaveDocument={handleSaveDocument}
            onAddDocument={handleAddDocument}
            onDeleteDocument={handleDeleteDocument}
            onAddHighlight={handleAddHighlight}
            books={INITIAL_PFLEGIAS_BOOKS}
            planner={planner}
            onTogglePlannerEntry={(id) =>
              setPlanner((prev) =>
                prev.map((p) => (p.id === id ? { ...p, completed: !p.completed } : p))
              )
            }
            onAddPlannerEntry={(entry) =>
              setPlanner((prev) => [
                ...prev,
                { ...entry, id: `plan-${Date.now()}`, completed: false },
              ])
            }
            onDeletePlannerEntry={(id) =>
              setPlanner((prev) => prev.filter((p) => p.id !== id))
            }
            flashcards={flashcards}
            onToggleFlashcardMastered={(id) =>
              setFlashcards((prev) =>
                prev.map((c) => (c.id === id ? { ...c, mastered: !c.mastered } : c))
              )
            }
            onAddFlashcards={(cards) =>
              setFlashcards((prev) => [
                ...prev,
                ...cards.map((c, idx) => ({
                  ...c,
                  id: `fc-${Date.now()}-${idx}`,
                  mastered: false,
                })),
              ])
            }
            onDeleteFlashcard={(id) =>
              setFlashcards((prev) => prev.filter((c) => c.id !== id))
            }
            tasks={tasks}
            onToggleTask={(id) =>
              setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
            }
            onAddTask={(task) =>
              setTasks((prev) => [{ ...task, id: `task-${Date.now()}`, done: false }, ...prev])
            }
            onDeleteTask={(id) =>
              setTasks((prev) => prev.filter((t) => t.id !== id))
            }
            chatMessages={chatMessages}
            chatLoading={chatLoading}
            chatError={chatError}
            aiSubjectId={aiSubjectId}
            onChangeAiSubjectId={setAiSubjectId}
            onSendChatPrompt={handleSendChatPrompt}
            onResetChat={() => {
              setChatMessages([WELCOME_CHAT_MSG]);
              setChatError(null);
            }}
            wifiAllowed={wifiAllowed}
            cameraAllowed={cameraAllowed}
            multitaskingAllowed={multitaskingAllowed}
            schoolModeActive={schoolModeActive}
            onLogError={appendErrorLog}
          />
        )}

        {activeTab === 'permissions' && (
          <PermissionsView
            schoolModeActive={schoolModeActive}
            pinConfigured={Boolean(pinCredential)}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            apps={apps}
            functions={functions}
            onToggleFunction={handleToggleFunction}
            onToggleApp={handleToggleApp}
            onAddApp={handleAddCustomApp}
            onRemoveApp={handleRemoveApp}
            onRequestChangePin={handleRequestChangePin}
            onRequestToggleSchoolMode={handleToggleSchoolMode}
            onRestartTutorial={() => setActiveTab('tutorial')}
            onPlayIntro={() => setSystemPhase('intro')}
            onTriggerLogout={handleTriggerLogout}
            onExportBackup={handleExportBackup}
            onRestoreBackup={handleRestoreBackup}
            errorLogs={errorLogs}
            onClearErrorLogs={() => setErrorLogs([])}
          />
        )}

        {activeTab === 'watch' && (
          <WearWatchView
            schoolModeActive={schoolModeActive}
            bluetoothAllowed={bluetoothAllowed}
            planner={planner}
            flashcards={flashcards}
            watchStickerId={watchStickerId}
            watchStickerNote={watchStickerNote}
            onChangeWatchSticker={setWatchStickerId}
            onChangeWatchStickerNote={setWatchStickerNote}
            onToggleFlashcardMastered={(id) =>
              setFlashcards((prev) =>
                prev.map((c) => (c.id === id ? { ...c, mastered: !c.mastered } : c))
              )
            }
            onToggleSchoolMode={handleToggleSchoolMode}
          />
        )}
      </main>

      <ControlCenterModal
        open={controlCenterOpen}
        onClose={() => setControlCenterOpen(false)}
        schoolModeActive={schoolModeActive}
        onToggleSchoolMode={handleToggleSchoolMode}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        brightness={brightness}
        onChangeBrightness={setBrightness}
        volume={volume}
        onChangeVolume={setVolume}
        splitScreen={splitScreen}
        onToggleSplitScreen={() => setSplitScreen((s) => !s)}
        functions={functions}
        onToggleFunction={handleToggleFunction}
        isOnline={isOnline}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onNavigate={(tab, sec) => {
          if (sec) setWorkspaceSection(sec);
          setActiveTab(tab);
        }}
        onPlayIntro={() => setSystemPhase('intro')}
        onTriggerLogout={handleTriggerLogout}
      />

      <SkoolzLifecycleOverlay
        phase={systemPhase}
        outroVariant={outroVariant}
        userProfile={userProfile}
        pinCredential={pinCredential}
        tutorialCompleted={tutorialCompleted}
        preferredAudioMode={preferredAudioMode}
        doneTasksCount={tasks.filter((t) => t.done).length}
        masteredCardsCount={flashcards.filter((c) => c.mastered).length}
        documentsCount={documents.length}
        onFinishIntro={handleFinishIntro}
        onCompleteSetup={handleCompleteSetup}
        onSignInExisting={handleSignInExisting}
        onResetProfileToSetup={handleResetProfileToSetup}
        onFinishOutro={handleFinishOutro}
      />

      <PinModal
        open={pinModalOpen}
        mode={pinModalMode}
        title={
          pinModalMode === 'setup'
            ? 'Administrator-PIN einrichten'
            : pinModalMode === 'change'
              ? 'Administrator-PIN ändern'
              : 'Schulmodus-Freigabe'
        }
        subtitle={
          pinModalMode === 'setup'
            ? 'Lege vor dem ersten Schulbeginn einen 6-stelligen Administrator-PIN fest, um den Schulmodus zu schützen.'
            : pinModalMode === 'change'
              ? 'Bestätige zuerst deinen aktuellen 6-stelligen PIN und wähle anschließend einen neuen.'
              : 'Gib deinen 6-stelligen Administrator-PIN ein, um diese geschützte Aktion auszuführen.'
        }
        onClose={() => {
          setPinModalOpen(false);
          setPendingAction(null);
        }}
        onConfirmPin={handlePinConfirm}
      />
    </div>
  );
}
