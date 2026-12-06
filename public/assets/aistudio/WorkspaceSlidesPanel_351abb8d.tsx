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
      await exportSlideDeckToPptx(deck, activeSubject?.name ?? 'SchulOrdner OS');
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
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1565A0]/12 text-[#1565A0] dark:bg-sky-500/15 dark:text-sky-400">
            <Presentation className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
              PowerPoint-Generator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Erstellt fertige Referate auf Basis deiner Ordner-Notizen inkl. .pptx Export
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <div>
            <label htmlFor="slides-subj" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Fachordner-Kontext
            </label>
            <select
              id="slides-subj"
              value={selectedSubjectId}
              onChange={(e) => onChangeSubjectId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.ceReihe})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="slides-topic" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Präsentationsthema
            </label>
            <input
              id="slides-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="z. B. Das Reizleitungssystem des Herzens"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1565A0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115385] disabled:opacity-50"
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
          <div className="flex h-72 flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
            <Presentation className="mb-2 h-9 w-9 text-slate-300 dark:text-slate-600" aria-hidden="true" />
            <p>
              Gib links ein Referatsthema ein, um direkt eine strukturierte Präsentation zu erzeugen und als echte .pptx-Datei herunterzuladen.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-700/60">
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                  {deck.title}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{deck.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveToBinder}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Im Ordner speichern</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPptx}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115385] disabled:opacity-50"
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

            {/* Slide Preview Canvas */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Folie {slideIdx + 1} von {deck.slides.length}
                </span>
                <span>{activeSubject?.name}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-[#0F1E2E] dark:text-slate-100">
                {currentSlide.heading}
              </h3>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-200">
                {currentSlide.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {currentSlide.speakerNotes && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-[#F6F9FC] p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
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
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Vorherige Folie</span>
              </button>
              <button
                type="button"
                disabled={slideIdx >= deck.slides.length - 1}
                onClick={() => setSlideIdx((i) => Math.min(deck.slides.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
