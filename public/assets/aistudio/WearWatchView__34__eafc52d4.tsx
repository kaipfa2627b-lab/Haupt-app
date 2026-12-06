import React, { useEffect, useState } from 'react';
import { Bluetooth, CheckCircle2, ChevronLeft, ChevronRight, Lock, Sticker, Unlock, Watch } from 'lucide-react';
import { WATCH_STICKERS } from '../data/initialData';
import type { PlannerEntry, StudyTask, WatchStickerId } from '../types/os';

interface WearWatchViewProps {
  schoolModeActive: boolean;
  bluetoothAllowed: boolean;
  planner: PlannerEntry[];
  tasks: StudyTask[];
  watchStickerId: WatchStickerId;
  watchStickerNote: string;
  onChangeWatchSticker: (stickerId: WatchStickerId) => void;
  onChangeWatchStickerNote: (note: string) => void;
  onToggleTask: (id: string) => void;
  onToggleSchoolMode: () => void;
}

const STICKER_QUICK_NOTES = ['Schultag', 'Unterwegs', 'Pause', 'Fokus'];

type WatchScreen = 'overview' | 'tasks' | 'stickers';

export const WearWatchView: React.FC<WearWatchViewProps> = ({
  schoolModeActive,
  bluetoothAllowed,
  planner,
  tasks,
  watchStickerId,
  watchStickerNote,
  onChangeWatchSticker,
  onChangeWatchStickerNote,
  onToggleTask,
  onToggleSchoolMode,
}) => {
  const [watchScreen, setWatchScreen] = useState<WatchScreen>('overview');
  const [now, setNow] = useState(() => new Date());
  const syncActive = !schoolModeActive || bluetoothAllowed;
  const nextEntry = planner.find((entry) => !entry.completed) ?? planner[0];
  const openTasks = tasks.filter((task) => !task.done);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeStickerIndex = Math.max(0, WATCH_STICKERS.findIndex((sticker) => sticker.id === watchStickerId));
  const activeSticker = WATCH_STICKERS[activeStickerIndex] ?? WATCH_STICKERS[0];
  const cycleSticker = (delta: number) => {
    const nextIndex = (activeStickerIndex + delta + WATCH_STICKERS.length) % WATCH_STICKERS.length;
    onChangeWatchSticker(WATCH_STICKERS[nextIndex].id);
  };

  return (
    <div className="skoolz-watch-view mx-auto max-w-[1280px] px-6 py-8">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">com.example.schulordnerai.wear · Wear OS Watch-Begleiter</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-slate-100">Skoolz für Galaxy Watch</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          Stundenplan, Aufgaben, Schulmodus und persönliche Watch-Sticker – ohne Lernmodus, Lernkarten oder Quiz.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Bluetooth className={`h-4 w-4 ${syncActive ? 'text-[#1565A0] dark:text-sky-400' : 'text-slate-400'}`} aria-hidden="true" />
            <span>{syncActive ? 'Verbindungsfreigabe verfügbar' : 'Bluetooth im Schulmodus gesperrt (unter Freigaben aktivierbar)'}</span>
          </div>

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
                <p className="mt-1 text-xs text-slate-400">Bluetooth-Freigabe im Schulmodus deaktiviert.</p>
              </div>
            ) : watchScreen === 'overview' ? (
              <div className="my-auto w-full text-center">
                {activeSticker.id !== 'none' && activeSticker.imageSrc && (
                  <button type="button" onClick={() => setWatchScreen('stickers')} title="Watch-Sticker wechseln" className="mx-auto mb-2 flex items-center justify-center gap-2 rounded-full border border-white/15 bg-slate-800/75 px-2.5 py-1">
                    <img src={activeSticker.imageSrc} alt={activeSticker.label} className="h-6 w-6 rounded-full object-cover" style={{ objectPosition: activeSticker.cropPosition ?? '50% 35%', border: `2px solid ${activeSticker.accentHex}` }} />
                    <span className="text-[11px] font-semibold text-slate-100">{watchStickerNote || activeSticker.label}</span>
                  </button>
                )}
                <p className="text-[11px] font-medium text-sky-300">Nächster Termin</p>
                {nextEntry ? <>
                  <p className="mt-0.5 truncate text-base font-bold">{nextEntry.subject}</p>
                  <p className="mt-0.5 text-xs text-slate-300 font-mono-tabular">{nextEntry.day} · {nextEntry.timeRange}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{nextEntry.room}</p>
                </> : <p className="mt-1 text-sm text-slate-300">Keine offenen Termine</p>}
                <p className="mt-3 text-xs text-slate-300">{openTasks.length} offene {openTasks.length === 1 ? 'Aufgabe' : 'Aufgaben'}</p>
                <button type="button" onClick={onToggleSchoolMode} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1565A0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1976bd]">
                  {schoolModeActive ? <><Unlock className="h-3.5 w-3.5" aria-hidden="true" /><span>Schulfrei</span></> : <><Lock className="h-3.5 w-3.5" aria-hidden="true" /><span>Schulbeginn</span></>}
                </button>
              </div>
            ) : watchScreen === 'tasks' ? (
              <div className="my-auto w-full px-1 text-center">
                <p className="text-[11px] font-medium text-sky-300">Offene Aufgaben</p>
                {openTasks.length ? <div className="mt-2 max-h-36 space-y-2 overflow-y-auto">
                  {openTasks.slice(0, 4).map((task) => <button key={task.id} type="button" onClick={() => onToggleTask(task.id)} className="flex w-full items-start gap-2 rounded-lg bg-slate-800/90 p-2 text-left">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden="true" />
                    <span className="min-w-0"><span className="block truncate text-[11px] font-semibold">{task.title}</span><span className="block text-[10px] text-slate-400">{task.subject} · {task.dueDate}</span></span>
                  </button>)}
                </div> : <p className="mt-3 text-xs text-slate-300">Keine offenen Aufgaben</p>}
                <p className="mt-2 text-[10px] text-slate-400">Antippen = erledigt</p>
              </div>
            ) : (
              <div className="my-auto w-full px-2 text-center">
                <p className="text-[11px] font-medium text-pink-300">Watch-Sticker</p>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <button type="button" onClick={() => cycleSticker(-1)} aria-label="Vorheriger Sticker" className="rounded-full bg-slate-800 p-1.5 text-slate-200"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
                  {activeSticker.imageSrc ? <img src={activeSticker.imageSrc} alt={activeSticker.label} className="h-20 w-20 rounded-full object-cover shadow-lg" style={{ objectPosition: activeSticker.cropPosition ?? '50% 35%', border: `3px solid ${activeSticker.accentHex}` }} /> : <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-slate-600 bg-slate-800/70 text-xs font-semibold text-slate-400">Pur</div>}
                  <button type="button" onClick={() => cycleSticker(1)} aria-label="Nächster Sticker" className="rounded-full bg-slate-800 p-1.5 text-slate-200"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
                </div>
                <p className="mt-2 text-sm font-bold text-white">{activeSticker.label}</p>
                <p className="text-[11px] text-slate-300">{watchStickerNote || activeSticker.tagline}</p>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {(['overview', 'tasks', 'stickers'] as const).map((screen) => <button key={screen} type="button" onClick={() => setWatchScreen(screen)} className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${watchScreen === screen ? 'bg-white text-[#0F1E2E]' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                {screen === 'overview' ? 'Plan' : screen === 'tasks' ? 'Aufgaben' : 'Sticker'}
              </button>)}
            </div>
          </div>
        </section>

        <div className="space-y-6 lg:col-span-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1565A0]/10 text-[#1565A0] dark:bg-sky-500/15 dark:text-sky-400"><Watch className="h-5 w-5" aria-hidden="true" /></div>
              <div><h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">Uhren-Kacheln &amp; Übersicht</h2><p className="text-xs text-slate-500 dark:text-slate-400">Stundenplan, offene Aufgaben, Schulmodus und Sticker</p></div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => setWatchScreen('overview')} className={`rounded-xl border p-4 text-left ${watchScreen === 'overview' ? 'border-[#1565A0] bg-[#1565A0]/5 dark:border-sky-400 dark:bg-sky-500/10' : 'border-slate-200 dark:border-slate-700 dark:bg-slate-800'}`}><p className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">Stundenplan</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Nächster Raum &amp; Modus</p></button>
              <button type="button" onClick={() => setWatchScreen('tasks')} className={`rounded-xl border p-4 text-left ${watchScreen === 'tasks' ? 'border-[#1565A0] bg-[#1565A0]/5 dark:border-sky-400 dark:bg-sky-500/10' : 'border-slate-200 dark:border-slate-700 dark:bg-slate-800'}`}><p className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">Aufgaben</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{openTasks.length} offen · direkt abhaken</p></button>
              <button type="button" onClick={() => setWatchScreen('stickers')} className={`rounded-xl border p-4 text-left ${watchScreen === 'stickers' ? 'border-[#DB2777] bg-pink-500/5 dark:border-pink-400 dark:bg-pink-500/10' : 'border-slate-200 dark:border-slate-700 dark:bg-slate-800'}`}><p className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">Watch-Sticker</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Aktiv: {activeSticker.label}</p></button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2"><Sticker className="h-4 w-4 text-[#DB2777]" aria-hidden="true" /><h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">Smartwatch-Sticker</h2></div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Wähle deinen persönlichen Charakter-Sticker und optionalen Kurzstatus.</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {WATCH_STICKERS.map((sticker) => <button key={sticker.id} type="button" onClick={() => { onChangeWatchSticker(sticker.id); setWatchScreen('stickers'); }} className={`flex flex-col items-center rounded-xl border p-2.5 text-center ${sticker.id === watchStickerId ? 'border-[#DB2777] bg-pink-50/70 dark:border-pink-400 dark:bg-pink-950/30' : 'border-slate-200 bg-[#F6F9FC] dark:border-slate-700 dark:bg-slate-800'}`}>
                {sticker.imageSrc ? <img src={sticker.imageSrc} alt={sticker.label} className="h-11 w-11 rounded-full object-cover" style={{ objectPosition: sticker.cropPosition ?? '50% 35%', border: `2px solid ${sticker.accentHex}` }} /> : <span className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-slate-400 text-[11px] text-slate-500">Pur</span>}
                <span className="mt-1.5 text-xs font-bold text-[#0F1E2E] dark:text-slate-100">{sticker.label}</span>
              </button>)}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">{STICKER_QUICK_NOTES.map((note) => <button key={note} type="button" onClick={() => onChangeWatchStickerNote(note)} className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${watchStickerNote === note ? 'border-[#DB2777] bg-[#DB2777] text-white' : 'border-slate-200 bg-[#F6F9FC] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>{note}</button>)}</div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">Hinweis zu „Jetzt schummeln“</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Die Funktion bleibt eigenständig und wird nicht zu einem Lernmodus auf der Uhr. Im aktuell hochgeladenen Projekt ist diese Funktion noch nicht enthalten; deshalb wird hier noch kein Spickzettel-Transfer vorgetäuscht.</p>
          </section>
        </div>
      </div>
    </div>
  );
};
