import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Calculator,
  Calendar,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  FileScan,
  FileText,
  FolderOpen,
  Highlighter,
  LayoutDashboard,
  Loader2,
  Mail,
  Plus,
  Presentation,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CeReihe,
  ChatMessage,
  DocumentKind,
  FlashcardItem,
  HighlightColor,
  LearningSubTab,
  PflegiasBook,
  PlannerEntry,
  StudyDocument,
  StudyTask,
  SubjectFolder,
  WorkspaceSection,
} from '../types/os';
import { exportSlideDeckToPptx } from '../utils/pptxExport';
import { WorkspaceScannerPanel } from './WorkspaceScannerPanel';
import { WorkspaceSlidesPanel } from './WorkspaceSlidesPanel';

interface WorkspaceViewProps {
  section: WorkspaceSection;
  onChangeSection: (section: WorkspaceSection) => void;
  learningTab: LearningSubTab;
  onChangeLearningTab: (tab: LearningSubTab) => void;
  selectedSubjectId: string;
  onChangeSelectedSubjectId: (id: string) => void;
  splitScreen: boolean;
  onToggleSplitScreen: () => void;
  subjects: SubjectFolder[];
  documents: StudyDocument[];
  onSaveDocument: (doc: StudyDocument) => void;
  onAddDocument: (doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => string;
  onDeleteDocument: (id: string) => void;
  onAddHighlight: (docId: string, text: string, color: HighlightColor) => void;
  books: PflegiasBook[];
  planner: PlannerEntry[];
  onTogglePlannerEntry: (id: string) => void;
  onAddPlannerEntry: (entry: Omit<PlannerEntry, 'id' | 'completed'>) => void;
  onDeletePlannerEntry: (id: string) => void;
  flashcards: FlashcardItem[];
  onToggleFlashcardMastered: (id: string) => void;
  onAddFlashcards: (cards: Array<Omit<FlashcardItem, 'id' | 'mastered'>>) => void;
  onDeleteFlashcard: (id: string) => void;
  tasks: StudyTask[];
  onToggleTask: (id: string) => void;
  onAddTask: (task: Omit<StudyTask, 'id' | 'done'>) => void;
  onDeleteTask: (id: string) => void;
  chatMessages: ChatMessage[];
  chatLoading: boolean;
  chatError: string | null;
  aiSubjectId: string;
  onChangeAiSubjectId: (id: string) => void;
  onSendChatPrompt: (prompt: string) => Promise<void>;
  onResetChat: () => void;
  wifiAllowed: boolean;
  cameraAllowed: boolean;
  multitaskingAllowed: boolean;
  schoolModeActive: boolean;
  onLogError?: (source: string, message: string) => void;
}

const SECTION_TABS: Array<{ id: WorkspaceSection; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> },
  { id: 'folders', label: 'Schulordner', icon: <FolderOpen className="h-4 w-4" aria-hidden="true" /> },
  { id: 'pflegias', label: 'Fachbücher', icon: <BookOpen className="h-4 w-4" aria-hidden="true" /> },
  { id: 'planner', label: 'Schulplaner', icon: <Calendar className="h-4 w-4" aria-hidden="true" /> },
  { id: 'learning', label: 'KI-Lernzentrum', icon: <Brain className="h-4 w-4" aria-hidden="true" /> },
  { id: 'calculator', label: 'Dosis & Rechner', icon: <Calculator className="h-4 w-4" aria-hidden="true" /> },
];

const KIND_LABELS: Record<DocumentKind, string> = {
  notiz: 'Notiz',
  schulbuchseite: 'Schulbuchseite',
  arbeitsblatt: 'Arbeitsblatt',
  email: 'E-Mail',
  praesentation: 'Präsentation',
};

const HIGHLIGHT_STYLES: Record<HighlightColor, { label: string; chip: string; box: string }> = {
  gelb: {
    label: 'Gelb',
    chip: 'bg-amber-300 text-amber-950',
    box: 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100',
  },
  tuerkis: {
    label: 'Türkis',
    chip: 'bg-cyan-300 text-cyan-950',
    box: 'border-cyan-300 bg-cyan-50/90 text-cyan-950 dark:border-cyan-700/60 dark:bg-cyan-950/35 dark:text-cyan-100',
  },
  pink: {
    label: 'Pink',
    chip: 'bg-pink-300 text-pink-950',
    box: 'border-pink-300 bg-pink-50/90 text-pink-950 dark:border-pink-700/60 dark:bg-pink-950/35 dark:text-pink-100',
  },
};

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  section,
  onChangeSection,
  learningTab,
  onChangeLearningTab,
  selectedSubjectId,
  onChangeSelectedSubjectId,
  splitScreen,
  onToggleSplitScreen,
  subjects,
  documents,
  onSaveDocument,
  onAddDocument,
  onDeleteDocument,
  onAddHighlight,
  books,
  planner,
  onTogglePlannerEntry,
  onAddPlannerEntry,
  onDeletePlannerEntry,
  flashcards,
  onToggleFlashcardMastered,
  onAddFlashcards,
  onDeleteFlashcard,
  tasks,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  chatMessages,
  chatLoading,
  chatError,
  aiSubjectId,
  onChangeAiSubjectId,
  onSendChatPrompt,
  onResetChat,
  wifiAllowed,
  cameraAllowed,
  multitaskingAllowed,
  schoolModeActive,
  onLogError,
}) => {
  // Binder & Folders state
  const [ceFilter, setCeFilter] = useState<'alle' | CeReihe>('alle');
  const [kindFilter, setKindFilter] = useState<'alle' | DocumentKind>('alle');
  const [selectedDocId, setSelectedDocId] = useState<string>(documents[0]?.id ?? '');
  const [showNewDocForm, setShowNewDocForm] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocKind, setNewDocKind] = useState<DocumentKind>('notiz');
  const [highlightText, setHighlightText] = useState('');
  const [splitCompanion, setSplitCompanion] = useState<'pflegias' | 'ai'>('pflegias');
  const docTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // AI Keyword search inside Folders
  const [folderSearchQuery, setFolderSearchQuery] = useState('');
  const [aiSearchLoading, setAiSearchLoading] = useState(false);
  const [aiSearchResult, setAiSearchResult] = useState<{
    summary: string;
    bullets: string[];
  } | null>(null);
  const [aiSearchError, setAiSearchError] = useState<string | null>(null);

  // Pflegias state
  const [selectedBookId, setSelectedBookId] = useState(books[0]?.id ?? '');
  const [selectedChapterId, setSelectedChapterId] = useState(books[0]?.chapters[0]?.id ?? '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [brokenCovers, setBrokenCovers] = useState<Record<string, boolean>>({});

  // Planner state
  const [planDay, setPlanDay] = useState<PlannerEntry['day']>('Montag');
  const [planTime, setPlanTime] = useState('14:00 – 15:30');
  const [planSubject, setPlanSubject] = useState('');
  const [planRoom, setPlanRoom] = useState('Raum 204');
  const [planKind, setPlanKind] = useState<PlannerEntry['kind']>('Lernblock');

  // Learning Chat input
  const [chatInput, setChatInput] = useState('');

  // Flashcard study & AI generation state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [genTopic, setGenTopic] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Tasks state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState(subjects[0]?.name ?? 'Anatomie & Physiologie');
  const [newTaskDue, setNewTaskDue] = useState('Freitag');
  const [newTaskPriority, setNewTaskPriority] = useState<StudyTask['priority']>('Normal');

  // Dosis & Rechner state
  const [infusionVolumeMl, setInfusionVolumeMl] = useState('500');
  const [infusionHours, setInfusionHours] = useState('4');
  const [dropFactor, setDropFactor] = useState('20');
  const [doseWeightKg, setDoseWeightKg] = useState('70');
  const [dosePerKg, setDosePerKg] = useState('5');
  const [concentrationMgMl, setConcentrationMgMl] = useState('10');
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcPrev, setCalcPrev] = useState<number | null>(null);
  const [calcOp, setCalcOp] = useState<'+' | '-' | '×' | '÷' | null>(null);
  const [calcOverwrite, setCalcOverwrite] = useState(true);

  const onlineBlocked = schoolModeActive && !wifiAllowed;
  const splitBlocked = schoolModeActive && !multitaskingAllowed;

  const sortedSubjects = useMemo(() => {
    const order: CeReihe[] = ['2er-Reihe', '3er-Reihe', '4er-Reihe', '5er-Reihe'];
    return [...subjects]
      .filter((s) => ceFilter === 'alle' || s.ceReihe === ceFilter)
      .sort((a, b) => order.indexOf(a.ceReihe) - order.indexOf(b.ceReihe));
  }, [subjects, ceFilter]);

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) ?? sortedSubjects[0] ?? subjects[0];

  const filteredDocs = useMemo(() => {
    return documents.filter((d) => {
      if (activeSubject && d.subjectId !== activeSubject.id) return false;
      if (kindFilter !== 'alle' && d.kind !== kindFilter) return false;
      if (folderSearchQuery.trim()) {
        const q = folderSearchQuery.toLowerCase();
        if (
          !d.title.toLowerCase().includes(q) &&
          !d.content.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [documents, activeSubject, kindFilter, folderSearchQuery]);

  const activeDocIndex = Math.max(
    0,
    filteredDocs.findIndex((d) => d.id === selectedDocId)
  );
  const activeDoc =
    filteredDocs.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null;

  const activeBook = books.find((b) => b.id === selectedBookId) ?? books[0];
  const activeChapter =
    activeBook?.chapters.find((c) => c.id === selectedChapterId) ?? activeBook?.chapters[0];

  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newDocTitle.trim();
    if (!title || !activeSubject) return;
    const createdId = onAddDocument({
      subjectId: activeSubject.id,
      title,
      kind: newDocKind,
      ceReihe: activeSubject.ceReihe,
      emailMeta:
        newDocKind === 'email'
          ? { recipient: '', subjectLine: title }
          : undefined,
      content:
        newDocKind === 'email'
          ? 'Sehr geehrte Damen und Herren,\n\n'
          : 'Neue Notiz — hier Lerninhalte, Merksätze oder Aufgaben eintragen.',
    });
    setKindFilter('alle');
    setSelectedDocId(createdId);
    setNewDocTitle('');
    setShowNewDocForm(false);
  };

  const handleAddHighlight = (color: HighlightColor) => {
    if (!activeDoc) return;
    let selected = '';
    const el = docTextareaRef.current;
    if (el && el.selectionStart !== el.selectionEnd) {
      selected = el.value.slice(el.selectionStart, el.selectionEnd).trim();
    }
    const textToMark = (selected || highlightText.trim()).slice(0, 220);
    if (!textToMark) return;

    onAddHighlight(activeDoc.id, textToMark, color);
    setHighlightText('');
  };

  const handleRemoveHighlight = (hlId: string) => {
    if (!activeDoc) return;
    onSaveDocument({
      ...activeDoc,
      highlights: (activeDoc.highlights ?? []).filter((h) => h.id !== hlId),
    });
  };

  const handleAiKeywordSearch = async () => {
    const q = folderSearchQuery.trim();
    if (!q || aiSearchLoading) return;
    if (onlineBlocked) {
      setAiSearchError('WLAN ist im Schulmodus gesperrt.');
      return;
    }

    const snippets = documents
      .map((d) => `[${KIND_LABELS[d.kind]}: ${d.title}]\n${d.content}`)
      .join('\n\n')
      .slice(0, 5500);

    setAiSearchLoading(true);
    setAiSearchError(null);
    try {
      const res = await fetch('/api/gemini/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, snippets }),
      });
      const data = (await res.json()) as {
        summary?: string;
        bullets?: string[];
        error?: string;
      };
      if (!res.ok) {
        setAiSearchError(data.error ?? 'KI-Suche fehlgeschlagen.');
        return;
      }
      setAiSearchResult({
        summary: data.summary ?? '',
        bullets: data.bullets ?? [],
      });
    } catch {
      setAiSearchError('Verbindung zur KI-Suche fehlgeschlagen.');
    } finally {
      setAiSearchLoading(false);
    }
  };

  const handleCopyChapterToFolder = () => {
    if (!activeBook || !activeChapter) return;
    const targetSubj =
      subjects.find((s) => s.id === activeBook.subjectId) ?? subjects[0];
    if (!targetSubj) return;
    const createdId = onAddDocument({
      subjectId: targetSubj.id,
      title: `${activeBook.title}: ${activeChapter.title}`,
      kind: 'schulbuchseite',
      ceReihe: targetSubj.ceReihe,
      pageRef: activeBook.edition,
      content: `${activeChapter.summary}\n\nKernpunkte:\n${activeChapter.keyPoints
        .map((k) => `- ${k}`)
        .join('\n')}\n\n${activeChapter.studyContent}`,
    });
    onChangeSelectedSubjectId(targetSubj.id);
    setSelectedDocId(createdId);
    setSavedNotice(`Kapitel in den Ordner „${targetSubj.name}“ (${targetSubj.ceReihe}) übernommen.`);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planSubject.trim()) return;
    onAddPlannerEntry({
      day: planDay,
      timeRange: planTime.trim() || '08:00 – 09:30',
      subject: planSubject.trim(),
      room: planRoom.trim() || 'Online',
      kind: planKind,
    });
    setPlanSubject('');
  };

  const handleSendChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || chatLoading) return;
    setChatInput('');
    await onSendChatPrompt(prompt);
  };

  const handleGenerateFlashcards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (genLoading) return;
    if (onlineBlocked) {
      setGenError('WLAN/Internet ist im Schulmodus gesperrt. Schalte es unter „Freigaben“ frei.');
      return;
    }

    const subj = subjects.find((s) => s.id === aiSubjectId);
    const subjDocs = documents
      .filter((d) => d.subjectId === aiSubjectId)
      .map((d) => `${d.title}: ${d.content}`)
      .join('\n\n');

    setGenLoading(true);
    setGenError(null);

    try {
      const res = await fetch('/api/gemini/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subj?.name ?? 'Pflege & Schule',
          topic: genTopic.trim() || subj?.name || 'Prüfungsvorbereitung',
          notes: subjDocs,
        }),
      });
      const data = (await res.json()) as {
        cards?: Array<{ front: string; back: string; hint: string }>;
        error?: string;
      };
      if (!res.ok || !data.cards) {
        const msg = data.error ?? 'Lernkarten konnten nicht erstellt werden.';
        setGenError(msg);
        onLogError?.('Lernkarten-Generator', msg);
        return;
      }
      onAddFlashcards(
        data.cards.map((c) => ({
          subject: subj?.name ?? 'Allgemein',
          front: c.front,
          back: c.back,
          hint: c.hint,
        }))
      );
      setGenTopic('');
      setCardIndex(flashcards.length);
      setCardFlipped(false);
    } catch {
      const msg = 'Serverfehler bei der Lernkarten-Erstellung.';
      setGenError(msg);
      onLogError?.('Lernkarten-Generator', msg);
    } finally {
      setGenLoading(false);
    }
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    onAddTask({
      title: newTaskTitle.trim(),
      subject: newTaskSubject,
      dueDate: newTaskDue.trim() || 'Bald',
      priority: newTaskPriority,
    });
    setNewTaskTitle('');
  };

  // Infusion & dosage calculations
  const volNum = parseFloat(infusionVolumeMl.replace(',', '.'));
  const hoursNum = parseFloat(infusionHours.replace(',', '.'));
  const dropNum = parseFloat(dropFactor.replace(',', '.'));
  const validInfusion =
    Number.isFinite(volNum) &&
    Number.isFinite(hoursNum) &&
    Number.isFinite(dropNum) &&
    volNum > 0 &&
    hoursNum > 0 &&
    dropNum > 0;
  const mlPerHour = validInfusion ? volNum / hoursNum : 0;
  const dropsPerMin = validInfusion ? (volNum * dropNum) / (hoursNum * 60) : 0;

  const weightNum = parseFloat(doseWeightKg.replace(',', '.'));
  const perKgNum = parseFloat(dosePerKg.replace(',', '.'));
  const concNum = parseFloat(concentrationMgMl.replace(',', '.'));
  const validDose =
    Number.isFinite(weightNum) &&
    Number.isFinite(perKgNum) &&
    Number.isFinite(concNum) &&
    weightNum > 0 &&
    perKgNum > 0 &&
    concNum > 0;
  const totalDoseMg = validDose ? weightNum * perKgNum : 0;
  const volumeToAdministerMl = validDose ? totalDoseMg / concNum : 0;

  const computeCalc = (a: number, b: number, op: '+' | '-' | '×' | '÷'): string => {
    let result = b;
    if (op === '+') result = a + b;
    if (op === '-') result = a - b;
    if (op === '×') result = a * b;
    if (op === '÷') {
      if (b === 0) return 'Fehler';
      result = a / b;
    }
    return Number.isInteger(result) ? String(result) : String(Number(result.toFixed(4)));
  };

  const handleCalcDigit = (d: string) => {
    if (calcDisplay === 'Fehler' || calcOverwrite) {
      setCalcDisplay(d === '.' ? '0.' : d);
      setCalcOverwrite(false);
      return;
    }
    if (d === '.' && calcDisplay.includes('.')) return;
    setCalcDisplay(calcDisplay === '0' && d !== '.' ? d : calcDisplay + d);
  };

  const handleCalcOp = (op: '+' | '-' | '×' | '÷') => {
    const current = parseFloat(calcDisplay);
    if (!Number.isFinite(current)) {
      setCalcDisplay('0');
      setCalcPrev(0);
      setCalcOp(op);
      setCalcOverwrite(true);
      return;
    }
    if (calcPrev !== null && calcOp && !calcOverwrite) {
      const next = computeCalc(calcPrev, current, calcOp);
      setCalcDisplay(next);
      setCalcPrev(next === 'Fehler' ? null : parseFloat(next));
    } else {
      setCalcPrev(current);
    }
    setCalcOp(op);
    setCalcOverwrite(true);
  };

  const handleCalcEquals = () => {
    if (calcPrev === null || !calcOp) return;
    const current = parseFloat(calcDisplay);
    if (!Number.isFinite(current)) return;
    const next = computeCalc(calcPrev, current, calcOp);
    setCalcDisplay(next);
    setCalcPrev(null);
    setCalcOp(null);
    setCalcOverwrite(true);
  };

  const handleCalcClear = () => {
    setCalcDisplay('0');
    setCalcPrev(null);
    setCalcOp(null);
    setCalcOverwrite(true);
  };

  const openTasksCount = tasks.filter((t) => !t.done).length;
  const masteredCardsCount = flashcards.filter((c) => c.mastered).length;
  const safeCardIndex = flashcards.length > 0 ? cardIndex % flashcards.length : 0;
  const activeCard = flashcards[safeCardIndex] ?? null;

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Workspace Header & Segmented Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Skoolz Lernworkspace · {subjects.length} Fächer (CE 2er–5er) · {documents.length} Dokumente
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-slate-100">
            {SECTION_TABS.find((t) => t.id === section)?.label}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {section === 'folders' && (
            <button
              type="button"
              disabled={splitBlocked}
              onClick={onToggleSplitScreen}
              title={
                splitBlocked
                  ? 'Multitasking ist im Schulmodus gesperrt'
                  : 'Parallel mit Fachbuch oder KI arbeiten'
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-45 ${
                splitScreen && !splitBlocked
                  ? 'border-[#1565A0] bg-[#1565A0] text-white'
                  : 'border-slate-200 bg-white/85 text-[#0F1E2E] hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Splitscreen</span>
            </button>
          )}

          <div
            role="tablist"
            aria-label="Workspace-Bereiche"
            className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/80 p-1 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80"
          >
            {SECTION_TABS.map((tab) => {
              const active = tab.id === section;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1565A0] text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F1E2E] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECTION 1: DASHBOARD */}
      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="liquid-glass rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">CE-Ordner (2er–5er)</p>
              <p className="mt-2 text-3xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                {subjects.length}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {documents.length} gespeicherte Dokumente
              </p>
            </div>
            <div className="liquid-glass rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Offene Aufgaben</p>
              <p className="mt-2 text-3xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                {openTasksCount}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                von {tasks.length} Aufgaben gesamt
              </p>
            </div>
            <div className="liquid-glass rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Lernkarten beherrscht</p>
              <p className="mt-2 text-3xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                {masteredCardsCount}/{flashcards.length}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                synchronisiert mit Watch-Begleiter
              </p>
            </div>
            <div className="liquid-glass rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Fachbücher</p>
              <p className="mt-2 text-3xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                {books.length}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                offline im Schulordner verfügbar
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="liquid-glass rounded-3xl p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                  Aktuelle Lernunterlagen
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeSection('folders')}
                  className="text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
                >
                  Schulordner öffnen →
                </button>
              </div>
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {documents.slice(0, 5).map((doc) => {
                  const subj = subjects.find((s) => s.id === doc.subjectId);
                  return (
                    <li key={doc.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSelectedSubjectId(doc.subjectId);
                          setSelectedDocId(doc.id);
                          setKindFilter('alle');
                          onChangeSection('folders');
                        }}
                        className="flex w-full items-center justify-between gap-4 text-left hover:text-[#1565A0] dark:hover:text-sky-400"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0F1E2E] dark:text-slate-100">
                            {doc.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {subj?.name} ({doc.ceReihe ?? subj?.ceReihe}) · {KIND_LABELS[doc.kind]} · {doc.updatedAt}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#1565A0] whitespace-nowrap shrink-0 dark:text-sky-400">
                          Öffnen
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="liquid-glass rounded-3xl p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">Nächste Termine</h2>
                <button
                  type="button"
                  onClick={() => onChangeSection('planner')}
                  className="text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
                >
                  Schulplaner →
                </button>
              </div>
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {planner.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F1E2E] dark:text-slate-100">
                        {item.subject}
                      </p>
                      <p className="text-xs text-slate-500 font-mono-tabular dark:text-slate-400">
                        {item.day} · {item.timeRange} · {item.room}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 dark:text-slate-300">
                      {item.kind}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: DIGITALER SCHULORDNER (KLASSISCHER ORDNER-LOOK + CE-SYSTEM + ZUSATZREGISTER + SPLITSCREEN) */}
      {section === 'folders' && (
        <div className="space-y-4">
          {/* Top Search & AI Keyword Helper Bar */}
          <div className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={folderSearchQuery}
                onChange={(e) => setFolderSearchQuery(e.target.value)}
                placeholder="Dokumente im Ordner durchsuchen oder Stichwort für KI-Suche eingeben…"
                aria-label="Schulordner durchsuchen"
                className="w-full rounded-xl border border-slate-200 bg-white/90 py-2 pr-3 pl-9 text-xs text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!folderSearchQuery.trim() || aiSearchLoading}
                onClick={handleAiKeywordSearch}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115385] disabled:opacity-45 whitespace-nowrap"
              >
                {aiSearchLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>KI-Stichpunkte finden</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onChangeLearningTab('scanner');
                  onChangeSection('learning');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <FileScan className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                <span>Seite scannen</span>
              </button>
            </div>
          </div>

          {aiSearchError && (
            <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {aiSearchError}
            </p>
          )}

          {aiSearchResult && (
            <div className="liquid-glass rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#1565A0] dark:text-sky-400">
                  KI-Suche zu „{folderSearchQuery}“
                </p>
                <button
                  type="button"
                  onClick={() => setAiSearchResult(null)}
                  aria-label="Suchergebnis schließen"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#0F1E2E] dark:text-slate-100">
                {aiSearchResult.summary}
              </p>
              {aiSearchResult.bullets.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                  {aiSearchResult.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Classic Binder Spine + Colored Divider Tabs + Zusatzregister */}
            <aside className="space-y-4 lg:col-span-4">
              <div className="liquid-glass flex overflow-hidden rounded-3xl">
                {/* Physical Thick Binder Spine */}
                <div
                  className="binder-spine-texture flex w-10 shrink-0 flex-col items-center justify-around py-8"
                  style={{ backgroundColor: activeSubject?.accentHex ?? '#1565A0' }}
                  aria-hidden="true"
                >
                  <div className="binder-ring h-4 w-7 rounded-full" />
                  <span className="-rotate-90 text-[10px] font-extrabold tracking-widest text-white/90 whitespace-nowrap">
                    {activeSubject?.ceReihe.toUpperCase()}
                  </span>
                  <div className="binder-ring h-4 w-7 rounded-full" />
                  <div className="binder-ring h-4 w-7 rounded-full" />
                </div>

                {/* Subject Dividers sorted by CE-System (2er–5er Reihe) */}
                <div className="flex-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Fächer (CE-System)
                    </p>
                    <select
                      aria-label="Nach CE-Reihe filtern"
                      value={ceFilter}
                      onChange={(e) => setCeFilter(e.target.value as 'alle' | CeReihe)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="alle">Alle Reihen</option>
                      <option value="2er-Reihe">2er-Reihe</option>
                      <option value="3er-Reihe">3er-Reihe</option>
                      <option value="4er-Reihe">4er-Reihe</option>
                      <option value="5er-Reihe">5er-Reihe</option>
                    </select>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    {sortedSubjects.map((subj) => {
                      const active = subj.id === activeSubject?.id;
                      const count = documents.filter((d) => d.subjectId === subj.id).length;
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          onClick={() => {
                            onChangeSelectedSubjectId(subj.id);
                            const first = documents.find((d) => d.subjectId === subj.id);
                            if (first) setSelectedDocId(first.id);
                          }}
                          className={`flex w-full items-center justify-between rounded-r-xl rounded-l-md border-l-4 px-3 py-2 text-left transition-colors ${
                            active
                              ? 'bg-[#1565A0] text-white'
                              : 'bg-white/75 text-[#0F1E2E] hover:bg-white dark:bg-slate-900/65 dark:text-slate-100 dark:hover:bg-slate-800'
                          }`}
                          style={{ borderLeftColor: subj.accentHex }}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold">{subj.name}</p>
                            <p className={`truncate text-[10px] ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                              {subj.ceReihe} · {subj.teacher}
                            </p>
                          </div>
                          <span className="ml-2 text-xs font-bold font-mono-tabular shrink-0">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Digitales Zusatzregister & Seiten im Ordner */}
              <div className="liquid-glass rounded-3xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Digitales Zusatzregister
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewDocForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1565A0] hover:underline whitespace-nowrap shrink-0 dark:text-sky-400"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Neue Seite</span>
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1 rounded-xl bg-slate-100/80 p-1 dark:bg-slate-800/80">
                  {(
                    [
                      'alle',
                      'notiz',
                      'schulbuchseite',
                      'arbeitsblatt',
                      'email',
                      'praesentation',
                    ] as const
                  ).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setKindFilter(kind)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        kindFilter === kind
                          ? 'bg-white text-[#0F1E2E] shadow-xs dark:bg-slate-700 dark:text-white'
                          : 'text-slate-600 hover:text-[#0F1E2E] dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {kind === 'alle' ? 'Alle' : KIND_LABELS[kind]}
                    </button>
                  ))}
                </div>

                {showNewDocForm && (
                  <form
                    onSubmit={handleCreateDoc}
                    className="mt-3 space-y-2 rounded-2xl border border-slate-200 bg-white/90 p-3 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <input
                      type="text"
                      value={newDocTitle}
                      onChange={(e) => setNewDocTitle(e.target.value)}
                      placeholder="Titel des Blatts / der E-Mail…"
                      aria-label="Titel des neuen Dokuments"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <div className="flex items-center gap-2">
                      <select
                        value={newDocKind}
                        onChange={(e) => setNewDocKind(e.target.value as DocumentKind)}
                        aria-label="Dokumenttyp"
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        <option value="notiz">Notiz</option>
                        <option value="schulbuchseite">Schulbuchseite</option>
                        <option value="arbeitsblatt">Arbeitsblatt</option>
                        <option value="email">E-Mail-Entwurf</option>
                        <option value="praesentation">Präsentation</option>
                      </select>
                      <button
                        type="submit"
                        className="rounded-lg bg-[#1565A0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115385]"
                      >
                        Anlegen
                      </button>
                    </div>
                  </form>
                )}

                <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredDocs.length === 0 ? (
                    <li className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      Keine Blätter in diesem Register.
                    </li>
                  ) : (
                    filteredDocs.map((doc, idx) => {
                      const selected = activeDoc?.id === doc.id;
                      return (
                        <li key={doc.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedDocId(doc.id)}
                            className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                              selected
                                ? 'bg-[#1565A0]/12 text-[#1565A0] dark:bg-sky-500/18 dark:text-sky-300'
                                : 'hover:bg-white/60 dark:hover:bg-slate-800'
                            }`}
                          >
                            {doc.kind === 'email' ? (
                              <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            ) : doc.kind === 'praesentation' ? (
                              <Presentation className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            ) : (
                              <FileText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#0F1E2E] dark:text-slate-100">
                                {idx + 1}. {doc.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {KIND_LABELS[doc.kind]}
                                {doc.pageRef ? ` · ${doc.pageRef}` : ''} · {doc.updatedAt}
                              </p>
                            </div>
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            </aside>

            {/* Right Pane: Binder Sheet Stage + Optional Splitscreen Companion */}
            <div
              className={`lg:col-span-8 ${
                splitScreen && !splitBlocked ? 'grid grid-cols-1 gap-4 xl:grid-cols-2' : ''
              }`}
            >
              {/* Splitscreen Companion Pane (Fachbuch or Gemini Tutor) */}
              {splitScreen && !splitBlocked && (
                <div className="liquid-glass flex flex-col rounded-3xl p-5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-3 dark:border-slate-700/60">
                    <span className="text-xs font-bold text-[#1565A0] dark:text-sky-400">
                      Splitscreen-Fenster
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white/80 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => setSplitCompanion('pflegias')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                          splitCompanion === 'pflegias'
                            ? 'bg-[#1565A0] text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Fachbuch
                      </button>
                      <button
                        type="button"
                        onClick={() => setSplitCompanion('ai')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                          splitCompanion === 'ai'
                            ? 'bg-[#1565A0] text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        KI-Tutor
                      </button>
                    </div>
                  </div>

                  {splitCompanion === 'pflegias' && activeBook && activeChapter ? (
                    <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1 text-xs">
                      <select
                        aria-label="Fachbuch im Splitscreen wählen"
                        value={selectedBookId}
                        onChange={(e) => {
                          const b = books.find((bk) => bk.id === e.target.value);
                          setSelectedBookId(e.target.value);
                          if (b?.chapters[0]) setSelectedChapterId(b.chapters[0].id);
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                      >
                        {books.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.title}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Kapitel im Splitscreen wählen"
                        value={activeChapter.id}
                        onChange={(e) => setSelectedChapterId(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {activeBook.chapters.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.title}
                          </option>
                        ))}
                      </select>

                      <p className="leading-relaxed text-[#0F1E2E] dark:text-slate-100">
                        {activeChapter.studyContent}
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                        {activeChapter.keyPoints.map((kp) => (
                          <li key={kp}>{kp}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-1 flex-col justify-between">
                      <div className="max-h-72 space-y-2 overflow-y-auto pr-1 text-xs">
                        {chatMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`rounded-xl p-2.5 ${
                              msg.role === 'user'
                                ? 'ml-4 bg-[#1565A0] text-white'
                                : 'mr-4 border border-slate-200 bg-white/90 text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {msg.text}
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleSendChatSubmit} className="mt-3 flex gap-1.5">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="Kurze Rückfrage…"
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                        <button
                          type="submit"
                          disabled={chatLoading || !chatInput.trim()}
                          className="rounded-lg bg-[#1565A0] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Senden
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* Active Binder Document Page (with Page Flip + Highlights) */}
              <div className="liquid-glass rounded-3xl p-6">
                {activeDoc ? (
                  <div key={activeDoc.id} className="binder-page-flip flex h-full flex-col">
                    {/* Page Flip & Metadata Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-700/60">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <span>{activeSubject?.name}</span>
                          <span>·</span>
                          <span>{activeDoc.ceReihe ?? activeSubject?.ceReihe}</span>
                          <span>·</span>
                          <span>{KIND_LABELS[activeDoc.kind]}</span>
                          <span>·</span>
                          <span className="font-mono-tabular">
                            Blatt {activeDocIndex + 1}/{filteredDocs.length}
                          </span>
                        </div>
                        <input
                          type="text"
                          aria-label="Dokumenttitel"
                          value={activeDoc.title}
                          onChange={(e) =>
                            onSaveDocument({
                              ...activeDoc,
                              title: e.target.value,
                              updatedAt: 'Gerade eben',
                            })
                          }
                          className="mt-1 w-full border-0 bg-transparent p-0 text-xl font-bold text-[#0F1E2E] focus:outline-none dark:text-slate-100"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {/* Page Turn Controls */}
                        <button
                          type="button"
                          disabled={activeDocIndex <= 0}
                          onClick={() => {
                            const prevDoc = filteredDocs[activeDocIndex - 1];
                            if (prevDoc) setSelectedDocId(prevDoc.id);
                          }}
                          aria-label="Vorherige Seite umblättern"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={activeDocIndex >= filteredDocs.length - 1}
                          onClick={() => {
                            const nextDoc = filteredDocs[activeDocIndex + 1];
                            if (nextDoc) setSelectedDocId(nextDoc.id);
                          }}
                          aria-label="Nächste Seite umblättern"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>

                        {activeDoc.slides && (
                          <button
                            type="button"
                            onClick={() =>
                              void exportSlideDeckToPptx(
                                activeDoc.slides!,
                                activeSubject?.name ?? 'SchulOrdner'
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1565A0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115385]"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>.pptx</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            onChangeAiSubjectId(activeDoc.subjectId);
                            onChangeLearningTab('ai');
                            onChangeSection('learning');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1565A0]/12 px-3 py-1.5 text-xs font-semibold text-[#1565A0] hover:bg-[#1565A0]/20 whitespace-nowrap dark:bg-sky-500/15 dark:text-sky-300"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>KI</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteDocument(activeDoc.id)}
                          aria-label="Dokument löschen"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Email Zusatzregister Header */}
                    {activeDoc.kind === 'email' && (
                      <div className="mt-3 grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white/80 p-3 text-xs sm:grid-cols-12 dark:border-slate-700 dark:bg-slate-800/70">
                        <div className="sm:col-span-5">
                          <label htmlFor="mail-to" className="font-semibold text-slate-500">
                            Empfänger
                          </label>
                          <input
                            id="mail-to"
                            type="email"
                            value={activeDoc.emailMeta?.recipient ?? ''}
                            onChange={(e) =>
                              onSaveDocument({
                                ...activeDoc,
                                emailMeta: {
                                  recipient: e.target.value,
                                  subjectLine: activeDoc.emailMeta?.subjectLine ?? activeDoc.title,
                                },
                              })
                            }
                            placeholder="lehrkraft@schule.de"
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <label htmlFor="mail-subj" className="font-semibold text-slate-500">
                            Betreff
                          </label>
                          <input
                            id="mail-subj"
                            type="text"
                            value={activeDoc.emailMeta?.subjectLine ?? activeDoc.title}
                            onChange={(e) =>
                              onSaveDocument({
                                ...activeDoc,
                                emailMeta: {
                                  recipient: activeDoc.emailMeta?.recipient ?? '',
                                  subjectLine: e.target.value,
                                },
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                        <div className="flex items-end sm:col-span-2">
                          <a
                            href={`mailto:${encodeURIComponent(activeDoc.emailMeta?.recipient ?? '')}?subject=${encodeURIComponent(
                              activeDoc.emailMeta?.subjectLine ?? activeDoc.title
                            )}&body=${encodeURIComponent(activeDoc.content)}`}
                            className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#1565A0] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#115385]"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mail</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Highlight / Farbliche Markierung Toolbar */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white/65 px-3 py-2 dark:border-slate-700/70 dark:bg-slate-900/50">
                      <Highlighter className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                      <input
                        type="text"
                        value={highlightText}
                        onChange={(e) => setHighlightText(e.target.value)}
                        placeholder="Text im Feld markieren oder Merksatz eingeben…"
                        aria-label="Wichtige Information zum Markieren"
                        className="flex-1 min-w-[180px] bg-transparent text-xs text-[#0F1E2E] focus:outline-none dark:text-slate-100"
                      />
                      <div className="flex items-center gap-1.5">
                        {(['gelb', 'tuerkis', 'pink'] as const).map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => handleAddHighlight(col)}
                            className={`rounded-md px-2 py-1 text-[11px] font-bold transition-opacity hover:opacity-90 ${HIGHLIGHT_STYLES[col].chip}`}
                          >
                            {HIGHLIGHT_STYLES[col].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Saved Highlights */}
                    {activeDoc.highlights && activeDoc.highlights.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {activeDoc.highlights.map((hl) => (
                          <div
                            key={hl.id}
                            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium ${HIGHLIGHT_STYLES[hl.color].box}`}
                          >
                            <span>{hl.text}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveHighlight(hl.id)}
                              aria-label="Markierung entfernen"
                              className="opacity-70 hover:opacity-100"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <textarea
                      ref={docTextareaRef}
                      aria-label="Dokumentinhalt"
                      value={activeDoc.content}
                      onChange={(e) =>
                        onSaveDocument({
                          ...activeDoc,
                          content: e.target.value,
                          updatedAt: 'Gerade eben',
                        })
                      }
                      rows={13}
                      className="mt-4 w-full flex-1 resize-y rounded-2xl border border-slate-200 bg-white/85 p-4 text-[15px] leading-relaxed text-[#0F1E2E] focus:border-[#1565A0] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-100 dark:focus:bg-slate-900"
                    />
                  </div>
                ) : (
                  <div className="flex h-64 flex-col items-center justify-center text-center">
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      Wähle links ein Blatt aus oder lege über „Neue Seite“ ein Dokument im Fachordner an.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: FACHBÜCHER (PFLEGIAS-BIBLIOTHEK) */}
      {section === 'pflegias' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {books.map((book) => {
              const selected = activeBook?.id === book.id;
              const coverBroken = brokenCovers[book.id];
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => {
                    setSelectedBookId(book.id);
                    setSelectedChapterId(book.chapters[0]?.id ?? '');
                  }}
                  className={`liquid-glass flex items-start gap-4 rounded-2xl p-4 text-left transition-all ${
                    selected
                      ? 'border-[#1565A0] ring-2 ring-[#1565A0]/40 dark:border-sky-400 dark:ring-sky-400/40'
                      : 'hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {coverBroken ? (
                    <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-gradient-to-br from-[#1565A0]/15 to-sky-100 text-[#1565A0] dark:border-slate-700 dark:from-sky-900/40 dark:to-slate-800 dark:text-sky-300">
                      <BookOpen className="h-6 w-6" aria-hidden="true" />
                    </div>
                  ) : (
                    <img
                      src={book.coverImage}
                      alt={`Buchcover: ${book.title}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenCovers((prev) => ({ ...prev, [book.id]: true }))
                      }
                      className="h-28 w-20 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{book.edition}</p>
                    <h2 className="mt-1 text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                      {book.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2 dark:text-slate-300">
                      {book.subtitle}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[#1565A0] dark:text-sky-400">
                      {book.chapters.length} Kapitel →
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {activeBook && activeChapter && (
            <div className="liquid-glass grid grid-cols-1 gap-6 rounded-3xl p-6 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Kapitel in „{activeBook.title}“
                </p>
                {activeBook.chapters.map((ch) => {
                  const isCur = ch.id === activeChapter.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSelectedChapterId(ch.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                        isCur
                          ? 'border-[#1565A0] bg-[#1565A0]/8 text-[#0F1E2E] dark:border-sky-400 dark:bg-sky-500/15 dark:text-slate-100'
                          : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-white dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <p className="text-sm font-bold">{ch.title}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{ch.summary}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-4 lg:col-span-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/70 pb-4 dark:border-slate-700/60">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {activeBook.edition}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-[#0F1E2E] dark:text-slate-100">
                      {activeChapter.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyChapterToFolder}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1565A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115385] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>In Ordner übernehmen</span>
                  </button>
                </div>

                {savedNotice && (
                  <p className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {savedNotice}
                  </p>
                )}

                <p className="text-[15px] leading-relaxed text-[#0F1E2E] dark:text-slate-200">
                  {activeChapter.studyContent}
                </p>

                <div className="liquid-glass-subtle rounded-2xl p-4">
                  <p className="text-xs font-bold text-[#0F1E2E] dark:text-slate-100">
                    Prüfungsrelevante Kernpunkte
                  </p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
                    {activeChapter.keyPoints.map((kp) => (
                      <li key={kp}>{kp}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: SCHULPLANER */}
      {section === 'planner' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="liquid-glass rounded-3xl p-6 lg:col-span-8">
            <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
              Wochenplan & Lernblöcke
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Wird live für „Nächste Unterrichtsstunde“ auf dem Startbildschirm und die Smartwatch verwendet
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Tag & Zeit</th>
                    <th className="py-2.5 pr-4">Fach / Thema</th>
                    <th className="py-2.5 pr-4">Ort</th>
                    <th className="py-2.5 pr-4">Typ</th>
                    <th className="py-2.5 text-right">Aktion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {planner.map((entry) => (
                    <tr key={entry.id} className="hover:bg-white/60 dark:hover:bg-slate-800/50">
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => onTogglePlannerEntry(entry.id)}
                          aria-label={`${entry.subject} als ${entry.completed ? 'offen' : 'erledigt'} markieren`}
                          className="text-[#1565A0] dark:text-sky-400"
                        >
                          {entry.completed ? (
                            <CheckSquare className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 font-mono-tabular whitespace-nowrap dark:text-slate-300">
                        {entry.day} · {entry.timeRange}
                      </td>
                      <td
                        className={`py-3 pr-4 font-medium ${
                          entry.completed
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-[#0F1E2E] dark:text-slate-100'
                        }`}
                      >
                        {entry.subject}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">
                        {entry.room}
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {entry.kind}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeletePlannerEntry(entry.id)}
                          aria-label={`${entry.subject} aus Planer entfernen`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="liquid-glass rounded-3xl p-6 lg:col-span-4">
            <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">Termin eintragen</h2>
            <form onSubmit={handleAddPlan} className="mt-4 space-y-3">
              <div>
                <label htmlFor="plan-day" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Wochentag
                </label>
                <select
                  id="plan-day"
                  value={planDay}
                  onChange={(e) => setPlanDay(e.target.value as PlannerEntry['day'])}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {(['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'] as const).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="plan-time" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Uhrzeit
                </label>
                <input
                  id="plan-time"
                  type="text"
                  value={planTime}
                  onChange={(e) => setPlanTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="plan-subject" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Fach / Inhalt
                </label>
                <input
                  id="plan-subject"
                  type="text"
                  value={planSubject}
                  onChange={(e) => setPlanSubject(e.target.value)}
                  placeholder="z. B. Anatomie Wiederholung"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="plan-room" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Raum
                  </label>
                  <input
                    id="plan-room"
                    type="text"
                    value={planRoom}
                    onChange={(e) => setPlanRoom(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="plan-kind" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Typ
                  </label>
                  <select
                    id="plan-kind"
                    value={planKind}
                    onChange={(e) => setPlanKind(e.target.value as PlannerEntry['kind'])}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Unterricht">Unterricht</option>
                    <option value="Praxis">Praxis</option>
                    <option value="Klausur">Klausur</option>
                    <option value="Lernblock">Lernblock</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#1565A0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115385]"
              >
                Zum Schulplaner hinzufügen
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SECTION 5: KI-LERNZENTRUM (TUTOR + SCANNER + POWERPOINT + LERNKARTEN + AUFGABEN) */}
      {section === 'learning' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/80 p-1 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
              {(
                [
                  { id: 'ai', label: 'Gemini KI-Tutor' },
                  { id: 'scanner', label: 'Buch- & Blatt-Scanner' },
                  { id: 'slides', label: 'PowerPoint-Generator' },
                  { id: 'flashcards', label: 'Lernkarten' },
                  { id: 'tasks', label: 'Aufgaben' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeLearningTab(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    learningTab === tab.id
                      ? 'bg-[#0F1E2E] text-white dark:bg-[#1565A0]'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {(learningTab === 'ai' || learningTab === 'flashcards') && (
              <div className="flex items-center gap-2">
                <label htmlFor="ai-subject-ctx" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Ordner-Kontext:
                </label>
                <select
                  id="ai-subject-ctx"
                  value={aiSubjectId}
                  onChange={(e) => onChangeAiSubjectId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-semibold text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {learningTab === 'ai' && (
            <div className="liquid-glass rounded-3xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-4 dark:border-slate-700/60">
                <div>
                  <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                    SchulOrdner AI Tutor
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Antwortet direkt auf Basis deiner Notizen im Fach „
                    {subjects.find((s) => s.id === aiSubjectId)?.name}“
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {onlineBlocked && (
                    <span className="text-xs font-semibold text-red-700 dark:text-red-400">
                      WLAN im Schulmodus deaktiviert
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onResetChat}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Neuer Chat</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 max-h-[380px] space-y-3 overflow-y-auto pr-1">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'ml-auto max-w-2xl bg-[#1565A0] text-white'
                        : 'mr-auto max-w-2xl border border-slate-200/80 bg-white/90 text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800/85 dark:text-slate-100'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    <p
                      className={`mt-1.5 text-[11px] font-mono-tabular ${
                        msg.role === 'user' ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {msg.role === 'user' ? 'Du' : 'SchulOrdner AI'} · {msg.timestamp}
                    </p>
                  </div>
                ))}
                {chatLoading && (
                  <div className="mr-auto flex max-w-xs items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                    <span>Erstelle Erklärung…</span>
                  </div>
                )}
              </div>

              {chatError && (
                <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300" role="alert">
                  {chatError}
                </p>
              )}

              <form onSubmit={handleSendChatSubmit} className="mt-4 flex gap-3 border-t border-slate-200/70 pt-4 dark:border-slate-700/60">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Frage stellen, z. B. Erkläre mir den Unterschied zwischen Systole und Diastole…"
                  aria-label="Nachricht an SchulOrdner AI"
                  className="flex-1 rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1565A0] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#115385] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Senden</span>
                </button>
              </form>
            </div>
          )}

          {learningTab === 'scanner' && (
            <WorkspaceScannerPanel
              subjects={subjects}
              books={books}
              selectedSubjectId={aiSubjectId}
              onChangeSubjectId={onChangeAiSubjectId}
              onlineBlocked={onlineBlocked}
              cameraAllowed={cameraAllowed}
              onLogError={onLogError}
              onSaveScannedDoc={(doc) => {
                const createdId = onAddDocument(doc);
                onChangeSelectedSubjectId(doc.subjectId);
                setSelectedDocId(createdId);
              }}
            />
          )}

          {learningTab === 'slides' && (
            <WorkspaceSlidesPanel
              subjects={subjects}
              documents={documents}
              selectedSubjectId={aiSubjectId}
              onChangeSubjectId={onChangeAiSubjectId}
              onlineBlocked={onlineBlocked}
              onLogError={onLogError}
              onSavePresentationDoc={(doc) => {
                const createdId = onAddDocument(doc);
                onChangeSelectedSubjectId(doc.subjectId);
                setSelectedDocId(createdId);
              }}
            />
          )}

          {learningTab === 'flashcards' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="liquid-glass rounded-3xl p-6 lg:col-span-7">
                {activeCard ? (
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{activeCard.subject}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-tabular">
                          Karte {safeCardIndex + 1} von {flashcards.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteFlashcard(activeCard.id);
                            setCardFlipped(false);
                            setCardIndex(0);
                          }}
                          aria-label="Lernkarte löschen"
                          className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCardFlipped((f) => !f)}
                      className="mt-4 flex min-h-[220px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/85 p-8 text-center transition-colors hover:border-[#1565A0]/40 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-sky-400/50"
                    >
                      <span className="text-xs font-semibold text-[#1565A0] dark:text-sky-400">
                        {cardFlipped ? 'Antwort' : 'Prüfungsfrage (Klicken zum Umdrehen)'}
                      </span>
                      <p className="mt-3 text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                        {cardFlipped ? activeCard.back : activeCard.front}
                      </p>
                      {!cardFlipped && activeCard.hint && (
                        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                          Hinweis: {activeCard.hint}
                        </p>
                      )}
                    </button>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCardFlipped(false);
                            setCardIndex((i) => (i - 1 + flashcards.length) % flashcards.length);
                          }}
                          aria-label="Vorherige Karte"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Zurück</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCardFlipped((f) => !f)}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Karte wenden</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onToggleFlashcardMastered(activeCard.id);
                            setCardFlipped(false);
                            setCardIndex((i) => i + 1);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115385]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{activeCard.mastered ? 'Als offen markieren' : 'Gewusst'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCardFlipped(false);
                            setCardIndex((i) => i + 1);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <span>Nächste</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Noch keine Lernkarten vorhanden. Erstelle rechts 4 neue Karten mit Gemini.
                  </p>
                )}
              </div>

              <div className="liquid-glass rounded-3xl p-6 lg:col-span-5">
                <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                  Karten mit Gemini erzeugen
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Erstellt 4 neue Prüfungs-Lernkarten passend zum gewählten Fachordner.
                </p>

                <form onSubmit={handleGenerateFlashcards} className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="fc-topic" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Schwerpunkt-Thema (optional)
                    </label>
                    <input
                      id="fc-topic"
                      type="text"
                      value={genTopic}
                      onChange={(e) => setGenTopic(e.target.value)}
                      placeholder="z. B. Herzklappen oder Händedesinfektion"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  {genError && (
                    <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/60 dark:text-red-300">
                      {genError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={genLoading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1565A0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115385] disabled:opacity-50"
                  >
                    {genLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Generiere 4 Karten…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        <span>4 Lernkarten generieren</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}

          {learningTab === 'tasks' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="liquid-glass rounded-3xl p-6 lg:col-span-8">
                <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">Aufgabenliste</h2>
                <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {tasks.length === 0 ? (
                    <li className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      Keine Aufgaben vorhanden.
                    </li>
                  ) : (
                    tasks.map((task) => (
                      <li key={task.id} className="flex items-center justify-between gap-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className="flex min-w-0 flex-1 items-start gap-3 text-left"
                        >
                          {task.done ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold ${
                                task.done
                                  ? 'text-slate-400 line-through dark:text-slate-500'
                                  : 'text-[#0F1E2E] dark:text-slate-100'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {task.subject} · Fällig: {task.dueDate} · Priorität: {task.priority}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`${task.title} löschen`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div className="liquid-glass rounded-3xl p-6 lg:col-span-4">
                <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">Neue Aufgabe</h2>
                <form onSubmit={handleAddTaskSubmit} className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="task-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Aufgabe
                    </label>
                    <input
                      id="task-title"
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="z. B. Arbeitsblatt H-03 ausfüllen"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="task-subject" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Fach
                    </label>
                    <select
                      id="task-subject"
                      value={newTaskSubject}
                      onChange={(e) => setNewTaskSubject(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="task-due" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                        Fälligkeit
                      </label>
                      <input
                        id="task-due"
                        type="text"
                        value={newTaskDue}
                        onChange={(e) => setNewTaskDue(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label htmlFor="task-prio" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                        Priorität
                      </label>
                      <select
                        id="task-prio"
                        value={newTaskPriority}
                        onChange={(e) => setNewTaskPriority(e.target.value as StudyTask['priority'])}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="Normal">Normal</option>
                        <option value="Hoch">Hoch</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#1565A0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115385]"
                  >
                    Aufgabe speichern
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 6: DOSIS & RECHNER */}
      {section === 'calculator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="liquid-glass rounded-3xl p-6">
              <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                Infusionsgeschwindigkeit & Tropfenzahl
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Formel: (Volumen in ml × Tropffaktor) ÷ (Laufzeit in Stunden × 60 Minuten)
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="inf-vol" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Volumen (ml)
                  </label>
                  <input
                    id="inf-vol"
                    type="number"
                    min="1"
                    step="any"
                    value={infusionVolumeMl}
                    onChange={(e) => setInfusionVolumeMl(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="inf-hrs" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Laufzeit (Stunden)
                  </label>
                  <input
                    id="inf-hrs"
                    type="number"
                    min="0.1"
                    step="any"
                    value={infusionHours}
                    onChange={(e) => setInfusionHours(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="inf-drop" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Tropffaktor (Tr/ml)
                  </label>
                  <select
                    id="inf-drop"
                    value={dropFactor}
                    onChange={(e) => setDropFactor(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="20">20 (Standard)</option>
                    <option value="15">15 (Blut/Makro)</option>
                    <option value="60">60 (Mikro-Tropf)</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="liquid-glass-subtle rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Laufrate (Pumpe)</p>
                  <p className="mt-1 text-2xl font-bold text-[#1565A0] font-mono-tabular dark:text-sky-400">
                    {validInfusion ? `${mlPerHour.toFixed(1)} ml/h` : '–'}
                  </p>
                </div>
                <div className="liquid-glass-subtle rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tropfenzahl</p>
                  <p className="mt-1 text-2xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                    {validInfusion ? `${Math.round(dropsPerMin)} Tr/min` : '–'}
                  </p>
                </div>
              </div>
            </section>

            <section className="liquid-glass rounded-3xl p-6">
              <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                Wirkstoff-Dosierung nach Körpergewicht
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Berechnet Gesamtdosis (mg) und benötigtes Injektionsvolumen (ml)
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="dose-kg" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Gewicht (kg)
                  </label>
                  <input
                    id="dose-kg"
                    type="number"
                    min="1"
                    step="any"
                    value={doseWeightKg}
                    onChange={(e) => setDoseWeightKg(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="dose-mgkg" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Dosis (mg/kg)
                  </label>
                  <input
                    id="dose-mgkg"
                    type="number"
                    min="0.1"
                    step="any"
                    value={dosePerKg}
                    onChange={(e) => setDosePerKg(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="dose-conc" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Konzentration (mg/ml)
                  </label>
                  <input
                    id="dose-conc"
                    type="number"
                    min="0.1"
                    step="any"
                    value={concentrationMgMl}
                    onChange={(e) => setConcentrationMgMl(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="liquid-glass-subtle rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Gesamtdosis</p>
                  <p className="mt-1 text-2xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                    {validDose ? `${totalDoseMg.toFixed(1)} mg` : '–'}
                  </p>
                </div>
                <div className="liquid-glass-subtle rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Applikationsvolumen</p>
                  <p className="mt-1 text-2xl font-bold text-[#1565A0] font-mono-tabular dark:text-sky-400">
                    {validDose ? `${volumeToAdministerMl.toFixed(2)} ml` : '–'}
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div className="liquid-glass rounded-3xl p-6 lg:col-span-5">
            <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">Taschenrechner</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Schnellrechner für Unterricht & Klausuren
            </p>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-white/85 p-4 text-right dark:border-slate-700 dark:bg-slate-800">
              <p className="min-h-4 text-xs text-slate-500 font-mono-tabular dark:text-slate-400">
                {calcPrev !== null && calcOp ? `${calcPrev} ${calcOp}` : '\u00A0'}
              </p>
              <p className="mt-1 truncate text-3xl font-bold text-[#0F1E2E] font-mono-tabular dark:text-slate-100">
                {calcDisplay}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2.5">
              {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '=', '+'].map(
                (key) => {
                  const isOp = key === '+' || key === '-' || key === '×' || key === '÷';
                  const isEq = key === '=';
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (isEq) handleCalcEquals();
                        else if (isOp) handleCalcOp(key);
                        else handleCalcDigit(key);
                      }}
                      className={`h-12 rounded-xl border text-base font-semibold font-mono-tabular transition-colors ${
                        isEq
                          ? 'border-[#1565A0] bg-[#1565A0] text-white hover:bg-[#115385]'
                          : isOp
                            ? 'border-slate-200 bg-white/85 text-[#1565A0] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-sky-400 dark:hover:bg-slate-700'
                            : 'border-slate-200 bg-white text-[#0F1E2E] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {key}
                    </button>
                  );
                }
              )}
              <button
                type="button"
                onClick={handleCalcClear}
                className="col-span-4 h-11 rounded-xl border border-slate-200 bg-white/85 text-xs font-semibold text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Zurücksetzen (AC)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
