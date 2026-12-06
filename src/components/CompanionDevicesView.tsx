import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bluetooth,
  Camera,
  Check,
  EyeOff,
  FileDown,
  Folder,
  FolderPlus,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Smartphone,
  Trash2,
  Unlock,
  Watch,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  FlashcardItem,
  OsFileItem,
  PairedDeviceInfo,
  PlannerEntry,
  StudyDocument,
  SubjectFolder,
  UserProfile,
  WatchStickerId,
} from '../types/os';

import { buildValidPdfBlob } from '../utils/pdfExport';

interface CompanionDevicesViewProps {
  user: UserProfile;
  preferredFocus?: 'phone' | 'watch';
  schoolModeActive: boolean;
  bluetoothAllowed: boolean;
  phoneDevice: PairedDeviceInfo;
  watchDevice: PairedDeviceInfo;
  subjects: SubjectFolder[];
  documents: StudyDocument[];
  files: OsFileItem[];
  planner: PlannerEntry[];
  flashcards: FlashcardItem[];
  watchStickerId?: WatchStickerId;
  watchStickerNote?: string;
  onToggleBluetoothPair: () => void;
  onOpenPairingModal: () => void;
  onOpenDesignShowcase?: () => void;
  onChangeWatchSticker?: (id: WatchStickerId) => void;
  onChangeWatchStickerNote?: (note: string) => void;
  onToggleFlashcardMastered: (id: string) => void;
  onToggleSchoolMode: () => void;
  onAddFileAndDoc: (file: OsFileItem, doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => void;
  onDeleteFile: (id: string) => void;
  onAddSubject: (subject: Omit<SubjectFolder, 'id'>) => void;
  onAddSpickzettel: (doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => void;
  onDeleteSpickzettel?: (id: string) => void;
}

export const CompanionDevicesView: React.FC<CompanionDevicesViewProps> = ({
  user,
  preferredFocus = 'phone',
  schoolModeActive,
  bluetoothAllowed,
  phoneDevice,
  watchDevice,
  subjects,
  documents,
  files,
  planner,
  flashcards,
  onToggleBluetoothPair,
  onOpenPairingModal,
  onOpenDesignShowcase,
  onToggleFlashcardMastered,
  onToggleSchoolMode,
  onAddFileAndDoc,
  onDeleteFile,
  onAddSubject,
  onAddSpickzettel,
  onDeleteSpickzettel,
}) => {
  // Watch State
  const [watchScreen, setWatchScreen] = useState<'overview' | 'timer' | 'cards' | 'cheat'>(
    'overview'
  );
  const [stealthCamo, setStealthCamo] = useState(false);
  const [cheatIdx, setCheatIdx] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // New Spickzettel State
  const [newCheatTitle, setNewCheatTitle] = useState('');
  const [newCheatText, setNewCheatText] = useState('');
  const [newCheatSubjectId, setNewCheatSubjectId] = useState(subjects[0]?.id ?? '');

  // Phone Companion State
  const [phoneTab, setPhoneTab] = useState<'scan' | 'files' | 'sync'>('scan');
  const [scanTitle, setScanTitle] = useState('');
  const [scanSubjectId, setScanSubjectId] = useState(subjects[0]?.id ?? '');
  const [scanText, setScanText] = useState('');
  const [scanImagePreview, setScanImagePreview] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'folder'>('newest');
  const [newFolderName, setNewFolderName] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState('');

  const phoneReady = phoneDevice.connected && Boolean(phoneDevice.appInstalled);
  const watchReady = watchDevice.connected && Boolean(watchDevice.appInstalled);
  const syncActive = (!schoolModeActive || bluetoothAllowed) && phoneReady;
  const watchSyncActive = (!schoolModeActive || bluetoothAllowed) && watchReady;

  const activeMode: 'phone' | 'watch' = preferredFocus === 'watch' ? 'watch' : 'phone';

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const cheatDocs = useMemo(
    () => documents.filter((d) => d.kind === 'spickzettel'),
    [documents]
  );

  const sortedFiles = useMemo(() => {
    const copy = [...files];
    if (sortBy === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name, 'de'));
    } else if (sortBy === 'folder') {
      copy.sort((a, b) => a.folder.localeCompare(b.folder, 'de'));
    }
    return copy;
  }, [files, sortBy]);

  const nextEntry = planner.find((p) => !p.completed) ?? planner[0];
  const currentCard = flashcards[cardIdx % Math.max(1, flashcards.length)];
  const activeCheat = cheatDocs[cheatIdx % Math.max(1, cheatDocs.length)];

  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');
  const timerProgress = Math.max(0, Math.min(1, timerSeconds / (25 * 60)));
  const ringCircumference = 2 * Math.PI * 52;
  const ringDashOffset = ringCircumference * (1 - timerProgress);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!scanTitle) {
      setScanTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScanImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAsPdf = () => {
    const subj = subjects.find((s) => s.id === scanSubjectId) ?? subjects[0];
    const subjName = subj?.name ?? 'Allgemein';
    const title = scanTitle.trim() || `Phone_Scan_${new Date().toLocaleDateString('de-DE')}`;
    const safeName = `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    const bodyText =
      scanText.trim() ||
      `Handy-Scan "${title}" im Fach ${subjName}. Synchronisiert mit Tablet-Ordner & Dateimanager.`;

    const newItem: OsFileItem = {
      id: `scan-${Date.now()}`,
      name: safeName,
      folder: `SchulOrdner/${subjName}`,
      mimeType: 'application/pdf',
      sizeLabel: scanImagePreview ? '420 KB (PDF)' : '24 KB (PDF)',
      content: bodyText,
      updatedAt: 'Gerade eben',
      subjectId: subj?.id,
    };

    const blob = buildValidPdfBlob(title, `Fach: ${subjName} · Skoolz Phone Scan`, bodyText);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.click();
    URL.revokeObjectURL(url);

    onAddFileAndDoc(newItem, {
      subjectId: subj?.id ?? subjects[0].id,
      title,
      kind: 'arbeitsblatt',
      ceReihe: subj?.ceReihe ?? '2er-Reihe',
      pageRef: 'Phone-PDF',
      content: bodyText,
    });

    setPhoneStatus(`„${safeName}“ als PDF geladen & in „${subjName}“ synchronisiert.`);
    setScanTitle('');
    setScanText('');
    setScanImagePreview(null);
  };

  const triggerSync = () => {
    setSyncing(true);
    window.setTimeout(() => {
      setSyncing(false);
      setPhoneStatus('Tablet & Handy-PDFs vollständig abgeglichen.');
    }, 550);
  };

  const handleCreateSpickzettel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheatTitle.trim() || !newCheatText.trim()) return;
    const subj = subjects.find((s) => s.id === newCheatSubjectId) ?? subjects[0];
    onAddSpickzettel({
      subjectId: subj?.id ?? subjects[0].id,
      title: newCheatTitle.trim(),
      kind: 'spickzettel',
      ceReihe: subj?.ceReihe ?? '2er-Reihe',
      pageRef: 'Watch-Sync',
      content: newCheatText.trim(),
    });
    setNewCheatTitle('');
    setNewCheatText('');
    setWatchScreen('cheat');
    setStealthCamo(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div>
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            {activeMode === 'phone'
              ? 'Skoolz Phone · Einzeln übers Tablet verbinden & App installieren'
              : 'Galaxy Watch · Einzeln übers Tablet verbinden & App installieren'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
            {activeMode === 'phone'
              ? 'Handy-Begleiter (Skoolz Phone)'
              : 'Smartwatch („Jetzt schummeln“) & Spickzettel'}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-zinc-600 dark:text-zinc-300">
            {activeMode === 'phone'
              ? 'Handy mit Tablet verbinden & Phone-App installieren – danach laufen PDF-Scans und CE-Ordner nahtlos.'
              : 'Smartwatch mit Tablet verbinden & Watch-App installieren – mit Fokus-Timer, Lernkarten und Spickzetteln direkt auf der Uhr.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenDesignShowcase && (
            <button
              type="button"
              onClick={onOpenDesignShowcase}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-bold text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <span>10 Geräte-Designs</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPairingModal}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-800"
          >
            <Bluetooth className="h-4 w-4" aria-hidden="true" />
            <span>
              {activeMode === 'phone' ? 'Handy-Kopplung verwalten' : 'Uhr-Kopplung verwalten'}
            </span>
          </button>
        </div>
      </div>

      {/* Active Device Setup Banner */}
      {activeMode === 'phone' ? (
        <div className="liquid-glass mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                phoneReady
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                Smartphone {phoneReady ? '· Bereit' : '· Nicht installiert'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {phoneReady
                  ? `${phoneDevice.deviceName} · App vom Tablet installiert`
                  : 'Handy mit Tablet verbinden & Phone-App installieren'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPairingModal}
            className="shrink-0 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-teal-300"
          >
            {phoneReady ? 'Verwalten' : 'Verbinden'}
          </button>
        </div>
      ) : (
        <div className="liquid-glass flex items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                watchReady
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              <Watch className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                Smartwatch {watchReady ? '· Bereit' : '· Ausstehend'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {watchReady
                  ? `${watchDevice.deviceName} · Watch-App vom Tablet installiert`
                  : 'Uhr mit Tablet verbinden & Watch-App installieren'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPairingModal}
            className="shrink-0 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-teal-300"
          >
            {watchReady ? 'Verwalten' : 'Verbinden'}
          </button>
        </div>
      )}

      {activeMode === 'phone' ? (
        /* ONLY UNDER HANDY: SMARTPHONE COMPANION */
        <div className="mx-auto max-w-2xl">
          <section className="liquid-glass flex flex-col items-center rounded-3xl p-6 ring-1 ring-[var(--sk-accent)]/40 transition">
            <div className="mb-3 flex w-full items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-400">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Skoolz Phone · Begleit-App</span>
              </span>
            <button
              type="button"
              onClick={phoneDevice.appInstalled ? onToggleBluetoothPair : onOpenPairingModal}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                phoneReady
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              <Bluetooth className="h-3 w-3" aria-hidden="true" />
              <span>
                {phoneReady ? 'Gekoppelt' : phoneDevice.appInstalled ? 'Getrennt' : 'Einrichten'}
              </span>
            </button>
          </div>

          {/* Neutral Bezel honoring unified theme CSS variables */}
          <div
            className="flex h-[560px] w-full max-w-[360px] flex-col overflow-hidden rounded-[34px] border-[7px] shadow-xl"
            style={{
              borderColor: 'var(--sk-bezel)',
              backgroundColor: 'var(--sk-canvas)',
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 text-white"
              style={{ backgroundColor: 'var(--sk-accent)' }}
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-bold">Skoolz Phone</div>
                <div className="truncate text-[10px] text-teal-100">{user.email}</div>
              </div>
              <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                {schoolModeActive ? 'Schulmodus' : 'Normal'}
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
              {phoneStatus && (
                <div className="mb-3 rounded-xl border border-emerald-500/30 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {phoneStatus}
                </div>
              )}

              {!syncActive ? (
                <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-5 text-center dark:border-zinc-800 dark:bg-zinc-900">
                  <Smartphone className="h-9 w-9 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  <h2 className="mt-3 text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    {!phoneDevice.appInstalled
                      ? 'Schritt 1: Handy verbinden & App installieren'
                      : 'Handy-Bluetooth pausiert'}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {!phoneDevice.appInstalled
                      ? 'Verbinde das Smartphone per Bluetooth mit dem Tablet und installiere die Begleit-App einmalig.'
                      : 'Aktiviere Bluetooth oder schalte die Freigabe wieder ein, um PDFs & Ordner abzugleichen.'}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenPairingModal}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                  >
                    <Bluetooth className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Handy verbinden &amp; App installieren</span>
                  </button>
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  {phoneTab === 'scan' && (
                <motion.div
                  key="phone-scan"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400">
                    <ScanLine className="h-4 w-4" aria-hidden="true" />
                    <h2 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Dokument scannen &amp; PDF
                    </h2>
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-teal-700/30 bg-zinc-50 p-3 text-center hover:bg-teal-50/40 dark:bg-zinc-800">
                    <Camera className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                    <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300">
                      Foto / Blatt auswählen
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleImagePick}
                      className="hidden"
                    />
                  </label>

                  {scanImagePreview && (
                    <img
                      src={scanImagePreview}
                      alt="Scan Vorschau"
                      className="h-24 w-full rounded-xl object-cover"
                    />
                  )}

                  <input
                    value={scanTitle}
                    onChange={(e) => setScanTitle(e.target.value)}
                    placeholder="Dokumentname (z. B. EKG_Arbeitsblatt)"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />

                  <select
                    value={scanSubjectId}
                    onChange={(e) => setScanSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        Ordner: {s.name}
                      </option>
                    ))}
                  </select>

                  <textarea
                    value={scanText}
                    onChange={(e) => setScanText(e.target.value)}
                    rows={3}
                    placeholder="Notiz zum Scan …"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />

                  <button
                    type="button"
                    onClick={handleSaveAsPdf}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    <span>PDF erzeugen &amp; ins Tablet laden</span>
                  </button>
                </motion.div>
              )}

              {phoneTab === 'files' && (
                <motion.div
                  key="phone-files"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  <div className="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="mb-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Neue CE-Einheit auf Handy anlegen
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        placeholder="z. B. CE 06 · Wundversorgung"
                        className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newFolderName.trim()) return;
                          onAddSubject({
                            name: newFolderName.trim(),
                            ceReihe: '2er-Reihe',
                            color: '#0F766E',
                            teacher: 'Lehrkraft',
                            room: 'R-105',
                          });
                          setPhoneStatus(`Fach „${newFolderName.trim()}“ erstellt.`);
                          setNewFolderName('');
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Neu</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Dateien ({sortedFiles.length})
                    </span>
                    <div className="flex items-center gap-1">
                      <ArrowUpDown className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'newest' | 'name' | 'folder')}
                        className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                      >
                        <option value="newest">Neueste</option>
                        <option value="name">Name</option>
                        <option value="folder">Ordner</option>
                      </select>
                    </div>
                  </div>

                  {sortedFiles.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          {f.name}
                        </div>
                        <div className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                          {f.folder} · {f.sizeLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteFile(f.id)}
                        className="p-1 text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </motion.div>
              )}

              {phoneTab === 'sync' && (
                <motion.div
                  key="phone-sync"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Geräte-Status: {phoneDevice.deviceName}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {phoneDevice.lastSynced}
                  </p>
                  <button
                    type="button"
                    onClick={triggerSync}
                    disabled={syncing}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{syncing ? 'Synchronisiere …' : 'Jetzt mit Tablet syncen'}</span>
                  </button>
                </motion.div>
              )}
                </AnimatePresence>
              )}
            </div>

            <div className="grid grid-cols-3 border-t border-zinc-200 bg-white py-2 dark:border-zinc-800 dark:bg-zinc-900">
              {(
                [
                  { id: 'scan', label: 'Scan/PDF', icon: ScanLine },
                  { id: 'files', label: 'Ordner', icon: Folder },
                  { id: 'sync', label: 'Sync', icon: RefreshCw },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = phoneTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPhoneTab(tab.id)}
                    className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold ${
                      active ? 'text-teal-700 dark:text-teal-400' : 'text-zinc-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          </section>
        </div>
      ) : (
        /* ONLY UNDER UHR: GALAXY WATCH & SPICKZETTEL (NO STICKERS) */
        <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <div className="liquid-glass flex flex-col items-center rounded-3xl p-6 ring-1 ring-[var(--sk-accent)]/40 transition xl:col-span-6">
            <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-200">
                <Watch className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Galaxy Watch Companion</span>
              </span>
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {watchSyncActive
                  ? 'Bluetooth-Sync aktiv'
                  : !watchDevice.appInstalled
                    ? 'Watch-App ausstehend'
                    : 'Bluetooth pausiert'}
              </span>
            </div>

            {/* Neutral Watch Bezel honoring unified theme CSS variables */}
            <div
              className="relative flex h-80 w-80 flex-col items-center justify-between rounded-full border-[10px] p-7 text-white shadow-2xl"
              style={{
                borderColor: 'var(--sk-bezel)',
                backgroundColor: 'var(--sk-watch-face)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (watchScreen === 'cheat') setStealthCamo((s) => !s);
                }}
                title={watchScreen === 'cheat' ? 'Tippen zum Tarnen / Zurück' : undefined}
                className="flex items-center gap-2 rounded-full px-2 py-0.5 text-[11px] font-medium text-zinc-300 font-mono-tabular hover:bg-zinc-900"
              >
                <span>
                  {now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span>·</span>
                <span>{schoolModeActive ? 'Schule' : 'Frei'}</span>
              </button>

              <AnimatePresence mode="wait">
                {!watchSyncActive ? (
                  <motion.div
                    key="watch-locked"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.18 }}
                    className="my-auto px-4 text-center"
                  >
                    <Lock className="mx-auto h-7 w-7 text-teal-400" aria-hidden="true" />
                    <p className="mt-2 text-xs font-bold">
                      {!watchDevice.appInstalled
                        ? 'Schritt 2: Uhr verbinden & App installieren'
                        : 'Watch-Sync pausiert'}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      {!watchDevice.appInstalled
                        ? 'Uhr mit Tablet koppeln & Watch-App übertragen.'
                        : 'Bluetooth oder Freigabe wieder aktivieren.'}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenPairingModal}
                      className="mt-3 rounded-full bg-teal-700 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-teal-600"
                    >
                      Uhr verbinden
                    </button>
                  </motion.div>
                ) : watchScreen === 'overview' || (watchScreen === 'cheat' && stealthCamo) ? (
                  <motion.div
                    key="watch-overview"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.18 }}
                    className="my-auto w-full text-center"
                  >

                    <p className="text-[11px] font-medium text-teal-300">Nächster Termin</p>
                    {nextEntry ? (
                      <>
                        <p className="mt-0.5 truncate text-base font-bold">{nextEntry.subject}</p>
                        <p className="mt-0.5 text-xs text-zinc-300 font-mono-tabular">
                          {nextEntry.day} · {nextEntry.timeRange}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-400">{nextEntry.room}</p>
                      </>
                    ) : (
                      <p className="mt-1 text-sm text-zinc-300">Keine Termine</p>
                    )}

                    <button
                      type="button"
                      onClick={onToggleSchoolMode}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-600"
                    >
                      {schoolModeActive ? (
                        <>
                          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Schulfrei</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Schulbeginn</span>
                        </>
                      )}
                    </button>
                  </motion.div>
                ) : watchScreen === 'timer' ? (
                  <motion.div
                    key="watch-timer"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.18 }}
                    className="my-auto flex flex-col items-center text-center"
                  >
                    <div className="relative flex h-32 w-32 items-center justify-center">
                      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                        <circle
                          cx="60"
                          cy="60"
                          r="52"
                          fill="none"
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="6"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="52"
                          fill="none"
                          stroke="#14b8a6"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringDashOffset}
                          style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <p className="text-[10px] font-medium text-teal-300">Fokus</p>
                        <div className="text-3xl font-bold font-mono-tabular">
                          {mins}:{secs}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTimerRunning((r) => !r)}
                        className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        <span>{timerRunning ? 'Pause' : 'Start'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          setTimerSeconds(25 * 60);
                        }}
                        aria-label="Reset"
                        className="rounded-full bg-zinc-800 p-1.5 text-zinc-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ) : watchScreen === 'cards' ? (
                  <motion.div
                    key="watch-cards"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.18 }}
                    className="my-auto w-full px-2 text-center"
                  >
                    {currentCard ? (
                      <>
                        <p className="truncate text-[11px] text-teal-300">{currentCard.subject}</p>
                        <div className="perspective-stage mt-1.5 w-full">
                          <motion.button
                            type="button"
                            onClick={() => setShowBack((b) => !b)}
                            animate={{ rotateY: showBack ? 180 : 0 }}
                            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                            className="preserve-3d relative min-h-[78px] w-full text-center"
                          >
                            <div className="backface-hidden absolute inset-0 flex items-center justify-center rounded-xl bg-zinc-800/95 p-2.5 text-xs leading-snug text-white ring-1 ring-white/10">
                              <span className="line-clamp-3">{currentCard.front}</span>
                            </div>
                            <div className="backface-hidden rotate-y-180 absolute inset-0 flex items-center justify-center rounded-xl bg-teal-900/90 p-2.5 text-xs leading-snug text-teal-50 ring-1 ring-teal-400/40">
                              <span className="line-clamp-3">{currentCard.back}</span>
                            </div>
                          </motion.button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onToggleFlashcardMastered(currentCard.id);
                              setShowBack(false);
                              setCardIdx((i) => i + 1);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white"
                          >
                            <Check className="h-3 w-3" />
                            <span>Gewusst</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowBack(false);
                              setCardIdx((i) => i + 1);
                            }}
                            className="rounded-full bg-zinc-700 px-3 py-1 text-[11px] font-medium text-zinc-200"
                          >
                            Nächste
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-zinc-400">Keine Karten</p>
                    )}
                  </motion.div>
                ) : (
                  /* RATTE'S "JETZT SCHUMMELN" SPICKZETTEL SCREEN */
                  <motion.div
                    key="watch-cheat"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.18 }}
                    className="my-auto w-full px-1 text-center"
                  >
                    <div className="flex items-center justify-between px-2">
                      <span className="text-[10px] font-bold text-pink-300">
                        Spicker ({cheatDocs.length ? (cheatIdx % cheatDocs.length) + 1 : 0}/{cheatDocs.length})
                      </span>
                      <div className="flex items-center gap-1">
                        {activeCheat && onDeleteSpickzettel && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSpickzettel(activeCheat.id);
                              setCheatIdx(0);
                            }}
                            title="Spickzettel löschen"
                            aria-label="Spickzettel löschen"
                            className="rounded-full bg-zinc-800 p-1 text-zinc-300 hover:text-red-400"
                          >
                            <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setStealthCamo(true)}
                          className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-200 hover:bg-zinc-700"
                        >
                          <EyeOff className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Tarnen</span>
                        </button>
                      </div>
                    </div>

                    {activeCheat ? (
                      <div className="mt-1.5 rounded-2xl bg-zinc-900/95 p-2.5 text-left ring-1 ring-pink-500/30">
                        <p className="truncate text-[11px] font-bold text-pink-300">
                          {activeCheat.title}
                        </p>
                        <p className="mt-1 max-h-24 overflow-y-auto whitespace-pre-wrap text-[10px] leading-relaxed text-zinc-200 font-mono-tabular">
                          {activeCheat.content}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-4 text-xs text-zinc-400">Noch kein Spickzettel angelegt.</p>
                    )}

                    {cheatDocs.length > 1 && (
                      <div className="mt-2 flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCheatIdx((i) => (i - 1 + cheatDocs.length) % cheatDocs.length)}
                          className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[10px] text-zinc-200"
                        >
                          ← Zurück
                        </button>
                        <button
                          type="button"
                          onClick={() => setCheatIdx((i) => (i + 1) % cheatDocs.length)}
                          className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[10px] text-zinc-200"
                        >
                          Weiter →
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Watch Navigation Pills (ohne Sticker) */}
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'overview', label: 'Plan' },
                    { id: 'timer', label: 'Timer' },
                    { id: 'cards', label: 'Karten' },
                    { id: 'cheat', label: 'Spicker' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStealthCamo(false);
                      setWatchScreen(s.id);
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                      watchScreen === s.id && !stealthCamo
                        ? s.id === 'cheat'
                          ? 'bg-pink-600 text-white'
                          : 'bg-white text-zinc-900'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Spickzettel nur unter Uhr */}
          <form
            onSubmit={handleCreateSpickzettel}
            className="liquid-glass space-y-3 rounded-3xl p-6 xl:col-span-6"
          >
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Watch-Spickzettel (nur auf der Uhr)
            </h2>
            <select
              value={newCheatSubjectId}
              onChange={(e) => setNewCheatSubjectId(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newCheatTitle}
              onChange={(e) => setNewCheatTitle(e.target.value)}
              placeholder="Kurztitel (z. B. Normwerte EKG)"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <textarea
              rows={4}
              value={newCheatText}
              onChange={(e) => setNewCheatText(e.target.value)}
              placeholder="Kompakte Formeln / Stichpunkte fürs Handgelenk …"
              className="w-full rounded-xl border border-zinc-200 bg-white p-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auf Uhr speichern</span>
            </button>

            {cheatDocs.length > 0 && (
              <div className="space-y-1.5 border-t border-zinc-200 pt-3 dark:border-zinc-700">
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                  Gespeicherte Watch-Spickzettel ({cheatDocs.length})
                </p>
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {cheatDocs.map((doc, idx) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setCheatIdx(idx);
                          setStealthCamo(false);
                          setWatchScreen('cheat');
                        }}
                        className="min-w-0 flex-1 truncate text-left font-semibold text-zinc-800 hover:text-teal-700 dark:text-zinc-200"
                      >
                        {doc.title}
                      </button>
                      {onDeleteSpickzettel && (
                        <button
                          type="button"
                          onClick={() => onDeleteSpickzettel(doc.id)}
                          aria-label="Spickzettel löschen"
                          className="shrink-0 text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </section>
      )}
    </div>
  );
};
