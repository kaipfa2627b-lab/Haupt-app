import React, { useEffect, useState } from 'react';
import {
  Bluetooth,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sticker,
  Unlock,
  Watch,
} from 'lucide-react';
import { WATCH_STICKERS } from '../data/initialData';
import type { FlashcardItem, PlannerEntry, WatchStickerId } from '../types/os';

interface WearWatchViewProps {
  schoolModeActive: boolean;
  bluetoothAllowed: boolean;
  planner: PlannerEntry[];
  flashcards: FlashcardItem[];
  watchStickerId: WatchStickerId;
  watchStickerNote: string;
  onChangeWatchSticker: (stickerId: WatchStickerId) => void;
  onChangeWatchStickerNote: (note: string) => void;
  onToggleFlashcardMastered: (id: string) => void;
  onToggleSchoolMode: () => void;
}

const STICKER_QUICK_NOTES = ['Lernfokus', 'Klausur-Sprint', 'CE-Ordnung', 'Kurze Pause'];

export const WearWatchView: React.FC<WearWatchViewProps> = ({
  schoolModeActive,
  bluetoothAllowed,
  planner,
  flashcards,
  watchStickerId,
  watchStickerNote,
  onChangeWatchSticker,
  onChangeWatchStickerNote,
  onToggleFlashcardMastered,
  onToggleSchoolMode,
}) => {
  const [watchScreen, setWatchScreen] = useState<'overview' | 'timer' | 'cards' | 'stickers'>(
    'overview'
  );
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const syncActive = !schoolModeActive || bluetoothAllowed;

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

  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');

  const nextEntry = planner.find((p) => !p.completed) ?? planner[0];
  const currentCard = flashcards[cardIdx % Math.max(1, flashcards.length)];

  const activeStickerIndex = Math.max(
    0,
    WATCH_STICKERS.findIndex((s) => s.id === watchStickerId)
  );
  const activeSticker = WATCH_STICKERS[activeStickerIndex] ?? WATCH_STICKERS[0];

  const cycleSticker = (delta: number) => {
    const nextIdx = (activeStickerIndex + delta + WATCH_STICKERS.length) % WATCH_STICKERS.length;
    onChangeWatchSticker(WATCH_STICKERS[nextIdx].id);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          com.example.schulordnerai.wear · Wear OS Watch-Begleiter
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-slate-100">
          Synchronisierte Smartwatch-Oberfläche
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          Live gekoppelt mit SchulOrdner OS: Stundenplan, Fokus-Timer, Lernkarten und Rattes persönliche Watch-Sticker direkt am Handgelenk.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Watch Hardware Bezel Stage */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Bluetooth
              className={`h-4 w-4 ${syncActive ? 'text-[#1565A0] dark:text-sky-400' : 'text-slate-400'}`}
              aria-hidden="true"
            />
            <span>
              {syncActive
                ? 'Bluetooth-Sync mit SchulOrdner OS aktiv'
                : 'Bluetooth im Schulmodus gesperrt (unter Freigaben aktivierbar)'}
            </span>
          </div>

          {/* Circular Watch Bezel */}
          <div className="relative flex h-80 w-80 flex-col items-center justify-between rounded-full border-[10px] border-slate-900 bg-[#0F1E2E] p-7 text-white shadow-xl dark:border-slate-700">
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-300 font-mono-tabular">
              <span>{now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</span>
              <span aria-hidden="true">·</span>
              <span>{schoolModeActive ? 'Schulmodus' : 'Frei'}</span>
            </div>

            {!syncActive ? (
              <div className="my-auto px-4 text-center">
                <Lock className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold">Watch-Sync pausiert</p>
                <p className="mt-1 text-xs text-slate-400">
                  Bluetooth-Freigabe im Schulmodus deaktiviert.
                </p>
              </div>
            ) : watchScreen === 'overview' ? (
              <div className="my-auto w-full text-center">
                {activeSticker.id !== 'none' && activeSticker.imageSrc && (
                  <button
                    type="button"
                    onClick={() => setWatchScreen('stickers')}
                    title="Watch-Sticker wechseln"
                    className="mx-auto mb-2 flex items-center justify-center gap-2 rounded-full border border-white/15 bg-slate-800/75 px-2.5 py-1 transition-colors hover:bg-slate-800"
                  >
                    <img
                      src={activeSticker.imageSrc}
                      alt={activeSticker.label}
                      className="h-6 w-6 rounded-full object-cover"
                      style={{
                        objectPosition: activeSticker.cropPosition ?? '50% 35%',
                        border: `2px solid ${activeSticker.accentHex}`,
                      }}
                    />
                    <span className="text-[11px] font-semibold text-slate-100">
                      {watchStickerNote || activeSticker.label}
                    </span>
                  </button>
                )}

                <p className="text-[11px] font-medium text-sky-300">Nächster Termin</p>
                {nextEntry ? (
                  <>
                    <p className="mt-0.5 truncate text-base font-bold">{nextEntry.subject}</p>
                    <p className="mt-0.5 text-xs text-slate-300 font-mono-tabular">
                      {nextEntry.day} · {nextEntry.timeRange}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{nextEntry.room}</p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-slate-300">Keine offenen Termine</p>
                )}

                <button
                  type="button"
                  onClick={onToggleSchoolMode}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1565A0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1976bd]"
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
              </div>
            ) : watchScreen === 'timer' ? (
              <div className="my-auto text-center">
                <p className="text-[11px] font-medium text-sky-300">Lernfokus-Timer</p>
                <div className="mt-1 text-4xl font-bold tracking-tight font-mono-tabular">
                  {mins}:{secs}
                </div>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#1565A0] px-3.5 py-1.5 text-xs font-semibold text-white"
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
                    aria-label="Timer zurücksetzen"
                    className="rounded-full bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : watchScreen === 'cards' ? (
              <div className="my-auto w-full px-2 text-center">
                {currentCard ? (
                  <>
                    <p className="truncate text-[11px] text-sky-300">{currentCard.subject}</p>
                    <button
                      type="button"
                      onClick={() => setShowBack((b) => !b)}
                      className="mt-1.5 w-full rounded-xl bg-slate-800/80 p-2.5 text-xs leading-snug text-white hover:bg-slate-800"
                    >
                      {showBack ? currentCard.back : currentCard.front}
                    </button>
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
                        className="rounded-full bg-slate-700 px-3 py-1 text-[11px] font-medium text-slate-200"
                      >
                        Nächste
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-300">Keine Lernkarten vorhanden</p>
                )}
              </div>
            ) : (
              /* WATCH STICKER SCREEN */
              <div className="my-auto w-full px-2 text-center">
                <p className="text-[11px] font-medium text-pink-300">Watch-Sticker</p>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => cycleSticker(-1)}
                    aria-label="Vorheriger Sticker"
                    className="rounded-full bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {activeSticker.imageSrc ? (
                    <img
                      src={activeSticker.imageSrc}
                      alt={activeSticker.label}
                      className="h-20 w-20 rounded-full object-cover shadow-lg"
                      style={{
                        objectPosition: activeSticker.cropPosition ?? '50% 35%',
                        border: `3px solid ${activeSticker.accentHex}`,
                      }}
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-slate-600 bg-slate-800/70 text-xs font-semibold text-slate-400">
                      Pur
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => cycleSticker(1)}
                    aria-label="Nächster Sticker"
                    className="rounded-full bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2 text-sm font-bold text-white">{activeSticker.label}</p>
                <p className="text-[11px] text-slate-300">{watchStickerNote || activeSticker.tagline}</p>
              </div>
            )}

            {/* Watch Screen Switcher Tabs */}
            <div className="flex items-center gap-1.5">
              {(['overview', 'timer', 'cards', 'stickers'] as const).map((screen) => (
                <button
                  key={screen}
                  type="button"
                  onClick={() => setWatchScreen(screen)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                    watchScreen === screen
                      ? 'bg-white text-[#0F1E2E]'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {screen === 'overview'
                    ? 'Plan'
                    : screen === 'timer'
                      ? 'Timer'
                      : screen === 'cards'
                        ? 'Karten'
                        : 'Sticker'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Companion Details, Sticker Picker & Quick Presets */}
        <div className="space-y-6 lg:col-span-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1565A0]/10 text-[#1565A0] dark:bg-sky-500/15 dark:text-sky-400">
                <Watch className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                  Uhren-Kacheln &amp; Sync-Status
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Jede Änderung im Schulplaner, bei Lernkarten oder Stickern erscheint sofort auf der Uhr
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setWatchScreen('overview')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  watchScreen === 'overview'
                    ? 'border-[#1565A0] bg-[#1565A0]/5 dark:border-sky-400 dark:bg-sky-500/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                }`}
              >
                <p className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">Stundenplan</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Nächster Raum &amp; Modus</p>
              </button>

              <button
                type="button"
                onClick={() => setWatchScreen('timer')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  watchScreen === 'timer'
                    ? 'border-[#1565A0] bg-[#1565A0]/5 dark:border-sky-400 dark:bg-sky-500/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                }`}
              >
                <p className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">Fokus-Timer</p>
                <p className="mt-1 text-xs text-slate-500 font-mono-tabular dark:text-slate-400">
                  {mins}:{secs} aktiv
                </p>
              </button>

              <button
                type="button"
                onClick={() => setWatchScreen('cards')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  watchScreen === 'cards'
                    ? 'border-[#1565A0] bg-[#1565A0]/5 dark:border-sky-400 dark:bg-sky-500/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                }`}
              >
                <p className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">Karten-Quiz</p>
                <p className="mt-1 text-xs text-slate-500 font-mono-tabular dark:text-slate-400">
                  {flashcards.filter((c) => c.mastered).length}/{flashcards.length} gewusst
                </p>
              </button>

              <button
                type="button"
                onClick={() => setWatchScreen('stickers')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  watchScreen === 'stickers'
                    ? 'border-[#DB2777] bg-pink-500/5 dark:border-pink-400 dark:bg-pink-500/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                }`}
              >
                <p className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">Watch-Sticker</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Aktiv: {activeSticker.label}
                </p>
              </button>
            </div>
          </section>

          {/* Sticker Selector Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Sticker className="h-4 w-4 text-[#DB2777]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                Smartwatch Sticker-Option (von Ratte)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Wähle deinen persönlichen Charakter-Sticker und optionalen Kurzstatus für das Zifferblatt.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {WATCH_STICKERS.map((st) => {
                const selected = st.id === watchStickerId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      onChangeWatchSticker(st.id);
                      setWatchScreen('stickers');
                    }}
                    className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition-colors ${
                      selected
                        ? 'border-[#DB2777] bg-pink-50/70 dark:border-pink-400 dark:bg-pink-950/30'
                        : 'border-slate-200 bg-[#F6F9FC] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                    }`}
                  >
                    {st.imageSrc ? (
                      <img
                        src={st.imageSrc}
                        alt={st.label}
                        className="h-11 w-11 rounded-full object-cover"
                        style={{
                          objectPosition: st.cropPosition ?? '50% 35%',
                          border: `2px solid ${st.accentHex}`,
                        }}
                      />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-slate-400 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                        Pur
                      </span>
                    )}
                    <span className="mt-1.5 text-xs font-bold text-[#0F1E2E] dark:text-slate-100">
                      {st.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {STICKER_QUICK_NOTES.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onChangeWatchStickerNote(tag)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    watchStickerNote === tag
                      ? 'border-[#DB2777] bg-[#DB2777] text-white'
                      : 'border-slate-200 bg-[#F6F9FC] text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                Timer-Voreinstellungen
              </h2>
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {[
                { label: '25 Min Pomodoro', sec: 25 * 60 },
                { label: '15 Min Kurz-Sprint', sec: 15 * 60 },
                { label: '05 Min Pause', sec: 5 * 60 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(preset.sec);
                    setWatchScreen('timer');
                  }}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-[#F6F9FC] px-3.5 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
