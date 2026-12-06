import React, { useCallback, useEffect, useMemo, useState } from 'react';

type CharacterId = 'host' | 'blade' | 'joint' | 'lighter' | 'bong' | 'done';

interface CharacterStep {
  id: CharacterId;
  name: string;
  role: string;
  line: string;
  pitch: number;
  rate: number;
  accent: string;
}

const STEPS: CharacterStep[] = [
  {
    id: 'host', name: 'Skoolz KI', role: 'Deine persönliche Einführung',
    line: 'Willkommen bei Skoolz! Ich zeige dir gemeinsam mit unserem ziemlich eigenwilligen Team, wie du dein Tablet organisierst. Hör zu, probiere die Schritte aus und tippe auf Weiter, wenn du bereit bist.',
    pitch: 1.02, rate: 1.0, accent: '#a78bfa',
  },
  {
    id: 'blade', name: 'Die Klinge', role: 'Ordnung und Navigation',
    line: 'Yo. Ich bin für den Überblick zuständig. Auf deinem Startbildschirm findest du deine wichtigsten Bereiche. Fächer, Dateien und Apps sind nur einen Tipp entfernt. Und bitte: Nicht alles gleichzeitig öffnen. Ich krieg schon vom Zugucken Stress.',
    pitch: 0.78, rate: 0.88, accent: '#cbd5e1',
  },
  {
    id: 'joint', name: 'Der Joint', role: 'Fächer und Lernmaterial',
    line: 'Moin, ganz entspannt. In deinen Fächern sammelst du Schulbuchseiten, Notizen und Arbeitsblätter. Mit dem Scanner kannst du Seiten erfassen. Danach kannst du sie sortieren und später wiederfinden. Easy, oder?',
    pitch: 0.68, rate: 0.76, accent: '#d6a56b',
  },
  {
    id: 'lighter', name: 'Das Feuerzeug', role: 'Schnellzugriff und Einstellungen',
    line: 'Okay, aufgepasst! WLAN, Bluetooth, Helligkeit und Lautstärke findest du in den Schnelleinstellungen. Deine Apps verwaltest du im App-Bereich. Was freigegeben ist, bestimmt der Administrator. Zack, weiter gehts!',
    pitch: 1.34, rate: 1.18, accent: '#65e34f',
  },
  {
    id: 'bong', name: 'Die Bong', role: 'KI-Hilfe und dein Alltag',
    line: 'Tief durchatmen. Deine KI kann dir beim Verstehen von Lernstoff helfen, Inhalte zusammenfassen und dich beim Lernen unterstützen. Prüfe wichtige Ergebnisse immer selbst. Und jetzt: Mach Skoolz zu deinem eigenen Arbeitsplatz.',
    pitch: 0.9, rate: 0.84, accent: '#38c8ed',
  },
  {
    id: 'done', name: 'Das ganze Team', role: 'Du bist startklar',
    line: 'Das wars von uns! Wir bleiben hier, falls du das Tutorial später noch einmal brauchst. Viel Erfolg mit Skoolz!',
    pitch: 1.0, rate: 1.0, accent: '#a78bfa',
  },
];

interface CharacterTutorialOverlayProps {
  onContinue: () => void;
}

export const CharacterTutorialOverlay: React.FC<CharacterTutorialOverlayProps> = ({ onContinue }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  const stopSpeech = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((current: CharacterStep) => {
    stopSpeech();
    if (!soundOn || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(current.line);
    utterance.lang = 'de-DE';
    utterance.pitch = current.pitch;
    utterance.rate = current.rate;
    utterance.volume = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, [soundOn, stopSpeech]);

  useEffect(() => {
    if (stepIndex > 0) speak(step);
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [stepIndex]);

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const progress = useMemo(() => ((stepIndex + 1) / STEPS.length) * 100, [stepIndex]);

  const advance = () => {
    stopSpeech();
    if (isLast) onContinue();
    else setStepIndex((value) => Math.min(STEPS.length - 1, value + 1));
  };

  return (
    <main className="fixed inset-0 z-[100] flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#070910] px-4 py-6 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,rgba(83,68,160,.34),transparent_48%),radial-gradient(circle_at_85%_80%,rgba(22,164,185,.18),transparent_40%)]" />
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col overflow-hidden rounded-[30px] border border-white/10 bg-[#101522]/85 shadow-[0_35px_120px_rgba(0,0,0,.55)] backdrop-blur-2xl lg:min-h-[690px] lg:flex-row">
        <section className="relative flex min-h-[280px] flex-1 items-center justify-center overflow-hidden bg-black/20 p-3 sm:min-h-[390px] lg:min-h-[690px] lg:w-[58%]">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-cyan-400/10" />
          <img
            src="/skoolz-tutorial-team-3d.png"
            alt="Die vier Skoolz-Tutorialfiguren: Klinge, Joint, Feuerzeug und Bong als 3D-Cartoon-Team"
            className={`relative z-10 max-h-[440px] w-full object-contain transition duration-700 sm:max-h-[520px] lg:max-h-[620px] ${speaking ? 'scale-[1.015] drop-shadow-[0_0_30px_rgba(167,139,250,.25)]' : 'drop-shadow-[0_20px_40px_rgba(0,0,0,.4)]'}`}
          />
          <div className="absolute bottom-4 left-4 rounded-full border border-white/10 bg-black/35 px-3 py-1.5 text-xs text-white/65 backdrop-blur-lg">SKOOLZ · TUTORIAL-TEAM</div>
        </section>

        <section className="flex w-full flex-col justify-between gap-6 p-5 sm:p-8 lg:w-[42%] lg:p-10">
          <div>
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="text-xs font-semibold uppercase tracking-[.24em] text-white/45">Dein erster Start</div>
              <button onClick={() => { stopSpeech(); onContinue(); }} className="rounded-full px-3 py-2 text-xs text-white/55 transition hover:bg-white/10 hover:text-white">Überspringen</button>
            </div>
            <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, background: step.accent }} /></div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em]" style={{ color: step.accent }}>
              <span className={`h-2 w-2 rounded-full ${speaking ? 'animate-pulse' : ''}`} style={{ background: step.accent }} />
              Abschnitt {stepIndex + 1} von {STEPS.length}
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{step.name}</h1>
            <p className="mt-2 text-sm font-medium text-white/45">{step.role}</p>
            <div className="mt-7 rounded-3xl border border-white/10 bg-white/[.045] p-5 text-[15px] leading-7 text-white/85 shadow-inner sm:p-6">„{step.line}“</div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => { if (soundOn) stopSpeech(); setSoundOn((value) => !value); }} className="rounded-full border border-white/15 bg-white/[.06] px-4 py-2.5 text-sm text-white/80 transition hover:bg-white/10">{soundOn ? 'Ton an' : 'Ton aus'}</button>
              <button onClick={() => speak(step)} disabled={!soundOn} className="rounded-full border border-white/15 bg-white/[.06] px-4 py-2.5 text-sm text-white/80 transition hover:bg-white/10 disabled:opacity-40">{speaking ? 'Stimme erneut hören' : 'Nochmal anhören'}</button>
            </div>
            <button onClick={advance} className="flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-bold text-[#080b12] shadow-lg transition hover:brightness-110 active:scale-[.99]" style={{ background: `linear-gradient(110deg, ${step.accent}, #ffffff)` }}>
              {isLast ? 'Skoolz starten' : 'Weiter'} <span aria-hidden="true">→</span>
            </button>
            <p className="text-center text-[11px] leading-5 text-white/35">Die Sprachausgabe nutzt zunächst die deutsche Stimme deines Geräts. Eigene KI-Stimmen können später über einen Sprachdienst ergänzt werden.</p>
          </div>
        </section>
      </div>
    </main>
  );
};
