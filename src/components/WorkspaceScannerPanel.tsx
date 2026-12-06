import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, FileScan, Loader2, Sparkles, Upload, Watch } from 'lucide-react';
import type { CeReihe, DocumentKind, PflegiasBook, StudyDocument, SubjectFolder } from '../types/os';

interface WorkspaceScannerPanelProps {
  subjects: SubjectFolder[];
  books: PflegiasBook[];
  selectedSubjectId: string;
  onChangeSubjectId: (id: string) => void;
  onlineBlocked: boolean;
  cameraAllowed: boolean;
  onSaveScannedDoc: (doc: Omit<StudyDocument, 'id' | 'updatedAt'>) => void;
  onLogError?: (source: string, message: string) => void;
}

interface ScanResult {
  suggestedTitle: string;
  extractedText: string;
  aiAnalysis: string;
  keyPoints: string[];
}

export const WorkspaceScannerPanel: React.FC<WorkspaceScannerPanelProps> = ({
  subjects,
  books,
  selectedSubjectId,
  onChangeSubjectId,
  onlineBlocked,
  cameraAllowed,
  onSaveScannedDoc,
  onLogError,
}) => {
  const [targetKind, setTargetKind] = useState<'schulbuchseite' | 'arbeitsblatt'>('arbeitsblatt');
  const [ceReihe, setCeReihe] = useState<CeReihe>(
    subjects.find((s) => s.id === selectedSubjectId)?.ceReihe ?? '2er-Reihe'
  );
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [fallbackText, setFallbackText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [editableTitle, setEditableTitle] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const found = subjects.find((s) => s.id === selectedSubjectId);
    if (found) setCeReihe(found.ceReihe);
  }, [selectedSubjectId, subjects]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageMime(file.type || 'image/jpeg');
    setError(null);
    setSavedMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!cameraAllowed) {
      setError(
        'Dokumenten-Scanner / Kamera ist im Schulmodus gesperrt. Aktiviere die Regel im Kontrollzentrum.'
      );
      return;
    }
    if (onlineBlocked) {
      setError('WLAN/Internet ist im Schulmodus deaktiviert. Schalte WLAN unter „Freigaben“ frei.');
      return;
    }
    if (!previewDataUrl && !fallbackText.trim()) {
      setError('Bitte wähle ein Bild vom Arbeitsblatt/Buch aus oder füge erkannten Text ein.');
      return;
    }

    const subj = subjects.find((s) => s.id === selectedSubjectId);
    const matchingBook = books.find((b) => b.subjectId === selectedSubjectId);
    const bookNotes = matchingBook
      ? matchingBook.chapters.map((c) => `${c.title}: ${c.studyContent}`).join('\n')
      : '';

    const base64Only = previewDataUrl?.includes(',')
      ? previewDataUrl.split(',')[1] ?? ''
      : previewDataUrl ?? '';

    setLoading(true);
    setError(null);
    setSavedMsg(null);

    try {
      const res = await fetch('/api/gemini/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Only,
          mimeType: imageMime,
          fallbackText: fallbackText.trim(),
          subjectName: subj?.name ?? 'Unterricht',
          targetKind,
          existingNotes: bookNotes,
        }),
      });
      const data = (await res.json()) as ScanResult & { error?: string };
      if (!res.ok || !data.extractedText) {
        const msg = data.error ?? 'Scan fehlgeschlagen.';
        setError(msg);
        onLogError?.('Dokumenten-Scanner', msg);
        return;
      }
      setResult(data);
      setEditableTitle(data.suggestedTitle);
    } catch {
      const msg = 'Verbindung zum Gemini Scanner fehlgeschlagen.';
      setError(msg);
      onLogError?.('Dokumenten-Scanner', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFileIntoFolder = (asSpicker = false) => {
    if (!result) return;
    const subj = subjects.find((s) => s.id === selectedSubjectId);
    const title = editableTitle.trim() || result.suggestedTitle;
    const formatted = asSpicker
      ? [result.aiAnalysis, ...result.keyPoints.map((k) => `• ${k}`)].filter(Boolean).join('\n')
      : [
          result.extractedText,
          '',
          '--- KI-Auswertung & Lösungshinweise ---',
          result.aiAnalysis,
          '',
          'Kernpunkte:',
          ...result.keyPoints.map((k) => `- ${k}`),
        ]
          .filter(Boolean)
          .join('\n');

    onSaveScannedDoc({
      subjectId: selectedSubjectId,
      title,
      kind: asSpicker ? 'spickzettel' : (targetKind as DocumentKind),
      ceReihe,
      pageRef: asSpicker ? 'Watch-Sync' : 'KI-Scan',
      content: formatted,
    });
    setSavedMsg(
      asSpicker
        ? `Als Watch-Spickzettel „${title}“ gespeichert & auf Smartwatch übertragen.`
        : `Als „${title}“ in „${subj?.name ?? 'Ordner'}“ (${ceReihe}) abgeheftet.`
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="liquid-glass rounded-3xl p-6 lg:col-span-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600/12 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400">
            <FileScan className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Schulbuch- &amp; Arbeitsblatt-Scanner
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              OCR-Texterkennung, Lösungshilfe mit Fachbuch-Kontext &amp; direktes Abheften
            </p>
          </div>
        </div>

        <form onSubmit={handleScan} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="scan-subj" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Zielfach
              </label>
              <select
                id="scan-subj"
                value={selectedSubjectId}
                onChange={(e) => {
                  const id = e.target.value;
                  onChangeSubjectId(id);
                  const found = subjects.find((s) => s.id === id);
                  if (found) setCeReihe(found.ceReihe);
                }}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="scan-kind" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Dokumenttyp
              </label>
              <select
                id="scan-kind"
                value={targetKind}
                onChange={(e) => setTargetKind(e.target.value as 'schulbuchseite' | 'arbeitsblatt')}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <option value="arbeitsblatt">Arbeitsblatt</option>
                <option value="schulbuchseite">Schulbuchseite</option>
              </select>
            </div>

            <div>
              <label htmlFor="scan-ce" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
                CE-System
              </label>
              <select
                id="scan-ce"
                value={ceReihe}
                onChange={(e) => setCeReihe(e.target.value as CeReihe)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <option value="2er-Reihe">2er-Reihe</option>
                <option value="3er-Reihe">3er-Reihe</option>
                <option value="4er-Reihe">4er-Reihe</option>
                <option value="5er-Reihe">5er-Reihe</option>
              </select>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Foto von Arbeitsblatt oder Schulbuchseite auswählen"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <Camera className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Kamera / Foto aufnehmen</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <Upload className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Datei hochladen</span>
              </button>
              {previewDataUrl && (
                <button
                  type="button"
                  onClick={() => setPreviewDataUrl(null)}
                  className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                >
                  Bild entfernen
                </button>
              )}
            </div>

            {previewDataUrl && (
              <div className="mt-3 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900">
                <img
                  src={previewDataUrl}
                  alt="Vorschau des gescannten Dokuments"
                  className="max-h-52 w-full object-contain"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="scan-fallback" className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Zusätzlicher Text oder Aufgabenstellung (optional)
            </label>
            <textarea
              id="scan-fallback"
              rows={3}
              value={fallbackText}
              onChange={(e) => setFallbackText(e.target.value)}
              placeholder="Optional: Aufgabe direkt eintippen oder ergänzen, z. B. Berechne die Tropfenzahl bei 1000 ml NaCl in 8 Stunden…"
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white p-3 text-xs text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300" role="alert">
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
                <span>Analysiere mit Gemini KI…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Scannen &amp; Aufgaben lösen</span>
              </>
            )}
          </button>
        </form>
      </div>

      <div className="liquid-glass rounded-3xl p-6 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-4 dark:border-zinc-700/60">
          <div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Scan-Ergebnis &amp; Einordnung
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Ausgelesener Text, Lösungshinweise und Direktablage im Ordner
            </p>
          </div>
          {result && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleFileIntoFolder(true)}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-pink-600/30 bg-pink-50 px-3 py-2 text-xs font-semibold text-pink-700 hover:bg-pink-100 dark:bg-pink-950/30 dark:text-pink-300"
              >
                <Watch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Auf Watch</span>
              </button>
              <button
                type="button"
                onClick={() => handleFileIntoFolder(false)}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>In Ordner abheften</span>
              </button>
            </div>
          )}
        </div>

        {savedMsg && (
          <p className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            {savedMsg}
          </p>
        )}

        {!result ? (
          <div className="flex h-64 flex-col items-center justify-center text-center text-xs text-zinc-500 dark:text-zinc-400">
            <FileScan className="mb-2 h-8 w-8 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
            <p>
              Lade links eine Schulbuchseite oder ein Arbeitsblatt hoch — die KI liest den Inhalt aus und ordnet ihn direkt ein.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="scan-title-edit"
                className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400"
              >
                Dokumenttitel (anpassbar)
              </label>
              <input
                id="scan-title-edit"
                type="text"
                value={editableTitle}
                onChange={(e) => setEditableTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm font-bold text-zinc-900 focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900/70">
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Ausgelesener Text (OCR)
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                {result.extractedText}
              </p>
            </div>

            <div className="rounded-2xl border border-teal-600/25 bg-teal-50/70 p-4 dark:border-teal-500/30 dark:bg-teal-950/30">
              <p className="text-xs font-bold text-teal-800 dark:text-teal-300">
                KI-Erklärung &amp; Lösungshinweise
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-zinc-900 dark:text-zinc-100">
                {result.aiAnalysis}
              </p>
              {result.keyPoints.length > 0 && (
                <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs text-zinc-700 dark:text-zinc-300">
                  {result.keyPoints.map((kp) => (
                    <li key={kp}>{kp}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
