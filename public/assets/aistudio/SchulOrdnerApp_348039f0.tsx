import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  Clock,
  FileText,
  Folder,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  BookPage,
  LearningHistoryEntry,
  PflegiasDocument,
  PlannerLesson,
  SchoolTask,
  StudyCard,
  Subject,
  Worksheet,
} from '../types/os';

export type SchoolTab =
  | 'Dashboard'
  | 'Ordner'
  | 'Lernzentrum'
  | 'Schulplaner'
  | 'Pflegias'
  | 'Lernhistorie';

interface SchulOrdnerAppProps {
  initialTab?: SchoolTab;
  initialLearnSub?: 'Aufgaben' | 'Lernkarten' | 'KI-Assistent';
  tabRequestKey?: number;
  aiEnabled: boolean;
  authToken?: string | null;
  subjects: Subject[];
  notesBySubject: Record<string, string[]>;
  bookPagesBySubject: Record<string, BookPage[]>;
  worksheetsBySubject: Record<string, Worksheet[]>;
  tasks: SchoolTask[];
  cards: StudyCard[];
  lessons: PlannerLesson[];
  pflegiasDocs: PflegiasDocument[];
  history: LearningHistoryEntry[];
  onAddSubject: (name: string, color: string) => void;
  onUpdateNote: (subject: string, text: string) => void;
  onAddBookPage: (subject: string, page: BookPage) => void;
  onAddWorksheet: (subject: string, ws: Worksheet) => void;
  onToggleTask: (id: string) => void;
  onAddTask: (task: SchoolTask) => void;
  onDeleteTask: (id: string) => void;
  onAddCard: (card: StudyCard) => void;
  onAddCardsBatch: (newCards: StudyCard[]) => void;
  onAddLesson: (lesson: PlannerLesson) => void;
  onDeleteLesson: (id: string) => void;
  onAddPflegias: (doc: PflegiasDocument) => void;
  onDeletePflegias: (id: string) => void;
  onAddHistory: (entry: LearningHistoryEntry) => void;
}

export const SchulOrdnerApp: React.FC<SchulOrdnerAppProps> = ({
  initialTab = 'Dashboard',
  initialLearnSub = 'Aufgaben',
  tabRequestKey = 0,
  aiEnabled,
  authToken,
  subjects,
  notesBySubject,
  bookPagesBySubject,
  worksheetsBySubject,
  tasks,
  cards,
  lessons,
  pflegiasDocs,
  history,
  onAddSubject,
  onUpdateNote,
  onAddBookPage,
  onAddWorksheet,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onAddCard,
  onAddCardsBatch,
  onAddLesson,
  onDeleteLesson,
  onAddPflegias,
  onDeletePflegias,
  onAddHistory,
}) => {
  const [tab, setTab] = useState<SchoolTab>(initialTab);
  const [selectedSubject, setSelectedSubject] = useState<string>(subjects[0]?.name ?? '');
  const [query, setQuery] = useState('');

  // Folder subtab
  const [folderSub, setFolderSub] = useState<'Notizen' | 'Schulbuch' | 'Arbeitsblätter'>('Notizen');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageText, setNewPageText] = useState('');
  const [newWsTitle, setNewWsTitle] = useState('');
  const [newWsText, setNewWsText] = useState('');
  const [newWsSolution, setNewWsSolution] = useState('');

  // Learning center state
  const [learnSub, setLearnSub] = useState<'Aufgaben' | 'Lernkarten' | 'KI-Assistent'>(
    initialLearnSub
  );

  useEffect(() => {
    if (tabRequestKey > 0) {
      setTab(initialTab);
      setLearnSub(initialLearnSub);
    }
  }, [tabRequestKey, initialTab, initialLearnSub]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [cardIdx, setCardIdx] = useState(0);
  const [cardReveal, setCardReveal] = useState(false);
  const [cardFront, setCardFront] = useState('');
  const [cardBack, setCardBack] = useState('');

  // AI assistant state
  const [aiMode, setAiMode] = useState('Doppel-Lösung (Arbeitsblatt + Internet)');
  const [aiSource, setAiSource] = useState('');
  const [aiExtra, setAiExtra] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  // Planner state
  const [plannerSub, setPlannerSub] = useState<'Stundenplan' | 'Aufgaben'>('Stundenplan');
  const [lessonDay, setLessonDay] = useState(1);
  const [lessonStart, setLessonStart] = useState('08:00');
  const [lessonEnd, setLessonEnd] = useState('09:30');
  const [lessonRoom, setLessonRoom] = useState('');

  // Pflegias state
  const [pfName, setPfName] = useState('');
  const [pfCe, setPfCe] = useState('CE 01');

  const totalNotes = Object.values(notesBySubject).reduce((acc, l) => acc + l.length, 0);
  const totalBookPages = Object.values(bookPagesBySubject).reduce((acc, l) => acc + l.length, 0);
  const totalWorksheets = Object.values(worksheetsBySubject).reduce((acc, l) => acc + l.length, 0);

  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const results: Array<{ category: string; title: string; subject: string; dest: SchoolTab }> =
      [];
    subjects.forEach((s) => {
      if (s.name.toLowerCase().includes(term)) {
        results.push({ category: 'Fach', title: s.name, subject: s.name, dest: 'Ordner' });
      }
    });
    Object.entries(bookPagesBySubject).forEach(([subj, pages]) => {
      pages.forEach((p) => {
        if (p.title.toLowerCase().includes(term) || p.text.toLowerCase().includes(term)) {
          results.push({ category: 'Schulbuch', title: p.title, subject: subj, dest: 'Ordner' });
        }
      });
    });
    Object.entries(worksheetsBySubject).forEach(([subj, list]) => {
      list.forEach((w) => {
        if (w.title.toLowerCase().includes(term) || w.text.toLowerCase().includes(term)) {
          results.push({
            category: 'Arbeitsblatt',
            title: w.title,
            subject: subj,
            dest: 'Ordner',
          });
        }
      });
    });
    return results.slice(0, 12);
  }, [query, subjects, bookPagesBySubject, worksheetsBySubject]);

  const runAiMaterial = async () => {
    if (!aiEnabled) {
      setAiError('KI-Lernassistent ist in den Schulmodus-Freigaben aktuell deaktiviert.');
      return;
    }
    if (!aiSource.trim()) {
      setAiError('Bitte füge zuerst Lernstoff oder eine Aufgabe ein.');
      return;
    }
    setAiBusy(true);
    setAiError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/ai/material', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: aiMode,
          subject: selectedSubject,
          source: aiSource,
          extra: aiExtra,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || data.error) {
        setAiError(data.error || 'Fehler bei der KI-Anfrage.');
      } else if (data.text) {
        setAiResult(data.text);
        onAddHistory({
          id: `h_${Date.now()}`,
          title: `${aiMode} (${selectedSubject})`,
          subject: selectedSubject,
          mode: aiMode,
          createdAt: 'Gerade eben',
        });
      }
    } catch {
      setAiError('Netzwerkfehler beim Verbinden mit dem KI-Server.');
    } finally {
      setAiBusy(false);
    }
  };

  const runAiCards = async () => {
    if (!aiEnabled) {
      setAiError('KI-Lernassistent ist in den Schulmodus-Freigaben aktuell deaktiviert.');
      return;
    }
    if (!aiSource.trim()) {
      setAiError('Bitte füge Lernstoff für die Lernkarten ein.');
      return;
    }
    setAiBusy(true);
    setAiError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/ai/cards', {
        method: 'POST',
        headers,
        body: JSON.stringify({ subject: selectedSubject, source: aiSource }),
      });
      const data = (await res.json()) as {
        cards?: Array<{ question: string; answer: string; sourceType: string }>;
        error?: string;
      };
      if (!res.ok || data.error) {
        setAiError(data.error || 'Fehler beim Erstellen der Lernkarten.');
      } else if (data.cards && data.cards.length > 0) {
        const mapped: StudyCard[] = data.cards.map((c, idx) => ({
          id: `ai_c_${Date.now()}_${idx}`,
          subject: selectedSubject,
          front: c.question,
          back: `${c.answer} (${c.sourceType})`,
        }));
        onAddCardsBatch(mapped);
        setAiResult(`${mapped.length} neue Lernkarten erstellt & für die Watch synchronisiert.`);
      }
    } catch {
      setAiError('Netzwerkfehler beim Erstellen der Lernkarten.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#F4F7F4] text-[#142B2A]">
      {/* Top School App Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE7] bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          {tab !== 'Dashboard' && (
            <button
              type="button"
              onClick={() => setTab('Dashboard')}
              className="rounded-xl p-1.5 text-[#167A68] hover:bg-[#E7F3ED]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#145F55] to-[#2C9B7D] text-lg font-black text-white">
            S
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-tight text-[#142B2A]">
              SchulOrdner AI
            </div>
            <div className="text-[11px] text-[#71817D]">Dein PFA-Lernworkspace · NRW</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['Dashboard', 'Start'],
              ['Ordner', 'Ordner'],
              ['Lernzentrum', 'Lernen'],
              ['Schulplaner', 'Planer'],
              ['Pflegias', 'Pflegias'],
              ['Lernhistorie', 'Verlauf'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                tab === id
                  ? 'bg-[#167A68] text-white'
                  : 'bg-[#F4F7F4] text-[#71817D] hover:text-[#142B2A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {tab === 'Dashboard' && (
          <div className="mx-auto max-w-4xl space-y-5">
            {/* Hero */}
            <div className="rounded-[24px] bg-gradient-to-br from-[#123F3B] via-[#176E60] to-[#27927A] p-6 text-white shadow-lg">
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold tracking-wider text-[#D8F4E9]">
                PFLEGEFACHASSISTENZ · DEIN LERNPLATZ
              </span>
              <h2 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">
                Sicher lernen. Gut vorbereitet sein.
              </h2>
              <p className="mt-1.5 text-xs text-white/85">
                Unterlagen, Pflegias-Inhalte und Lernhilfen an einem Ort.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab('Pflegias')}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#145F55]"
                >
                  Pflegias öffnen
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('Lernzentrum');
                    setLearnSub('KI-Assistent');
                  }}
                  className="rounded-xl border border-white/60 px-4 py-2 text-xs font-bold text-white"
                >
                  KI-Assistent starten
                </button>
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
                <div className="text-2xl font-extrabold">{totalWorksheets}</div>
                <div className="text-[11px] text-[#71817D]">Arbeitsblätter</div>
              </div>
              <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
                <div className="text-2xl font-extrabold">{totalBookPages}</div>
                <div className="text-[11px] text-[#71817D]">Buchseiten</div>
              </div>
              <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
                <div className="text-2xl font-extrabold">{totalNotes}</div>
                <div className="text-[11px] text-[#71817D]">Notizen</div>
              </div>
            </div>

            {/* Quick tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { title: 'Pflegias-Bibliothek', sub: 'Buch und Fachwissen', dest: 'Pflegias' as const, icon: BookOpen },
                { title: 'KI-Lernassistent', sub: 'Erklären und verstehen', dest: 'Lernzentrum' as const, icon: Sparkles },
                { title: 'Schulbuch & Notizen', sub: 'Eigene Unterlagen', dest: 'Ordner' as const, icon: Folder },
                { title: 'Schulplaner', sub: 'Termine und Stundenplan', dest: 'Schulplaner' as const, icon: Calendar },
                { title: 'Lernfortschritt', sub: 'Deine Lernhistorie', dest: 'Lernhistorie' as const, icon: Clock },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setTab(item.dest)}
                    className="flex flex-col items-start gap-2 rounded-2xl border border-[#E5ECE7] bg-white p-4 text-left transition hover:border-[#167A68]"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#167A68]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="text-xs font-bold">{item.title}</div>
                    <div className="text-[11px] text-[#71817D]">{item.sub}</div>
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
              <div className="mb-2 text-sm font-bold">Suche in Unterlagen</div>
              <div className="flex items-center gap-2 rounded-xl border border-[#E5ECE7] bg-[#F4F7F4] px-3 py-2">
                <Search className="h-4 w-4 text-[#167A68]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Begriff, Thema oder CE suchen …"
                  className="flex-1 bg-transparent text-xs outline-none"
                />
              </div>
              {query.trim() && (
                <div className="mt-3 space-y-1.5">
                  {searchResults.length === 0 ? (
                    <p className="text-xs text-[#71817D]">Keine Treffer gefunden.</p>
                  ) : (
                    searchResults.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSelectedSubject(r.subject);
                          setTab(r.dest);
                        }}
                        className="flex w-full items-center justify-between rounded-xl bg-[#F4F7F4] px-3 py-2 text-left text-xs hover:bg-[#E7F3ED]"
                      >
                        <span className="font-semibold">{r.title}</span>
                        <span className="text-[10px] text-[#71817D]">
                          {r.category} · {r.subject}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'Ordner' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {subjects.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setSelectedSubject(s.name)}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    selectedSubject === s.name
                      ? 'bg-[#142B2A] text-white'
                      : 'border border-[#E5ECE7] bg-white text-[#142B2A]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </button>
              ))}
              <div className="flex items-center gap-1">
                <input
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="+ Neues Fach"
                  className="w-28 rounded-xl border border-[#E5ECE7] bg-white px-2.5 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newSubjectName.trim()) {
                      onAddSubject(newSubjectName.trim(), '#3978D4');
                      setSelectedSubject(newSubjectName.trim());
                      setNewSubjectName('');
                    }
                  }}
                  className="rounded-xl bg-[#167A68] px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              {(['Notizen', 'Schulbuch', 'Arbeitsblätter'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setFolderSub(sub)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                    folderSub === sub
                      ? 'bg-[#167A68] text-white'
                      : 'border border-[#E5ECE7] bg-white text-[#71817D]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>

            {folderSub === 'Notizen' && (
              <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
                <div className="mb-2 text-sm font-bold">Collegeblock · {selectedSubject}</div>
                <textarea
                  value={(notesBySubject[selectedSubject] ?? [''])[0]}
                  onChange={(e) => onUpdateNote(selectedSubject, e.target.value)}
                  rows={8}
                  placeholder="Notizen für dieses Fach eingeben …"
                  className="w-full rounded-xl border border-[#E5ECE7] bg-[#F9F7F1] p-3 text-xs leading-relaxed outline-none"
                />
              </div>
            )}

            {folderSub === 'Schulbuch' && (
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4 space-y-2">
                  <div className="text-xs font-bold">Neue Schulbuchseite</div>
                  <input
                    value={newPageTitle}
                    onChange={(e) => setNewPageTitle(e.target.value)}
                    placeholder="Seitentitel"
                    className="w-full rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <textarea
                    value={newPageText}
                    onChange={(e) => setNewPageText(e.target.value)}
                    rows={3}
                    placeholder="Inhalt / Zusammenfassung"
                    className="w-full rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newPageTitle.trim()) return;
                      onAddBookPage(selectedSubject, {
                        id: `bp_${Date.now()}`,
                        number: (bookPagesBySubject[selectedSubject]?.length ?? 0) + 1,
                        title: newPageTitle.trim(),
                        text: newPageText.trim(),
                      });
                      setNewPageTitle('');
                      setNewPageText('');
                    }}
                    className="rounded-xl bg-[#167A68] px-4 py-2 text-xs font-bold text-white"
                  >
                    Seite speichern
                  </button>
                </div>

                {(bookPagesBySubject[selectedSubject] ?? []).map((p) => (
                  <div key={p.id} className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
                    <div className="text-xs font-bold text-[#167A68]">
                      Seite {p.number} · {p.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#142B2A]">{p.text}</p>
                  </div>
                ))}
              </div>
            )}

            {folderSub === 'Arbeitsblätter' && (
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4 space-y-2">
                  <div className="text-xs font-bold">Neues Arbeitsblatt</div>
                  <input
                    value={newWsTitle}
                    onChange={(e) => setNewWsTitle(e.target.value)}
                    placeholder="Titel des Arbeitsblatts"
                    className="w-full rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <textarea
                    value={newWsText}
                    onChange={(e) => setNewWsText(e.target.value)}
                    rows={2}
                    placeholder="Aufgabenstellung"
                    className="w-full rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <input
                    value={newWsSolution}
                    onChange={(e) => setNewWsSolution(e.target.value)}
                    placeholder="Lösung (optional)"
                    className="w-full rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newWsTitle.trim()) return;
                      onAddWorksheet(selectedSubject, {
                        id: `ws_${Date.now()}`,
                        title: newWsTitle.trim(),
                        text: newWsText.trim(),
                        solution: newWsSolution.trim(),
                      });
                      setNewWsTitle('');
                      setNewWsText('');
                      setNewWsSolution('');
                    }}
                    className="rounded-xl bg-[#167A68] px-4 py-2 text-xs font-bold text-white"
                  >
                    Arbeitsblatt speichern
                  </button>
                </div>

                {(worksheetsBySubject[selectedSubject] ?? []).map((ws) => (
                  <div key={ws.id} className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
                    <div className="text-xs font-bold">{ws.title}</div>
                    <p className="mt-1 text-xs text-[#142B2A]">{ws.text}</p>
                    {ws.solution && (
                      <p className="mt-2 rounded-xl bg-[#E7F3ED] p-2.5 text-xs text-[#145F55]">
                        <strong>Lösung:</strong> {ws.solution}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'Lernzentrum' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex gap-2">
              {(['Aufgaben', 'Lernkarten', 'KI-Assistent'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setLearnSub(sub)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold ${
                    learnSub === sub
                      ? 'bg-[#167A68] text-white'
                      : 'border border-[#E5ECE7] bg-white text-[#71817D]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>

            {learnSub === 'Aufgaben' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E5ECE7] bg-white p-4">
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Neue Hausaufgabe …"
                    className="min-w-[180px] flex-1 rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <input
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    placeholder="Fällig (TT.MM.JJJJ)"
                    className="w-36 rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!taskTitle.trim()) return;
                      onAddTask({
                        id: `t_${Date.now()}`,
                        subject: selectedSubject,
                        title: taskTitle.trim(),
                        details: '',
                        dueDate: taskDue.trim() || 'Ohne Datum',
                        done: false,
                      });
                      setTaskTitle('');
                      setTaskDue('');
                    }}
                    className="rounded-xl bg-[#167A68] px-4 py-2 text-xs font-bold text-white"
                  >
                    + Aufgabe
                  </button>
                </div>

                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-2xl border border-[#E5ECE7] bg-white p-4"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleTask(t.id)}
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          t.done
                            ? 'border-[#167A68] bg-[#167A68] text-white'
                            : 'border-[#71817D]/40'
                        }`}
                      >
                        {t.done && <Check className="h-3.5 w-3.5" />}
                      </button>
                      <div>
                        <div className={`text-xs font-bold ${t.done ? 'line-through opacity-50' : ''}`}>
                          {t.title}
                        </div>
                        <div className="text-[11px] text-[#71817D]">
                          {t.subject} · {t.dueDate}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      className="rounded-lg p-1.5 text-[#71817D] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {learnSub === 'Lernkarten' && (
              <div className="space-y-4">
                {cards.length > 0 && (
                  <div className="rounded-2xl border border-[#E5ECE7] bg-white p-6 text-center">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#167A68]">
                      {cards[Math.min(cardIdx, cards.length - 1)].subject} · Karte{' '}
                      {Math.min(cardIdx, cards.length - 1) + 1} / {cards.length}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCardReveal((r) => !r)}
                      className="my-4 w-full rounded-2xl bg-[#F4F7F4] p-6 transition hover:bg-[#E7F3ED]"
                    >
                      <div className="mb-1 text-[10px] font-bold text-[#71817D]">
                        {cardReveal ? 'ANTWORT' : 'FRAGE'}
                      </div>
                      <p className="text-sm font-bold text-[#142B2A]">
                        {cardReveal
                          ? cards[Math.min(cardIdx, cards.length - 1)].back
                          : cards[Math.min(cardIdx, cards.length - 1)].front}
                      </p>
                    </button>
                    <div className="flex justify-center gap-3">
                      <button
                        type="button"
                        disabled={cardIdx <= 0}
                        onClick={() => {
                          setCardIdx((i) => Math.max(0, i - 1));
                          setCardReveal(false);
                        }}
                        className="rounded-xl border border-[#E5ECE7] px-4 py-1.5 text-xs font-bold disabled:opacity-40"
                      >
                        Zurück
                      </button>
                      <button
                        type="button"
                        disabled={cardIdx >= cards.length - 1}
                        onClick={() => {
                          setCardIdx((i) => Math.min(cards.length - 1, i + 1));
                          setCardReveal(false);
                        }}
                        className="rounded-xl bg-[#167A68] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-40"
                      >
                        Nächste
                      </button>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-[#E5ECE7] bg-white p-4 space-y-2">
                  <div className="text-xs font-bold">Neue Lernkarte (synchronisiert mit Watch)</div>
                  <input
                    value={cardFront}
                    onChange={(e) => setCardFront(e.target.value)}
                    placeholder="Frage / Begriff"
                    className="w-full rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <input
                    value={cardBack}
                    onChange={(e) => setCardBack(e.target.value)}
                    placeholder="Antwort / Erklärung"
                    className="w-full rounded-xl border border-[#E5ECE7] px-3 py-2 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!cardFront.trim() || !cardBack.trim()) return;
                      onAddCard({
                        id: `c_${Date.now()}`,
                        subject: selectedSubject,
                        front: cardFront.trim(),
                        back: cardBack.trim(),
                      });
                      setCardFront('');
                      setCardBack('');
                    }}
                    className="rounded-xl bg-[#167A68] px-4 py-2 text-xs font-bold text-white"
                  >
                    Lernkarte speichern
                  </button>
                </div>
              </div>
            )}

            {learnSub === 'KI-Assistent' && (
              <div className="space-y-3 rounded-2xl border border-[#E5ECE7] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold">KI-Lernassistent (SchulOrdner AI)</h3>
                    <p className="text-[11px] text-[#71817D]">
                      Fach: {selectedSubject} · Erklärungen, Quizze &amp; Watch-Lernkarten
                    </p>
                  </div>
                  <select
                    value={aiMode}
                    onChange={(e) => setAiMode(e.target.value)}
                    className="rounded-xl border border-[#E5ECE7] bg-[#F4F7F4] px-3 py-1.5 text-xs font-semibold outline-none"
                  >
                    <option value="Doppel-Lösung (Arbeitsblatt + Internet)">
                      Doppel-Lösung (Arbeitsblatt + Internet)
                    </option>
                    <option value="Zusammenfassung">Zusammenfassung</option>
                    <option value="Quiz">Quiz</option>
                    <option value="Einfach erklären">Einfach erklären</option>
                    <option value="Lernplan">Lernplan</option>
                  </select>
                </div>

                <textarea
                  value={aiSource}
                  onChange={(e) => setAiSource(e.target.value)}
                  rows={5}
                  placeholder="Lernstoff, Aufgabe oder Text aus dem Arbeitsblatt hier einfügen …"
                  className="w-full rounded-xl border border-[#E5ECE7] bg-[#F4F7F4] p-3 text-xs outline-none"
                />
                <input
                  value={aiExtra}
                  onChange={(e) => setAiExtra(e.target.value)}
                  placeholder="Zusätzlicher Hinweis (optional, z. B. Klasse / Fokus)"
                  className="w-full rounded-xl border border-[#E5ECE7] bg-[#F4F7F4] px-3 py-2 text-xs outline-none"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={runAiMaterial}
                    className="rounded-xl bg-[#167A68] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {aiBusy ? 'Erstelle Antwort …' : 'Mit KI erklären'}
                  </button>
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={runAiCards}
                    className="rounded-xl border border-[#167A68] px-4 py-2 text-xs font-bold text-[#167A68] disabled:opacity-50"
                  >
                    Lernkarten für Watch generieren
                  </button>
                </div>

                {aiError && (
                  <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                    {aiError}
                  </div>
                )}

                {aiResult && (
                  <div className="whitespace-pre-wrap rounded-xl border border-[#E5ECE7] bg-[#F9F7F1] p-4 text-xs leading-relaxed text-[#142B2A]">
                    {aiResult}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'Schulplaner' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex gap-2">
              {(['Stundenplan', 'Aufgaben'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setPlannerSub(sub)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold ${
                    plannerSub === sub
                      ? 'bg-[#252A4A] text-white'
                      : 'border border-[#E5ECE7] bg-white text-[#71817D]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>

            {plannerSub === 'Stundenplan' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5ECE7] bg-white p-4">
                  <select
                    value={lessonDay}
                    onChange={(e) => setLessonDay(Number(e.target.value))}
                    className="rounded-xl border border-[#E5ECE7] px-3 py-1.5 text-xs"
                  >
                    <option value={1}>Montag</option>
                    <option value={2}>Dienstag</option>
                    <option value={3}>Mittwoch</option>
                    <option value={4}>Donnerstag</option>
                    <option value={5}>Freitag</option>
                  </select>
                  <input
                    value={lessonStart}
                    onChange={(e) => setLessonStart(e.target.value)}
                    className="w-20 rounded-xl border border-[#E5ECE7] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={lessonEnd}
                    onChange={(e) => setLessonEnd(e.target.value)}
                    className="w-20 rounded-xl border border-[#E5ECE7] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={lessonRoom}
                    onChange={(e) => setLessonRoom(e.target.value)}
                    placeholder="Raum"
                    className="w-24 rounded-xl border border-[#E5ECE7] px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onAddLesson({
                        id: `l_${Date.now()}`,
                        day: lessonDay,
                        period: lessons.filter((l) => l.day === lessonDay).length + 1,
                        start: lessonStart,
                        end: lessonEnd,
                        subject: selectedSubject,
                        room: lessonRoom,
                      })
                    }
                    className="rounded-xl bg-[#252A4A] px-4 py-1.5 text-xs font-bold text-white"
                  >
                    + Stunde ({selectedSubject})
                  </button>
                </div>

                {[1, 2, 3, 4, 5].map((d) => {
                  const dayNames = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
                  const list = lessons.filter((l) => l.day === d);
                  return (
                    <div key={d} className="rounded-2xl border border-[#E5ECE7] bg-white p-4">
                      <div className="mb-2 text-xs font-bold text-[#252A4A]">{dayNames[d]}</div>
                      {list.length === 0 ? (
                        <p className="text-xs text-[#71817D]">Keine Unterrichtsstunden eingetragen.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {list.map((l) => (
                            <div
                              key={l.id}
                              className="flex items-center justify-between rounded-xl bg-[#F8F9FF] px-3 py-2 text-xs"
                            >
                              <div>
                                <strong>
                                  {l.start}–{l.end}
                                </strong>{' '}
                                · {l.subject} {l.room ? `(Raum ${l.room})` : ''}
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteLesson(l.id)}
                                className="text-[#71817D] hover:text-red-600"
                              >
                                Entfernen
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-2xl border border-[#E5ECE7] bg-white p-4 text-xs"
                  >
                    <span>
                      <strong>{t.title}</strong> ({t.subject} · {t.dueDate})
                    </span>
                    <span className={t.done ? 'text-[#167A68]' : 'text-[#71817D]'}>
                      {t.done ? 'Erledigt' : 'Offen'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'Pflegias' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="rounded-2xl bg-[#263B67] p-5 text-white">
              <h3 className="text-lg font-bold">Pflegias-Bibliothek</h3>
              <p className="mt-1 text-xs text-white/80">
                Sammle rechtmäßig verfügbare Pflegias-PDFs und ordne Kapitel den CE zu.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  value={pfName}
                  onChange={(e) => setPfName(e.target.value)}
                  placeholder="PDF-Name (z. B. Pflegias_CE02.pdf)"
                  className="rounded-xl bg-white/15 px-3 py-2 text-xs text-white placeholder:text-white/60 outline-none"
                />
                <input
                  value={pfCe}
                  onChange={(e) => setPfCe(e.target.value)}
                  placeholder="CE / Kapitel"
                  className="w-28 rounded-xl bg-white/15 px-3 py-2 text-xs text-white placeholder:text-white/60 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!pfName.trim()) return;
                    onAddPflegias({
                      id: `pf_${Date.now()}`,
                      name: pfName.trim(),
                      ce: pfCe.trim() || 'Noch nicht zugeordnet',
                      sizeLabel: 'Lokal verknüpft',
                      excerpt: 'Importiertes Fachbuch-Dokument für die Prüfungsvorbereitung.',
                    });
                    setPfName('');
                  }}
                  className="flex items-center gap-1 rounded-xl bg-[#E2B77C] px-4 py-2 text-xs font-bold text-[#26334F]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Hinzufügen
                </button>
              </div>
            </div>

            {pflegiasDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-start justify-between rounded-2xl border border-[#E5ECE7] bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-5 w-5 text-[#263B67]" />
                  <div>
                    <div className="text-xs font-bold">{doc.name}</div>
                    <div className="text-[11px] text-[#71817D]">
                      CE: {doc.ce} · {doc.sizeLabel}
                    </div>
                    <p className="mt-1 text-xs text-[#45536D]">{doc.excerpt}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePflegias(doc.id)}
                  className="text-xs font-semibold text-red-600"
                >
                  Entfernen
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'Lernhistorie' && (
          <div className="mx-auto max-w-4xl space-y-3">
            <h3 className="text-base font-bold">Lernhistorie</h3>
            {history.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-2xl border border-[#E5ECE7] bg-white p-4 text-xs"
              >
                <div>
                  <div className="font-bold">{h.title}</div>
                  <div className="text-[#71817D]">
                    {h.subject} · {h.mode}
                  </div>
                </div>
                <span className="text-[11px] text-[#71817D]">{h.createdAt}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
