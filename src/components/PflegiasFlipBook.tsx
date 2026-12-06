import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  FolderCheck,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  PFLEGIAS_ANATOMY_COVER,
  PFLEGIAS_HYGIENE_COVER,
  PFLEGIAS_PHARMA_COVER,
} from '../data/initialData';
import type {
  CeReihe,
  PflegiasBook,
  PflegiasChapter,
  StudyDocument,
  SubjectFolder,
} from '../types/os';

interface PflegiasFlipBookProps {
  books: PflegiasBook[];
  subjects: SubjectFolder[];
  onSaveDocument: (doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => void;
  onAddBook: (book: Omit<PflegiasBook, 'id'>) => string;
  onAddBookChapter: (bookId: string, chapter: Omit<PflegiasChapter, 'id'>) => void;
  onDeleteBook?: (bookId: string) => void;
}

const COVER_PRESETS = [
  { id: 'anatomy', label: 'Anatomie Cover', src: PFLEGIAS_ANATOMY_COVER, accent: '#0F766E' },
  { id: 'pharma', label: 'Pharmakologie Cover', src: PFLEGIAS_PHARMA_COVER, accent: '#0284C7' },
  { id: 'hygiene', label: 'Hygiene Cover', src: PFLEGIAS_HYGIENE_COVER, accent: '#15803D' },
] as const;

const pageVariants = {
  enter: (dir: number) => ({
    rotateY: dir >= 0 ? 72 : -72,
    opacity: 0.22,
    scale: 0.98,
  }),
  center: {
    rotateY: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    rotateY: dir >= 0 ? -72 : 72,
    opacity: 0.2,
    scale: 0.98,
  }),
};

export const PflegiasFlipBook: React.FC<PflegiasFlipBookProps> = ({
  books,
  subjects,
  onSaveDocument,
  onAddBook,
  onAddBookChapter,
  onDeleteBook,
}) => {
  const [selectedBookId, setSelectedBookId] = useState<string>(books[0]?.id ?? '');
  const [isBookOpen, setIsBookOpen] = useState<boolean>(true);
  const [chapterIndex, setChapterIndex] = useState<number>(0);
  const [flipDir, setFlipDir] = useState<1 | -1>(1);
  const [copiedChapterId, setCopiedChapterId] = useState<string | null>(null);

  // Create Digital Book State
  const [creatingBook, setCreatingBook] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newSubjectId, setNewSubjectId] = useState(subjects[0]?.id ?? '');
  const [newCeReihe, setNewCeReihe] = useState<CeReihe>(subjects[0]?.ceReihe ?? '2er-Reihe');
  const [newCoverSrc, setNewCoverSrc] = useState<string>(PFLEGIAS_ANATOMY_COVER);
  const [newAccentHex, setNewAccentHex] = useState<string>('#0F766E');
  const [firstChapterTitle, setFirstChapterTitle] = useState('Kapitel 1: Einführung & Grundlagen');
  const [firstChapterPages, setFirstChapterPages] = useState('S. 1–14');
  const [firstChapterContent, setFirstChapterContent] = useState('');

  // Add Chapter / Page State
  const [addingPage, setAddingPage] = useState(false);
  const [pageTitle, setPageTitle] = useState('');
  const [pageRange, setPageRange] = useState('');
  const [pageSummary, setPageSummary] = useState('');
  const [pageContent, setPageContent] = useState('');

  const activeBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) ?? books[0] ?? null,
    [books, selectedBookId]
  );

  useEffect(() => {
    if (!activeBook) return;
    if (chapterIndex >= activeBook.chapters.length) {
      setChapterIndex(Math.max(0, activeBook.chapters.length - 1));
    }
  }, [activeBook, chapterIndex]);

  const currentChapter = activeBook?.chapters[chapterIndex] ?? activeBook?.chapters[0] ?? null;

  const selectBook = (bookId: string) => {
    if (bookId === selectedBookId) {
      setIsBookOpen(true);
      return;
    }
    setFlipDir(1);
    setSelectedBookId(bookId);
    setChapterIndex(0);
    setIsBookOpen(true);
    setAddingPage(false);
  };

  const turnToChapter = (nextIdx: number) => {
    if (!activeBook || activeBook.chapters.length === 0) return;
    const bounded = Math.max(0, Math.min(activeBook.chapters.length - 1, nextIdx));
    if (bounded === chapterIndex) return;
    setFlipDir(bounded > chapterIndex ? 1 : -1);
    setChapterIndex(bounded);
  };

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const linkedSubject = subjects.find((s) => s.id === newSubjectId) ?? subjects[0];
    const createdId = onAddBook({
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || 'Eigenes digitales Fachbuch zum Durchblättern',
      subjectId: linkedSubject?.id ?? 'subj-anatomie',
      ceReihe: newCeReihe,
      coverSrc: newCoverSrc,
      accentHex: newAccentHex,
      chapters: [
        {
          id: `ch-${Date.now()}`,
          title: firstChapterTitle.trim() || 'Kapitel 1: Grundlagen',
          pages: firstChapterPages.trim() || 'S. 1–12',
          summary: 'Eigene digitale Buchseite im Skoolz-Reader',
          studyContent:
            firstChapterContent.trim() ||
            'Trage hier Merksätze, Checklisten oder Zusammenfassungen ein und blättere kapitelweise durch.',
        },
      ],
    });
    setSelectedBookId(createdId);
    setChapterIndex(0);
    setIsBookOpen(true);
    setCreatingBook(false);
    setNewTitle('');
    setNewSubtitle('');
    setFirstChapterContent('');
  };

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook || !pageTitle.trim() || !pageContent.trim()) return;
    const nextNum = activeBook.chapters.length + 1;
    onAddBookChapter(activeBook.id, {
      title: pageTitle.trim(),
      pages: pageRange.trim() || `S. ${nextNum * 12}–${nextNum * 12 + 10}`,
      summary: pageSummary.trim() || 'Digital ergänzte Buchseite',
      studyContent: pageContent.trim(),
    });
    setFlipDir(1);
    setChapterIndex(activeBook.chapters.length);
    setAddingPage(false);
    setPageTitle('');
    setPageRange('');
    setPageSummary('');
    setPageContent('');
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-4 rounded-3xl px-6 py-4">
        <div>
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Digitales Buchregal · 3D-Blättermodus &amp; CE-Ordner-Abgleich
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
            Pflegias &amp; Eigene Digitale Fachbücher ({books.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeBook && (
            <button
              type="button"
              onClick={() => setIsBookOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <BookOpen className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>{isBookOpen ? '3D-Cover zeigen' : 'Buch aufschlagen'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCreatingBook((v) => !v)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
          >
            {creatingBook ? (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{creatingBook ? 'Abbrechen' : 'Neues digitales Buch anlegen'}</span>
          </button>
        </div>
      </div>

      {/* Create New Digital Book Drawer */}
      <AnimatePresence>
        {creatingBook && (
          <motion.form
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.22 }}
            onSubmit={handleCreateBook}
            className="liquid-glass space-y-4 rounded-3xl p-6"
          >
            <div className="flex items-center justify-between border-b border-zinc-200/80 pb-3 dark:border-zinc-700">
              <div className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                  Neues digitales Buch zum Durchblättern anlegen
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Buchtitel (z. B. Pflegeplanung CE 05)"
                className="md:col-span-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <input
                type="text"
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
                placeholder="Untertitel / Schwerpunkt …"
                className="md:col-span-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />

              <select
                value={newSubjectId}
                onChange={(e) => {
                  const id = e.target.value;
                  setNewSubjectId(id);
                  const found = subjects.find((s) => s.id === id);
                  if (found) setNewCeReihe(found.ceReihe);
                }}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    Ordner: {s.name}
                  </option>
                ))}
              </select>

              <select
                value={newCeReihe}
                onChange={(e) => setNewCeReihe(e.target.value as CeReihe)}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value="2er-Reihe">2er-Reihe</option>
                <option value="3er-Reihe">3er-Reihe</option>
                <option value="4er-Reihe">4er-Reihe</option>
                <option value="5er-Reihe">5er-Reihe</option>
              </select>

              <input
                type="text"
                value={firstChapterTitle}
                onChange={(e) => setFirstChapterTitle(e.target.value)}
                placeholder="Erstes Kapitel"
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <input
                type="text"
                value={firstChapterPages}
                onChange={(e) => setFirstChapterPages(e.target.value)}
                placeholder="Seiten (z. B. S. 1–12)"
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                Cover-Vorlage:
              </span>
              {COVER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setNewCoverSrc(preset.src);
                    setNewAccentHex(preset.accent);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                    newCoverSrc === preset.src
                      ? 'border-teal-700 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200'
                      : 'border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                  }`}
                >
                  <img
                    src={preset.src}
                    alt={preset.label}
                    className="h-6 w-5 rounded object-cover"
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={firstChapterContent}
              onChange={(e) => setFirstChapterContent(e.target.value)}
              placeholder="Inhalt der ersten Buchseite eingeben …"
              className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-xs leading-relaxed text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreatingBook(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Digitales Buch anlegen &amp; aufschlagen</span>
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Main Layout: Left 3D Shelf + Right 3D Open Digital Book */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 3D Shelf */}
        <aside className="space-y-3 perspective-stage lg:col-span-4">
          {books.map((book) => {
            const selected = book.id === activeBook?.id;
            return (
              <motion.div
                key={book.id}
                whileHover={{ rotateY: -6, y: -3, scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className={`group relative rounded-2xl border p-3.5 transition-colors ${
                  selected
                    ? 'border-teal-700 bg-white shadow-md dark:border-teal-400 dark:bg-zinc-900'
                    : 'border-zinc-200 bg-white/90 hover:bg-white dark:border-zinc-700 dark:bg-zinc-900/90'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectBook(book.id)}
                  className="flex w-full items-center gap-3.5 text-left"
                >
                  <div className="book-pages-stack relative h-22 w-16 shrink-0 overflow-hidden rounded-r-lg rounded-l-sm border border-zinc-200 dark:border-zinc-700">
                    <div
                      className="absolute inset-y-0 left-0 z-10 w-1.5"
                      style={{ backgroundColor: book.accentHex }}
                    />
                    <img
                      src={book.coverSrc}
                      alt={book.title}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                      <span>{book.ceReihe}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{book.chapters.length} Seiten</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      {book.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                      {book.subtitle}
                    </p>
                  </div>
                </button>

                {onDeleteBook && books.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteBook(book.id)}
                    aria-label={`${book.title} entfernen`}
                    className="absolute right-2.5 top-2.5 rounded-lg p-1 text-zinc-400 opacity-0 transition group-hover:opacity-100 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </motion.div>
            );
          })}
        </aside>

        {/* Right: Interactive 3D Digital Book Reader */}
        <section className="liquid-glass rounded-3xl p-5 sm:p-6 perspective-stage lg:col-span-8">
          {!activeBook ? (
            <div className="py-16 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Noch kein digitales Buch ausgewählt.
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {!isBookOpen ? (
                /* 3D Hardcover Closed Book Stage */
                <motion.div
                  key={`cover-${activeBook.id}`}
                  initial={{ opacity: 0, rotateY: -22, scale: 0.94 }}
                  animate={{ opacity: 1, rotateY: -6, scale: 1 }}
                  exit={{ opacity: 0, rotateY: -65, scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  className="flex flex-col items-center justify-center py-6"
                >
                  <motion.button
                    type="button"
                    whileHover={{ rotateY: 2, y: -6, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setIsBookOpen(true)}
                    className="book-pages-stack group relative flex w-full max-w-sm overflow-hidden rounded-r-2xl rounded-l-md border border-zinc-200 bg-white text-left shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <div
                      className="w-3 shrink-0"
                      style={{ backgroundColor: activeBook.accentHex }}
                    />
                    <div className="flex-1 p-5">
                      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                        <span>{activeBook.ceReihe}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeBook.chapters.length} Kapitel</span>
                      </div>
                      <img
                        src={activeBook.coverSrc}
                        alt={activeBook.title}
                        className="mt-3 h-52 w-full rounded-xl object-cover shadow-sm"
                      />
                      <h3 className="mt-4 text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                        {activeBook.title}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
                        {activeBook.subtitle}
                      </p>
                      <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white group-hover:bg-teal-800">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Buch in 3D aufschlagen</span>
                      </div>
                    </div>
                  </motion.button>
                </motion.div>
              ) : (
                /* 3D Open Double-Page Digital Flipbook Spread */
                <motion.div
                  key={`open-${activeBook.id}`}
                  initial={{ opacity: 0, rotateY: 16, scale: 0.97 }}
                  animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                  exit={{ opacity: 0, rotateY: -18, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                  className="space-y-4"
                >
                  {/* Reader Controls Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-3 dark:border-zinc-700">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {activeBook.ceReihe} · Seite {chapterIndex + 1} von{' '}
                        {activeBook.chapters.length}
                      </p>
                      <h3 className="truncate text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                        {activeBook.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAddingPage((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                      >
                        <FilePlus2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                        <span>Neue Seite</span>
                      </button>
                      <button
                        type="button"
                        disabled={chapterIndex <= 0}
                        onClick={() => turnToChapter(chapterIndex - 1)}
                        aria-label="Vorherige Buchseite"
                        className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={chapterIndex >= activeBook.chapters.length - 1}
                        onClick={() => turnToChapter(chapterIndex + 1)}
                        aria-label="Nächste Buchseite"
                        className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Add Chapter/Page Form */}
                  <AnimatePresence>
                    {addingPage && (
                      <motion.form
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        onSubmit={handleCreatePage}
                        className="space-y-2.5 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900"
                      >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <input
                            type="text"
                            required
                            value={pageTitle}
                            onChange={(e) => setPageTitle(e.target.value)}
                            placeholder="Kapitel- / Seitentitel …"
                            className="sm:col-span-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                          />
                          <input
                            type="text"
                            value={pageRange}
                            onChange={(e) => setPageRange(e.target.value)}
                            placeholder="z. B. S. 73–84"
                            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                          />
                        </div>
                        <input
                          type="text"
                          value={pageSummary}
                          onChange={(e) => setPageSummary(e.target.value)}
                          placeholder="Kurze Zusammenfassung …"
                          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                        />
                        <textarea
                          rows={3}
                          required
                          value={pageContent}
                          onChange={(e) => setPageContent(e.target.value)}
                          placeholder="Lerninhalt der Buchseite …"
                          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingPage(false)}
                            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-500"
                          >
                            Abbrechen
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-bold text-white"
                          >
                            Seite einheften
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* Two-Page 3D Spread Container */}
                  <div className="book-pages-stack grid min-h-[420px] grid-cols-1 overflow-hidden rounded-2xl border border-zinc-200 bg-white md:grid-cols-12 dark:border-zinc-700 dark:bg-zinc-900">
                    {/* Left Book Page: Spine + Table of Contents */}
                    <div className="book-gutter-left flex flex-col justify-between border-b border-zinc-200/80 p-5 md:col-span-5 md:border-b-0 md:border-r dark:border-zinc-800">
                      <div>
                        <div className="flex items-center gap-3">
                          <img
                            src={activeBook.coverSrc}
                            alt={activeBook.title}
                            className="h-16 w-12 shrink-0 rounded-lg object-cover shadow-xs"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                              Inhaltsverzeichnis
                            </p>
                            <p className="truncate text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                              {activeBook.title}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 space-y-1.5">
                          {activeBook.chapters.map((ch, idx) => {
                            const active = idx === chapterIndex;
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => turnToChapter(idx)}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                                  active
                                    ? 'border-teal-700 bg-teal-50/80 font-bold text-teal-900 dark:border-teal-400 dark:bg-teal-950/35 dark:text-teal-200'
                                    : 'border-transparent bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                                }`}
                              >
                                <span className="truncate">{ch.title}</span>
                                <span className="shrink-0 text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
                                  {ch.pages}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-zinc-200/80 pt-3 text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                          <span>{activeBook.chapters.length} digitale Seiten</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsBookOpen(false)}
                          className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
                        >
                          Zuklappen
                        </button>
                      </div>
                    </div>

                    {/* Right Book Page: 3D Directional Flipping Leaf */}
                    <div className="book-gutter-right relative flex flex-col justify-between p-5 sm:p-6 perspective-stage md:col-span-7">
                      {currentChapter ? (
                        <AnimatePresence mode="wait" custom={flipDir}>
                          <motion.div
                            key={currentChapter.id}
                            custom={flipDir}
                            variants={pageVariants}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                            style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
                            className="flex h-full flex-col justify-between"
                          >
                            <div>
                              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
                                <div>
                                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                                    {currentChapter.pages} · {activeBook.ceReihe}
                                  </p>
                                  <h4 className="mt-0.5 text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                                    {currentChapter.title}
                                  </h4>
                                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                    {currentChapter.summary}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    onSaveDocument({
                                      subjectId: activeBook.subjectId,
                                      title: currentChapter.title,
                                      kind: 'schulbuchseite',
                                      ceReihe: activeBook.ceReihe,
                                      pageRef: currentChapter.pages,
                                      content: currentChapter.studyContent,
                                    });
                                    setCopiedChapterId(currentChapter.id);
                                  }}
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                                >
                                  {copiedChapterId === currentChapter.id ? (
                                    <>
                                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Abgeheftet</span>
                                    </>
                                  ) : (
                                    <>
                                      <FolderCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>In Schulordner übernehmen</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <div className="mt-4 min-h-[210px] whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                                {currentChapter.studyContent}
                              </div>
                            </div>

                            {/* Bottom Page Flip Navigation */}
                            <div className="mt-6 flex items-center justify-between border-t border-zinc-200/80 pt-3 dark:border-zinc-800">
                              <button
                                type="button"
                                disabled={chapterIndex <= 0}
                                onClick={() => turnToChapter(chapterIndex - 1)}
                                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                              >
                                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Zurückblättern</span>
                              </button>

                              <span className="text-xs font-semibold text-zinc-500 font-mono-tabular dark:text-zinc-400">
                                {chapterIndex + 1} / {activeBook.chapters.length}
                              </span>

                              <button
                                type="button"
                                disabled={chapterIndex >= activeBook.chapters.length - 1}
                                onClick={() => turnToChapter(chapterIndex + 1)}
                                className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-35 dark:bg-zinc-700"
                              >
                                <span>Umblättern</span>
                                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      ) : (
                        <p className="py-12 text-center text-xs text-zinc-500">
                          Dieses Buch hat noch keine Seiten.
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </section>
      </div>
    </div>
  );
};
