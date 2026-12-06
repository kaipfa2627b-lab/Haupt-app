import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  BookMarked,
  Calculator,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  Highlighter,
  LayoutDashboard,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Watch,
  X,
} from 'lucide-react';
import type {
  CeReihe,
  DocumentKind,
  FlashcardItem,
  HighlightColor,
  LearningToolTab,
  OsFileItem,
  PflegiasBook,
  PflegiasChapter,
  PlannerEntry,
  StudyDocument,
  StudyTask,
  SubjectFolder,
  WorkspaceSection,
} from '../types/os';
import { buildValidPdfBlob } from '../utils/pdfExport';
import { PflegiasFlipBook } from './PflegiasFlipBook';
import { WorkspaceScannerPanel } from './WorkspaceScannerPanel';
import { WorkspaceSlidesPanel } from './WorkspaceSlidesPanel';

interface WorkspaceViewProps {
  activeSection: WorkspaceSection;
  onChangeSection: (section: WorkspaceSection) => void;
  selectedSubjectId: string;
  onChangeSelectedSubjectId: (id: string) => void;
  subjects: SubjectFolder[];
  documents: StudyDocument[];
  files: OsFileItem[];
  books: PflegiasBook[];
  planner: PlannerEntry[];
  flashcards: FlashcardItem[];
  tasks: StudyTask[];
  schoolModeActive: boolean;
  wifiAllowed: boolean;
  cameraAllowed: boolean;
  multitaskingAllowed: boolean;
  onAddSubject: (subject: Omit<SubjectFolder, 'id'>) => void;
  onSaveDocument: (doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => void;
  onUpdateDocument: (id: string, patch: Partial<StudyDocument>) => void;
  onDeleteDocument: (id: string) => void;
  onAddBook: (book: Omit<PflegiasBook, 'id'>) => string;
  onAddBookChapter: (bookId: string, chapter: Omit<PflegiasChapter, 'id'>) => void;
  onDeleteBook?: (bookId: string) => void;
  onAddFile: (file: OsFileItem) => void;
  onDeleteFile: (id: string) => void;
  onTogglePlanner: (id: string) => void;
  onAddPlannerEntry: (entry: Omit<PlannerEntry, 'id'>) => void;
  onDeletePlannerEntry?: (id: string) => void;
  onToggleFlashcard: (id: string) => void;
  onAddFlashcards: (cards: Array<{ subject: string; front: string; back: string }>) => void;
  onDeleteFlashcard?: (id: string) => void;
  onToggleTask: (id: string) => void;
  onAddTask: (task: Omit<StudyTask, 'id'>) => void;
  onDeleteTask?: (id: string) => void;
  onLogError?: (source: string, message: string) => void;
}

const KIND_LABELS: Record<DocumentKind, string> = {
  notiz: 'Notiz',
  schulbuchseite: 'Schulbuchseite',
  arbeitsblatt: 'Arbeitsblatt',
  email: 'E-Mail',
  praesentation: 'Präsentation',
  spickzettel: 'Spickzettel',
};

const HIGHLIGHT_CLASSES: Record<HighlightColor, string> = {
  gelb: 'bg-amber-200/80 text-zinc-900 rounded px-1',
  mint: 'bg-teal-200/80 text-zinc-900 rounded px-1',
  pink: 'bg-pink-200/80 text-zinc-900 rounded px-1',
};

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  activeSection,
  onChangeSection,
  selectedSubjectId,
  onChangeSelectedSubjectId,
  subjects,
  documents,
  files,
  books,
  planner,
  flashcards,
  tasks,
  schoolModeActive,
  wifiAllowed,
  cameraAllowed,
  multitaskingAllowed,
  onAddSubject,
  onSaveDocument,
  onUpdateDocument,
  onDeleteDocument,
  onAddBook,
  onAddBookChapter,
  onDeleteBook,
  onAddFile,
  onDeleteFile,
  onTogglePlanner,
  onAddPlannerEntry,
  onDeletePlannerEntry,
  onToggleFlashcard,
  onAddFlashcards,
  onDeleteFlashcard,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onLogError,
}) => {
  const onlineBlocked = schoolModeActive && !wifiAllowed;

  // Binder State
  const [kindFilter, setKindFilter] = useState<'alle' | DocumentKind>('alle');
  const [docIndex, setDocIndex] = useState(0);
  const [binderFlipDir, setBinderFlipDir] = useState<1 | -1>(1);
  const [splitMode, setSplitMode] = useState<'none' | 'book' | 'ai'>('none');
  const [splitChapterIdx, setSplitChapterIdx] = useState(0);
  const [newSubjectOpen, setNewSubjectOpen] = useState(false);
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjCe, setNewSubjCe] = useState<CeReihe>('2er-Reihe');
  const [newSubjColor, setNewSubjColor] = useState('#0F766E');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocKind, setNewDocKind] = useState<DocumentKind>('notiz');
  const [newDocBody, setNewDocBody] = useState('');
  const [creatingDoc, setCreatingDoc] = useState(false);
  const [editingDoc, setEditingDoc] = useState(false);
  const [editDocTitle, setEditDocTitle] = useState('');
  const [editDocBody, setEditDocBody] = useState('');
  const [highlightPhrase, setHighlightPhrase] = useState('');
  const [highlightColor, setHighlightColor] = useState<HighlightColor>('gelb');
  const [binderFeedback, setBinderFeedback] = useState<string | null>(null);

  // Dateimanager State
  const [fileSort, setFileSort] = useState<'newest' | 'name' | 'folder'>('newest');
  const [fileQuery, setFileQuery] = useState('');
  const [previewFile, setPreviewFile] = useState<OsFileItem | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  // Planner State
  const [planDay, setPlanDay] = useState('Donnerstag');
  const [planTime, setPlanTime] = useState('08:00–09:30');
  const [planSubj, setPlanSubj] = useState(subjects[0]?.name ?? 'Anatomie & Physiologie');
  const [planRoom, setPlanRoom] = useState('R-204');
  const [planTeacher, setPlanTeacher] = useState(subjects[0]?.teacher ?? 'Fr. Dr. Weber');

  // Learning Tools State
  const [learningTab, setLearningTab] = useState<LearningToolTab>('ai');
  const [chatPrompt, setChatPrompt] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [genCardsLoading, setGenCardsLoading] = useState(false);
  const [flippedCardIds, setFlippedCardIds] = useState<Record<string, boolean>>({});
  const [newCardFront, setNewCardFront] = useState('');
  const [newCardBack, setNewCardBack] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('Montag');

  // Dosis & Taschenrechner State
  const [volumeMl, setVolumeMl] = useState('500');
  const [hours, setHours] = useState('4');
  const [dropFactor, setDropFactor] = useState<15 | 20 | 60>(20);
  const [mgPerKg, setMgPerKg] = useState('15');
  const [weightKg, setWeightKg] = useState('70');
  const [calcExpr, setCalcExpr] = useState('120 * 4');
  const [calcOut, setCalcOut] = useState('480');

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0],
    [subjects, selectedSubjectId]
  );

  const subjectDocs = useMemo(() => {
    const list = documents.filter((d) => d.subjectId === activeSubject?.id);
    if (kindFilter === 'alle') return list;
    return list.filter((d) => d.kind === kindFilter);
  }, [documents, activeSubject, kindFilter]);

  const currentDoc = subjectDocs[docIndex % Math.max(1, subjectDocs.length)] ?? null;

  const matchingBook = useMemo(
    () => books.find((b) => b.subjectId === activeSubject?.id) ?? books[0],
    [books, activeSubject]
  );

  const sortedFiles = useMemo(() => {
    const q = fileQuery.trim().toLowerCase();
    const list = files.filter(
      (f) => !q || f.name.toLowerCase().includes(q) || f.folder.toLowerCase().includes(q)
    );
    if (fileSort === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'de'));
    }
    if (fileSort === 'folder') {
      return [...list].sort((a, b) => a.folder.localeCompare(b.folder, 'de'));
    }
    return list;
  }, [files, fileQuery, fileSort]);

  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !newDocTitle.trim()) return;
    onSaveDocument({
      subjectId: activeSubject.id,
      title: newDocTitle.trim(),
      kind: newDocKind,
      ceReihe: activeSubject.ceReihe,
      pageRef: newDocKind === 'spickzettel' ? 'Watch-Sync' : 'Seite 1',
      content: newDocBody.trim() || 'Neue Lernnotiz im Schulordner.',
    });
    setNewDocTitle('');
    setNewDocBody('');
    setCreatingDoc(false);
    setDocIndex(subjectDocs.length);
    setBinderFeedback(
      newDocKind === 'spickzettel'
        ? 'Spickzettel gespeichert & mit der Smartwatch synchronisiert!'
        : 'Neues Blatt im Schulordner abgeheftet.'
    );
  };

  const handleAddHighlight = () => {
    if (!currentDoc || !highlightPhrase.trim()) return;
    const prev = currentDoc.highlights ?? [];
    onUpdateDocument(currentDoc.id, {
      highlights: [
        ...prev,
        { id: `hl-${Date.now()}`, phrase: highlightPhrase.trim(), color: highlightColor },
      ],
    });
    setHighlightPhrase('');
  };

  const renderHighlightedContent = (doc: StudyDocument) => {
    const hls = doc.highlights ?? [];
    if (hls.length === 0) {
      return <span>{doc.content}</span>;
    }
    const parts = doc.content.split(
      new RegExp(`(${hls.map((h) => h.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
    );
    return (
      <>
        {parts.map((part, idx) => {
          const match = hls.find((h) => h.phrase.toLowerCase() === part.toLowerCase());
          if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
          return (
            <mark key={idx} className={HIGHLIGHT_CLASSES[match.color]}>
              {part}
            </mark>
          );
        })}
      </>
    );
  };

  const handleLocalFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content =
        typeof reader.result === 'string'
          ? reader.result.slice(0, 1200)
          : `Hochgeladene Datei (${file.name})`;
      onAddFile({
        id: `up-${Date.now()}`,
        name: file.name,
        folder: `SchulOrdner/${activeSubject?.name ?? 'Allgemein'}`,
        mimeType: file.type || 'application/octet-stream',
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        content,
        updatedAt: 'Gerade eben',
        subjectId: activeSubject?.id,
      });
    };
    if (file.type.startsWith('text/')) {
      reader.readAsText(file);
    } else {
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleDownloadFile = (f: OsFileItem) => {
    const isPdf = f.mimeType === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    const blob = isPdf
      ? buildValidPdfBlob(f.name.replace(/\.pdf$/i, ''), f.folder, f.content)
      : new Blob([f.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = chatPrompt.trim();
    if (!msg || chatLoading) return;
    if (onlineBlocked) {
      setChatHistory((prev) => [
        ...prev,
        { role: 'user', text: msg },
        { role: 'ai', text: 'WLAN ist im Schulmodus unter Freigaben deaktiviert.' },
      ]);
      setChatPrompt('');
      return;
    }

    setChatHistory((prev) => [...prev, { role: 'user', text: msg }]);
    setChatPrompt('');
    setChatLoading(true);

    try {
      const contextDocs = subjectDocs.map((d) => `${d.title}: ${d.content}`).join('\n\n');
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: activeSubject?.name ?? 'Pflege & Schule',
          message: msg,
          contextDocs,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        const errText = data.error ?? 'Keine KI-Antwort erhalten.';
        setChatHistory((prev) => [...prev, { role: 'ai', text: errText }]);
        onLogError?.('KI-Tutor', errText);
      } else {
        setChatHistory((prev) => [...prev, { role: 'ai', text: data.reply as string }]);
      }
    } catch {
      const errText = 'Verbindung zum Gemini KI-Tutor fehlgeschlagen.';
      setChatHistory((prev) => [...prev, { role: 'ai', text: errText }]);
      onLogError?.('KI-Tutor', errText);
    } finally {
      setChatLoading(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (genCardsLoading || onlineBlocked) return;
    setGenCardsLoading(true);
    try {
      const notes = subjectDocs.map((d) => `${d.title}: ${d.content}`).join('\n');
      const res = await fetch('/api/gemini/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: activeSubject?.name ?? 'Allgemein',
          notes,
        }),
      });
      const data = (await res.json()) as {
        cards?: Array<{ front: string; back: string }>;
        error?: string;
      };
      if (res.ok && data.cards?.length) {
        onAddFlashcards(
          data.cards.map((c) => ({
            subject: activeSubject?.name ?? 'Allgemein',
            front: c.front,
            back: c.back,
          }))
        );
      } else if (data.error) {
        onLogError?.('Lernkarten-KI', data.error);
      }
    } catch {
      onLogError?.('Lernkarten-KI', 'Lernkarten-Generierung fehlgeschlagen.');
    } finally {
      setGenCardsLoading(false);
    }
  };

  const evalCalculator = () => {
    try {
      const sanitized = calcExpr.replace(/[^0-9+\-*/().\s]/g, '');
      if (!sanitized.trim()) return;
      const fn = new Function(`"use strict"; return (${sanitized});`);
      const res = fn() as number;
      setCalcOut(Number.isFinite(res) ? String(Number(res.toFixed(4))) : 'Fehler');
    } catch {
      setCalcOut('Ungültig');
    }
  };

  const mlVal = Math.max(0, Number(volumeMl) || 0);
  const hVal = Math.max(0.1, Number(hours) || 1);
  const mlPerHour = Math.round((mlVal / hVal) * 10) / 10;
  const dropsPerMin = Math.round(((mlVal * dropFactor) / (hVal * 60)) * 10) / 10;
  const totalMg = Math.round((Number(mgPerKg) || 0) * (Number(weightKg) || 0) * 10) / 10;

  const sections: Array<{
    id: WorkspaceSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'Übersicht', icon: LayoutDashboard },
    { id: 'folders', label: 'CE-Schulordner', icon: FolderKanban },
    { id: 'files', label: 'Dateimanager', icon: FolderOpen },
    { id: 'pflegias', label: 'Pflegias Bücher', icon: BookMarked },
    { id: 'planner', label: 'Schulplaner', icon: CalendarDays },
    { id: 'learning', label: 'KI, Scan & PPTX', icon: Sparkles },
    { id: 'calculator', label: 'Dosis & Rechner', icon: Calculator },
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
      {/* Workspace Section Bar */}
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-2">
        <div className="flex flex-wrap items-center gap-1">
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onChangeSection(sec.id)}
                className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-white'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-sec-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-teal-700 shadow-xs"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">{sec.label}</span>
              </button>
            );
          })}
        </div>

        <span className="px-2 text-xs font-medium text-zinc-500 font-mono-tabular dark:text-zinc-400">
          {documents.length} Dokumente · {books.length} Bücher · {files.length} Dateien
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 8, scale: 0.994 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.994 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
      {/* 1. OVERVIEW DASHBOARD */}
      {activeSection === 'dashboard' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="liquid-glass rounded-3xl p-6">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">CE-System</p>
            <h2 className="mt-1 text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
              {subjects.length} Fächer · {documents.length} Blätter
            </h2>
            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">
              Klassische Ringordner-Logik mit 2er- bis 5er-Reihe, Textmarker und Spickzettel-Sync zur Watch.
            </p>
            <button
              type="button"
              onClick={() => onChangeSection('folders')}
              className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              Schulordner öffnen →
            </button>
          </div>

          <div className="liquid-glass rounded-3xl p-6">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">Dateien &amp; Scans</p>
            <h2 className="mt-1 text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
              {files.length} gespeicherte Dateien
            </h2>
            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">
              Alle Handy-PDF-Scans, Textdateien und Präsentationen zentral verwalten und exportieren.
            </p>
            <button
              type="button"
              onClick={() => onChangeSection('files')}
              className="mt-4 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              Zum Dateimanager →
            </button>
          </div>

          <div className="liquid-glass rounded-3xl p-6">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">KI-Lernstudio</p>
            <h2 className="mt-1 text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
              Tutor, Scanner &amp; .pptx
            </h2>
            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">
              Arbeitsblätter abfotografieren, Präsentationen erzeugen oder Lernkarten generieren.
            </p>
            <button
              type="button"
              onClick={() => onChangeSection('learning')}
              className="mt-4 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              KI-Werkzeuge starten →
            </button>
          </div>
        </div>
      )}

      {/* 2. CLASSIC BINDER FOLDERS + SPLITSCREEN */}
      {activeSection === 'folders' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Divider Spine (CE-System Register) */}
          <aside className="liquid-glass rounded-3xl p-4 lg:col-span-3">
            <div className="flex items-center justify-between border-b border-zinc-200/80 pb-3 dark:border-zinc-700">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">CE-Register</h2>
              <button
                type="button"
                onClick={() => setNewSubjectOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1 text-[11px] font-bold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <FolderPlus className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Fach</span>
              </button>
            </div>

            {newSubjectOpen && (
              <div className="mt-3 space-y-2 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
                <input
                  type="text"
                  value={newSubjName}
                  onChange={(e) => setNewSubjName(e.target.value)}
                  placeholder="Neue CE-Einheit (z. B. CE 06) …"
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <select
                  value={newSubjCe}
                  onChange={(e) => setNewSubjCe(e.target.value as CeReihe)}
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <option value="2er-Reihe">2er-Reihe</option>
                  <option value="3er-Reihe">3er-Reihe</option>
                  <option value="4er-Reihe">4er-Reihe</option>
                  <option value="5er-Reihe">5er-Reihe</option>
                </select>
                <div className="flex items-center justify-between px-0.5 py-1">
                  <span className="text-[11px] font-semibold text-zinc-500">Registerfarbe</span>
                  <div className="flex gap-1.5">
                    {['#0F766E', '#0284C7', '#15803D', '#7C3AED', '#D97706'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setNewSubjColor(col)}
                        aria-label={`Farbe ${col}`}
                        className={`h-4 w-4 rounded-full ${
                          newSubjColor === col ? 'ring-2 ring-zinc-900 ring-offset-1 dark:ring-white' : ''
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubjName.trim()) return;
                    onAddSubject({
                      name: newSubjName.trim(),
                      ceReihe: newSubjCe,
                      color: newSubjColor,
                      teacher: 'Lehrkraft',
                      room: 'R-100',
                    });
                    setNewSubjName('');
                    setNewSubjectOpen(false);
                  }}
                  className="w-full rounded-lg bg-teal-700 py-1.5 text-xs font-bold text-white"
                >
                  Fach anlegen
                </button>
              </div>
            )}

            <div className="mt-3 space-y-2">
              {subjects.map((subj) => {
                const selected = subj.id === activeSubject?.id;
                const count = documents.filter((d) => d.subjectId === subj.id).length;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => {
                      onChangeSelectedSubjectId(subj.id);
                      setDocIndex(0);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition ${
                      selected
                        ? 'border-teal-700 bg-teal-50/80 dark:border-teal-400 dark:bg-teal-950/30'
                        : 'border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-6 w-2 shrink-0 rounded-sm"
                        style={{ backgroundColor: subj.color }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          {subj.name}
                        </p>
                        <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {subj.ceReihe}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-zinc-500 font-mono-tabular dark:text-zinc-400">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Physical Binder Paper & Splitscreen */}
          <div className={splitMode === 'none' ? 'lg:col-span-9' : 'lg:col-span-5'}>
            <div className="liquid-glass overflow-hidden rounded-3xl">
              {/* Top Binder Controls & Digital Register */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 px-5 py-3.5 dark:border-zinc-700">
                <div className="flex flex-wrap items-center gap-1">
                  {(['alle', 'notiz', 'schulbuchseite', 'arbeitsblatt', 'spickzettel', 'praesentation'] as const).map(
                    (k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setKindFilter(k);
                          setDocIndex(0);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          kindFilter === k
                            ? 'bg-teal-700 text-white'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                        }`}
                      >
                        {k === 'alle' ? 'Alle' : KIND_LABELS[k]}
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {multitaskingAllowed && (
                    <button
                      type="button"
                      onClick={() =>
                        setSplitMode((m) => (m === 'none' ? 'book' : m === 'book' ? 'ai' : 'none'))
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                        splitMode !== 'none'
                          ? 'border-teal-700 bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                          : 'border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {splitMode === 'none'
                          ? 'Splitscreen'
                          : splitMode === 'book'
                            ? 'Buch → KI'
                            : 'Schließen'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setCreatingDoc((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Neues Blatt</span>
                  </button>
                </div>
              </div>

              {binderFeedback && (
                <div className="flex items-center justify-between bg-emerald-50 px-5 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <span>{binderFeedback}</span>
                  <button type="button" onClick={() => setBinderFeedback(null)}>
                    ×
                  </button>
                </div>
              )}

              {creatingDoc && (
                <form
                  onSubmit={handleCreateDoc}
                  className="space-y-3 border-b border-zinc-200 bg-zinc-50/90 p-5 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={newDocTitle}
                      onChange={(e) => setNewDocTitle(e.target.value)}
                      placeholder="Titel des Blatts / Spickzettels …"
                      className="sm:col-span-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    />
                    <select
                      value={newDocKind}
                      onChange={(e) => setNewDocKind(e.target.value as DocumentKind)}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    >
                      <option value="notiz">Notiz</option>
                      <option value="spickzettel">Spickzettel (Watch-Sync)</option>
                      <option value="schulbuchseite">Schulbuchseite</option>
                      <option value="arbeitsblatt">Arbeitsblatt</option>
                      <option value="email">E-Mail</option>
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    value={newDocBody}
                    onChange={(e) => setNewDocBody(e.target.value)}
                    placeholder="Inhalt eingeben …"
                    className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreatingDoc(false)}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      Abbrechen
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Abheften
                    </button>
                  </div>
                </form>
              )}

              {/* Binder Ring Spine + Flipped Paper Page */}
              <div className="flex min-h-[420px]">
                <div className="binder-spine-texture hidden w-12 shrink-0 flex-col items-center justify-around py-10 sm:flex">
                  <div className="binder-ring" />
                  <div className="binder-ring" />
                  <div className="binder-ring" />
                  <div className="binder-ring" />
                </div>

                <div className="flex-1 bg-white p-6 perspective-stage dark:bg-zinc-900/95">
                  {!currentDoc ? (
                    <div className="flex h-full flex-col items-center justify-center py-14 text-center text-xs text-zinc-500 dark:text-zinc-400">
                      <FileText className="mb-2 h-8 w-8 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
                      <p>In diesem Register sind noch keine Blätter abgeheftet.</p>
                    </div>
                  ) : (
                    <AnimatePresence mode="wait" custom={binderFlipDir}>
                      <motion.div
                        key={currentDoc.id}
                        custom={binderFlipDir}
                        initial={{
                          opacity: 0.25,
                          rotateY: binderFlipDir >= 0 ? 18 : -18,
                          scale: 0.985,
                        }}
                        animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                        exit={{
                          opacity: 0.2,
                          rotateY: binderFlipDir >= 0 ? -18 : 18,
                          scale: 0.985,
                        }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
                        className="space-y-4"
                      >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-3 dark:border-zinc-800">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                            {KIND_LABELS[currentDoc.kind]} · {currentDoc.ceReihe} · {currentDoc.pageRef}
                          </p>
                          <h3 className="mt-0.5 text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                            {currentDoc.title}
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={subjectDocs.length <= 1}
                            onClick={() => {
                              setEditingDoc(false);
                              setBinderFlipDir(-1);
                              setDocIndex(
                                (i) => (i - 1 + subjectDocs.length) % Math.max(1, subjectDocs.length)
                              );
                            }}
                            aria-label="Vorherige Seite"
                            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <span className="px-1.5 text-xs font-semibold text-zinc-500 font-mono-tabular dark:text-zinc-400">
                            {(docIndex % subjectDocs.length) + 1}/{subjectDocs.length}
                          </span>
                          <button
                            type="button"
                            disabled={subjectDocs.length <= 1}
                            onClick={() => {
                              setEditingDoc(false);
                              setBinderFlipDir(1);
                              setDocIndex((i) => (i + 1) % Math.max(1, subjectDocs.length));
                            }}
                            aria-label="Nächste Seite"
                            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (editingDoc) {
                                setEditingDoc(false);
                              } else {
                                setEditDocTitle(currentDoc.title);
                                setEditDocBody(currentDoc.content);
                                setEditingDoc(true);
                              }
                            }}
                            title="Blatt bearbeiten"
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                            <span>{editingDoc ? 'Fertig' : 'Bearbeiten'}</span>
                          </button>
                          {currentDoc.kind !== 'spickzettel' && (
                            <button
                              type="button"
                              onClick={() => {
                                onSaveDocument({
                                  subjectId: currentDoc.subjectId,
                                  title: `Spicker: ${currentDoc.title}`,
                                  kind: 'spickzettel',
                                  ceReihe: currentDoc.ceReihe,
                                  pageRef: 'Watch-Sync',
                                  content: currentDoc.content.slice(0, 320),
                                });
                                setBinderFeedback(
                                  'Kopie als Spickzettel an die Galaxy Watch gesendet!'
                                );
                              }}
                              title="Als Spicker an die Uhr senden"
                              className="inline-flex items-center gap-1 rounded-lg border border-pink-200 bg-pink-50 px-2 py-1.5 text-[11px] font-bold text-pink-700 hover:bg-pink-100 dark:border-pink-900/40 dark:bg-pink-950/30 dark:text-pink-300"
                            >
                              <Watch className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Spicker</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const blob = new Blob([`${currentDoc.title}\n\n${currentDoc.content}`], {
                                type: 'text/plain;charset=utf-8',
                              });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `${currentDoc.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            aria-label="Als TXT exportieren"
                            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDoc(false);
                              onDeleteDocument(currentDoc.id);
                            }}
                            aria-label="Blatt löschen"
                            className="rounded-lg p-1.5 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {editingDoc ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!editDocTitle.trim()) return;
                            onUpdateDocument(currentDoc.id, {
                              title: editDocTitle.trim(),
                              content: editDocBody,
                            });
                            setEditingDoc(false);
                            setBinderFeedback('Änderungen am Blatt gespeichert.');
                          }}
                          className="space-y-3"
                        >
                          <input
                            type="text"
                            value={editDocTitle}
                            onChange={(e) => setEditDocTitle(e.target.value)}
                            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                          />
                          <textarea
                            rows={7}
                            value={editDocBody}
                            onChange={(e) => setEditDocBody(e.target.value)}
                            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingDoc(false)}
                              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-500"
                            >
                              Abbrechen
                            </button>
                            <button
                              type="submit"
                              className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-bold text-white"
                            >
                              Speichern
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="min-h-[190px] whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                          {renderHighlightedContent(currentDoc)}
                        </div>
                      )}

                      {Boolean(currentDoc.highlights?.length) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {currentDoc.highlights?.map((hl) => (
                            <span
                              key={hl.id}
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${HIGHLIGHT_CLASSES[hl.color]}`}
                            >
                              <span>{hl.phrase}</span>
                              <button
                                type="button"
                                aria-label={`Markierung ${hl.phrase} entfernen`}
                                onClick={() =>
                                  onUpdateDocument(currentDoc.id, {
                                    highlights: (currentDoc.highlights ?? []).filter(
                                      (item) => item.id !== hl.id
                                    ),
                                  })
                                }
                                className="ml-0.5 text-zinc-700 hover:text-red-700"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Textmarker Bar */}
                      <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                        <Highlighter className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                        <input
                          type="text"
                          value={highlightPhrase}
                          onChange={(e) => setHighlightPhrase(e.target.value)}
                          placeholder="Wort oder Wert markieren …"
                          className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                        />
                        {(['gelb', 'mint', 'pink'] as const).map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setHighlightColor(col)}
                            className={`rounded-md px-2 py-1 text-[11px] font-bold capitalize ${
                              highlightColor === col ? 'ring-2 ring-teal-700' : ''
                            } ${HIGHLIGHT_CLASSES[col]}`}
                          >
                            {col}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={handleAddHighlight}
                          className="rounded-lg bg-zinc-900 px-3 py-1 text-xs font-semibold text-white dark:bg-zinc-700"
                        >
                          Markieren
                        </button>
                      </div>
                      </motion.div>
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Splitscreen Side Panel */}
          {splitMode !== 'none' && (
            <div className="liquid-glass rounded-3xl p-5 perspective-stage lg:col-span-4">
              {splitMode === 'book' && matchingBook ? (
                <div className="flex h-full flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-700">
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={matchingBook.coverSrc}
                          alt={matchingBook.title}
                          className="h-14 w-11 shrink-0 rounded-lg object-cover shadow-xs"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-teal-700 dark:text-teal-400">
                            Pflegias Splitscreen
                          </p>
                          <p className="truncate text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                            {matchingBook.title}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeSection('pflegias')}
                        className="shrink-0 text-[11px] font-bold text-teal-700 hover:underline dark:text-teal-400"
                      >
                        Groß →
                      </button>
                    </div>

                    {(() => {
                      const ch =
                        matchingBook.chapters[splitChapterIdx % matchingBook.chapters.length] ??
                        matchingBook.chapters[0];
                      if (!ch) return null;
                      return (
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={ch.id}
                            initial={{ opacity: 0, rotateY: 16 }}
                            animate={{ opacity: 1, rotateY: 0 }}
                            exit={{ opacity: 0, rotateY: -16 }}
                            transition={{ duration: 0.24 }}
                            style={{ transformOrigin: 'left center' }}
                            className="mt-3 rounded-2xl border border-zinc-200 bg-white p-4 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                          >
                            <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                              {ch.pages} · Seite{' '}
                              {(splitChapterIdx % matchingBook.chapters.length) + 1}/
                              {matchingBook.chapters.length}
                            </p>
                            <p className="mt-0.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                              {ch.title}
                            </p>
                            <p className="mt-2 max-h-[250px] overflow-y-auto whitespace-pre-wrap leading-relaxed text-zinc-600 dark:text-zinc-300">
                              {ch.studyContent}
                            </p>
                          </motion.div>
                        </AnimatePresence>
                      );
                    })()}
                  </div>

                  {matchingBook.chapters.length > 1 && (
                    <div className="flex items-center justify-between border-t border-zinc-200 pt-2.5 dark:border-zinc-700">
                      <button
                        type="button"
                        onClick={() =>
                          setSplitChapterIdx(
                            (i) =>
                              (i - 1 + matchingBook.chapters.length) %
                              matchingBook.chapters.length
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Zurück</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSplitChapterIdx((i) => (i + 1) % matchingBook.chapters.length)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1 text-xs font-bold text-white"
                      >
                        <span>Umblättern</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full flex-col justify-between space-y-3">
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    KI-Tutor neben dem Ordner
                  </p>
                  <div className="max-h-[280px] flex-1 space-y-2 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-3 text-xs dark:border-zinc-700 dark:bg-zinc-900">
                    {chatHistory.length === 0 ? (
                      <p className="text-zinc-500 dark:text-zinc-400">
                        Stelle direkt eine Rückfrage zum aktuellen Blatt links.
                      </p>
                    ) : (
                      chatHistory.map((m, i) => (
                        <div
                          key={i}
                          className={`rounded-xl p-2.5 ${
                            m.role === 'user'
                              ? 'bg-teal-700 text-white'
                              : 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                          }`}
                        >
                          {m.text}
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleAskTutor} className="flex gap-2">
                    <input
                      type="text"
                      value={chatPrompt}
                      onChange={(e) => setChatPrompt(e.target.value)}
                      placeholder="Frage zum Blatt …"
                      className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading}
                      className="rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white"
                    >
                      {chatLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : '→'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. DATEIMANAGER */}
      {activeSection === 'files' && (
        <div className="liquid-glass rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/80 pb-4 dark:border-zinc-700">
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Dateimanager &amp; Synchronisierte Scans
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Alle PDF-Scans vom Handy, Notizen und lokalen Uploads durchsuchen, sortieren &amp; herunterladen
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={uploadInputRef}
                type="file"
                onChange={handleLocalFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Datei hochladen</span>
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={fileQuery}
              onChange={(e) => setFileQuery(e.target.value)}
              placeholder="Dateiname oder Ordner filtern …"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-900 sm:w-72 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <select
                value={fileSort}
                onChange={(e) => setFileSort(e.target.value as 'newest' | 'name' | 'folder')}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value="newest">Neueste zuerst</option>
                <option value="name">Name (A–Z)</option>
                <option value="folder">Nach Fachordner</option>
              </select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {sortedFiles.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {f.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {f.folder} · {f.sizeLabel} · {f.updatedAt}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewFile(f)}
                    aria-label="Vorschau öffnen"
                    className="rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadFile(f)}
                    aria-label="Datei herunterladen"
                    className="rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFile(f.id)}
                    aria-label="Datei löschen"
                    className="rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:text-red-600 dark:border-zinc-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {previewFile && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-sm"
              onClick={() => setPreviewFile(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="liquid-glass w-full max-w-lg space-y-4 rounded-3xl p-6 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 border-b border-zinc-200 pb-3 dark:border-zinc-700">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                      {previewFile.name}
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {previewFile.folder} · {previewFile.sizeLabel} · {previewFile.updatedAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewFile(null)}
                    aria-label="Schließen"
                    className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {previewFile.content.startsWith('data:image/') ? (
                  <img
                    src={previewFile.content}
                    alt={previewFile.name}
                    className="max-h-72 w-full rounded-2xl object-contain"
                  />
                ) : (
                  <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-zinc-200 bg-white p-4 text-xs leading-relaxed text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                    {previewFile.content}
                  </pre>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadFile(previewFile)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Herunterladen</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. PFLEGIAS DIGITALES 3D-FLIPBOOK */}
      {activeSection === 'pflegias' && (
        <PflegiasFlipBook
          books={books}
          subjects={subjects}
          onSaveDocument={onSaveDocument}
          onAddBook={onAddBook}
          onAddBookChapter={onAddBookChapter}
          onDeleteBook={onDeleteBook}
        />
      )}

      {/* 5. SCHULPLANER */}
      {activeSection === 'planner' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="liquid-glass rounded-3xl p-6 lg:col-span-4">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Stunde hinzufügen
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!planSubj.trim()) return;
                const matchedSubj = subjects.find(
                  (s) => s.name.toLowerCase() === planSubj.trim().toLowerCase()
                );
                onAddPlannerEntry({
                  day: planDay,
                  timeRange: planTime,
                  subject: planSubj.trim(),
                  room: planRoom.trim() || 'R-100',
                  teacher: planTeacher.trim() || matchedSubj?.teacher || 'Lehrkraft',
                  ceReihe: matchedSubj?.ceReihe ?? '2er-Reihe',
                  completed: false,
                });
              }}
              className="mt-4 space-y-3"
            >
              <select
                value={planDay}
                onChange={(e) => setPlanDay(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                {['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={planTime}
                onChange={(e) => setPlanTime(e.target.value)}
                placeholder="z. B. 08:00–09:30"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <input
                type="text"
                value={planSubj}
                onChange={(e) => setPlanSubj(e.target.value)}
                placeholder="CE-Einheit (z. B. CE 05 · Pflegeprozess)"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={planRoom}
                  onChange={(e) => setPlanRoom(e.target.value)}
                  placeholder="Raum"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <input
                  type="text"
                  value={planTeacher}
                  onChange={(e) => setPlanTeacher(e.target.value)}
                  placeholder="Lehrkraft"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Eintragen &amp; an Watch senden</span>
              </button>
            </form>
          </div>

          <div className="liquid-glass rounded-3xl p-6 lg:col-span-8">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Wochenplan (Synchronisiert mit Smartwatch)
            </h2>
            <div className="mt-4 space-y-2.5">
              {planner.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <button
                    type="button"
                    onClick={() => onTogglePlanner(entry.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        entry.completed ? 'text-emerald-600' : 'text-zinc-300 dark:text-zinc-600'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-bold ${
                          entry.completed
                            ? 'text-zinc-400 line-through'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {entry.subject}
                      </p>
                      <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {entry.day} · {entry.room} · {entry.teacher}
                      </p>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-bold text-teal-700 font-mono-tabular dark:text-teal-400">
                      {entry.timeRange}
                    </span>
                    {onDeletePlannerEntry && (
                      <button
                        type="button"
                        onClick={() => onDeletePlannerEntry(entry.id)}
                        aria-label="Termin löschen"
                        className="rounded-lg p-1 text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. KI-TUTOR, SCANNER, SLIDES, LERNKARTEN & AUFGABEN */}
      {activeSection === 'learning' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'ai', label: 'Gemini KI-Tutor' },
                { id: 'scanner', label: 'Buch-/Arbeitsblatt-Scanner' },
                { id: 'slides', label: 'PowerPoint (.pptx)' },
                { id: 'cards', label: 'Lernkarten' },
                { id: 'tasks', label: 'Aufgaben' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLearningTab(t.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  learningTab === t.id
                    ? 'bg-teal-700 text-white'
                    : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {learningTab === 'ai' && (
            <div className="liquid-glass rounded-3xl p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Gemini Lernassistent · {activeSubject?.name}
                </h2>
                <select
                  value={activeSubject?.id}
                  onChange={(e) => onChangeSelectedSubjectId(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      Kontext: {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-72 space-y-3 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
                {chatHistory.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Frage Gemini zu deinen Notizen aus „{activeSubject?.name}“, lass dir Prüfungsthemen zusammenfassen oder Medizinbegriffe erklären.
                  </p>
                ) : (
                  chatHistory.map((m, idx) => (
                    <div
                      key={idx}
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'ml-auto bg-teal-700 text-white'
                          : 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAskTutor} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={chatPrompt}
                  onChange={(e) => setChatPrompt(e.target.value)}
                  placeholder="Lernfrage eingeben …"
                  className="flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  disabled={chatLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {chatLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Senden</span>
                </button>
              </form>
            </div>
          )}

          {learningTab === 'scanner' && (
            <WorkspaceScannerPanel
              subjects={subjects}
              books={books}
              selectedSubjectId={activeSubject?.id ?? ''}
              onChangeSubjectId={onChangeSelectedSubjectId}
              onlineBlocked={onlineBlocked}
              cameraAllowed={cameraAllowed}
              onSaveScannedDoc={onSaveDocument}
              onLogError={onLogError}
            />
          )}

          {learningTab === 'slides' && (
            <WorkspaceSlidesPanel
              subjects={subjects}
              documents={documents}
              selectedSubjectId={activeSubject?.id ?? ''}
              onChangeSubjectId={onChangeSelectedSubjectId}
              onlineBlocked={onlineBlocked}
              onSavePresentationDoc={onSaveDocument}
              onLogError={onLogError}
            />
          )}

          {learningTab === 'cards' && (
            <div className="liquid-glass space-y-4 rounded-3xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Lernkarten ({flashcards.filter((c) => c.mastered).length}/{flashcards.length}{' '}
                  gewusst)
                </h2>
                <button
                  type="button"
                  disabled={genCardsLoading || onlineBlocked}
                  onClick={handleGenerateFlashcards}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {genCardsLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>4 neue KI-Karten erstellen</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCardFront.trim() || !newCardBack.trim()) return;
                  onAddFlashcards([
                    {
                      subject: activeSubject?.name ?? 'Allgemein',
                      front: newCardFront.trim(),
                      back: newCardBack.trim(),
                    },
                  ]);
                  setNewCardFront('');
                  setNewCardBack('');
                }}
                className="grid grid-cols-1 gap-2 rounded-2xl border border-zinc-200 bg-white p-3 sm:grid-cols-5 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <input
                  type="text"
                  value={newCardFront}
                  onChange={(e) => setNewCardFront(e.target.value)}
                  placeholder="Vorderseite (Frage / Begriff) …"
                  className="sm:col-span-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <input
                  type="text"
                  value={newCardBack}
                  onChange={(e) => setNewCardBack(e.target.value)}
                  placeholder="Rückseite (Antwort) …"
                  className="sm:col-span-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white dark:bg-zinc-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Karte</span>
                </button>
              </form>

              <div className="grid grid-cols-1 gap-4 perspective-stage md:grid-cols-2 lg:grid-cols-3">
                {flashcards.map((card) => {
                  const flipped = Boolean(flippedCardIds[card.id]);
                  return (
                    <div
                      key={card.id}
                      className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[11px] font-bold text-teal-700 dark:text-teal-400">
                            {card.subject}
                          </p>
                          {onDeleteFlashcard && (
                            <button
                              type="button"
                              onClick={() => onDeleteFlashcard(card.id)}
                              aria-label="Lernkarte löschen"
                              className="text-zinc-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setFlippedCardIds((p) => ({ ...p, [card.id]: !p[card.id] }))
                          }
                          className="mt-2 block w-full text-left perspective-stage"
                        >
                          <motion.div
                            animate={{ rotateY: flipped ? 180 : 0 }}
                            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                            className="preserve-3d relative min-h-[116px] w-full"
                          >
                            {/* Front Face */}
                            <div className="backface-hidden flex min-h-[116px] flex-col justify-between rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 text-xs leading-relaxed text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                              <span className="text-[10px] font-bold text-zinc-400">Frage</span>
                              <p className="my-auto font-medium">{card.front}</p>
                            </div>

                            {/* Back Face */}
                            <div className="backface-hidden rotate-y-180 absolute inset-0 flex min-h-[116px] flex-col justify-between rounded-xl border border-teal-700/30 bg-teal-50/90 p-3.5 text-xs leading-relaxed text-zinc-900 dark:border-teal-400/35 dark:bg-teal-950/60 dark:text-zinc-100">
                              <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300">
                                Antwort
                              </span>
                              <p className="my-auto font-semibold">{card.back}</p>
                            </div>
                          </motion.div>
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-[11px] text-zinc-400">
                          {flipped ? '3D Rückseite' : 'Tippen für 3D-Drehung'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleFlashcard(card.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            card.mastered
                              ? 'bg-emerald-600 text-white'
                              : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {card.mastered ? 'Gewusst' : 'Offen'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {learningTab === 'tasks' && (
            <div className="liquid-glass rounded-3xl p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTaskTitle.trim()) return;
                  onAddTask({
                    subject: activeSubject?.name ?? 'Allgemein',
                    title: newTaskTitle.trim(),
                    dueDate: newTaskDue.trim() || 'Bald',
                    done: false,
                  });
                  setNewTaskTitle('');
                }}
                className="flex flex-wrap gap-2 pb-4"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Neue Aufgabe …"
                  className="flex-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <input
                  type="text"
                  value={newTaskDue}
                  onChange={(e) => setNewTaskDue(e.target.value)}
                  placeholder="Fällig am …"
                  className="w-32 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
                >
                  Hinzufügen
                </button>
              </form>

              <div className="space-y-2">
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${t.done ? 'text-emerald-600' : 'text-zinc-300'}`}
                      />
                      <span
                        className={`truncate font-semibold ${
                          t.done ? 'text-zinc-400 line-through' : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {t.title} ({t.subject})
                      </span>
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-zinc-500">{t.dueDate}</span>
                      {onDeleteTask && (
                        <button
                          type="button"
                          onClick={() => onDeleteTask(t.id)}
                          aria-label="Aufgabe löschen"
                          className="rounded-lg p-1 text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. DOSIS- & TASCHENRECHNER */}
      {activeSection === 'calculator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="liquid-glass space-y-4 rounded-3xl p-6">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Infusions- &amp; Tropfenrechner (Pflege)
              </h2>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Tropffaktor wählbar: 20 Tr./ml (Standard), 15 Tr./ml (Blut), 60 Tr./ml (Mikrotropf)
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '500 ml / 4 h', ml: '500', h: '4' },
                { label: '1000 ml / 8 h', ml: '1000', h: '8' },
                { label: '100 ml / 1 h', ml: '100', h: '1' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setVolumeMl(preset.ml);
                    setHours(preset.h);
                  }}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  Volumen (ml)
                </label>
                <input
                  type="number"
                  value={volumeMl}
                  onChange={(e) => setVolumeMl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-900 font-mono-tabular dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  Laufzeit (h)
                </label>
                <input
                  type="number"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-900 font-mono-tabular dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  Besteck
                </label>
                <select
                  value={dropFactor}
                  onChange={(e) => setDropFactor(Number(e.target.value) as 15 | 20 | 60)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-bold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value={20}>20 Tr./ml</option>
                  <option value={15}>15 Tr./ml</option>
                  <option value={60}>60 Tr./ml</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Laufrate</p>
                <p className="mt-1 text-xl font-extrabold text-teal-700 font-mono-tabular dark:text-teal-400">
                  {mlPerHour} ml/h
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Tropfen ({dropFactor}/ml)
                </p>
                <p className="mt-1 text-xl font-extrabold text-teal-700 font-mono-tabular dark:text-teal-400">
                  {dropsPerMin} Tr./min
                </p>
              </div>
            </div>
          </section>

          <section className="liquid-glass space-y-5 rounded-3xl p-6">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Gewichts-Dosis (mg/kg)
              </h2>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <input
                  type="number"
                  value={mgPerKg}
                  onChange={(e) => setMgPerKg(e.target.value)}
                  placeholder="mg/kg"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-900 font-mono-tabular dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="kg"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-900 font-mono-tabular dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <div className="flex items-center justify-center rounded-xl bg-teal-700 px-3 py-2 text-sm font-extrabold text-white font-mono-tabular">
                  {totalMg} mg
                </div>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                evalCalculator();
              }}
              className="border-t border-zinc-200 pt-4 dark:border-zinc-700"
            >
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Schnell-Taschenrechner
              </h3>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={calcExpr}
                  onChange={(e) => setCalcExpr(e.target.value)}
                  className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-900 font-mono-tabular dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    setCalcExpr('');
                    setCalcOut('0');
                  }}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  C
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
                >
                  =
                </button>
              </div>
              <p className="mt-2 text-sm font-bold text-zinc-700 font-mono-tabular dark:text-zinc-300">
                Ergebnis: {calcOut}
              </p>
            </form>
          </section>
        </div>
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
