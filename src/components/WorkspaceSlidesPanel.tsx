import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Presentation,
  Sparkles,
} from 'lucide-react';
import type { SlideDeck, StudyDocument, SubjectFolder } from '../types/os';
import { exportSlideDeckToPptx } from '../utils/pptxExport';

interface WorkspaceSlidesPanelProps {
  subjects: SubjectFolder[];
  documents: StudyDocument[];
  selectedSubjectId: string;
  onChangeSubjectId: (id: string) => void;
  onlineBlocked: boolean;
  onSavePresentationDoc: (doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => void;
  onLogError?: (source: string, message: string) => void;
}

export const WorkspaceSlidesPanel: React.FC<WorkspaceSlidesPanelProps> = ({
  subjects,
  documents,
  selectedSubjectId,
  onChangeSubjectId,
  onlineBlocked,
  onSavePresentationDoc,
  onLogError,
}) => {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deck, setDeck] = useState<SlideDeck | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!topic.trim()) {
      setError('Bitte gib ein Thema für deine Präsentation ein.');
      return;
    }
    if (onlineBlocked) {
      setError('WLAN/Internet ist im Schulmodus gesperrt. Aktiviere es unter „Freigaben“.');
      return;
    }

    const subjNotes = documents
      .filter((d) => d.subjectId === selectedSubjectId)
      .map((d) => `${d.title}: ${d.content}`)
      .join('\n\n');

    setLoading(true);
    setError(null);
    setSavedNotice(null);

    try {
      const res = await fetch('/api/gemini/slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectName: activeSubject?.name ?? 'Unterricht',
          topic: topic.trim(),
          notes: subjNotes,
        }),
      });
      const data = (await res.json()) as { deck?: SlideDeck; error?: string };
      if (!res.ok || !data.deck) {
        const msg = data.error ?? 'Präsentation konnte nicht generiert werden.';
        setError(msg);
        onLogError?.('PowerPoint-Generator', msg);
        return;
      }
      setDeck(data.deck);
      setSlideIdx(0);
    } catch {
      const msg = 'Serverfehler bei der Präsentationserstellung.';
      setError(msg);
      onLogError?.('PowerPoint-Generator', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPptx = async () => {
    if (!deck || exporting) return;
    setExporting(true);
    try {
      await exportSlideDeckToPptx(deck, activeSubject?.name ?? 'Skoolz OS');
    } catch {
      setError('PowerPoint-Export (.pptx) fehlgeschlagen.');
    } finally {
      setExporting(false);
    }
  };

  const handleSaveToBinder = () => {
    if (!deck || !activeSubject) return;
    const summaryText = deck.slides
      .map(
        (s, idx) =>
          `Folie ${idx + 1}: ${s.heading}\n${s.bullets.map((b) => `- ${b}`).join('\n')}${
            s.speakerNotes ? `\nNotizen: ${s.speakerNotes}` : ''
          }`
      )
      .join('\n\n');

    onSavePresentationDoc({
      subjectId: activeSubject.id,
      title: deck.title,
      kind: 'praesentation',
      ceReihe: activeSubject.ceReihe,
      pageRef: `${deck.slides.length} Folien`,
      content: `${deck.subtitle}\n\n${summaryText}`,
      slides: deck,
    });
    setSavedNotice(`Präsentation im Ordner „${activeSubject.name}“ unter Präsentationen gespeichert.`);
  };

  const currentSlide = deck?.slides[slideIdx] ?? null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="liquid-glass rounded-3xl p-6 lg:col-span-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600/12 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400">
            <Presentation className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              PowerPoint-Generator
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Erstellt fertige Referate auf Basis deiner Ordner-Notizen inkl. .pptx Export
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <div>
            <label htmlFor="slides-subj" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Fachordner-Kontext
            </label>
            <select
              id="slides-subj"
              value={selectedSubjectId}
              onChange={(e) => onChangeSubjectId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.ceReihe})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="slides-topic" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Präsentationsthema
            </label>
            <input
              id="slides-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="z. B. Das Reizleitungssystem des Herzens"
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Erstelle 5 Folien…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Präsentation mit Gemini erstellen</span>
              </>
            )}
          </button>
        </form>
      </div>

      <div className="liquid-glass rounded-3xl p-6 lg:col-span-7">
        {!deck || !currentSlide ? (
          <div className="flex h-72 flex-col items-center justify-center text-center text-xs text-zinc-500 dark:text-zinc-400">
            <Presentation className="mb-2 h-9 w-9 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
            <p>
              Gib links ein Referatsthema ein, um direkt eine strukturierte Präsentation zu erzeugen und als echte .pptx-Datei herunterzuladen.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-4 dark:border-zinc-700/60">
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {deck.title}
                </p>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{deck.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveToBinder}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Im Ordner speichern</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPptx}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{exporting ? 'Exportiere…' : 'Als .pptx laden'}</span>
                </button>
              </div>
            </div>

            {savedNotice && (
              <p className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                {savedNotice}
              </p>
            )}

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-700 dark:bg-zinc-900">
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-mono-tabular">
                  Folie {slideIdx + 1} von {deck.slides.length}
                </span>
                <span>{activeSubject?.name}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {currentSlide.heading}
              </h3>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-200">
                {currentSlide.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {currentSlide.speakerNotes && (
                <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300">
                  <span className="font-bold">Vortragsnotiz: </span>
                  {currentSlide.speakerNotes}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={slideIdx === 0}
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Vorherige Folie</span>
              </button>
              <button
                type="button"
                disabled={slideIdx >= deck.slides.length - 1}
                onClick={() => setSlideIdx((i) => Math.min(deck.slides.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <span>Nächste Folie</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
