import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Maximize2,
  Minimize2,
  Zap,
} from 'lucide-react';
import type { SchoolTab } from './SchulOrdnerApp';
import {
  TutorialCharacterSprite,
  type TutorialHostId,
} from './TutorialCharacterSprite';

export interface TutorialStepStatus {
  step1Subjects: boolean;
  step2Devices: boolean;
  step3SchoolMode: boolean;
  step4Workspace: boolean;
}

export type TutorialQuickAction =
  | { type: 'school'; tab: SchoolTab; learnSub?: 'Aufgaben' | 'Lernkarten' | 'KI-Assistent' }
  | { type: 'bluetooth' }
  | { type: 'phone' }
  | { type: 'watch' }
  | { type: 'freigaben'; tab: 'apps' | 'functions' }
  | { type: 'workspace'; tab: 'gmail' | 'drive' };

interface OnboardingTutorialBarProps {
  stepsDone: TutorialStepStatus;
  onQuickJump: (action: TutorialQuickAction) => void;
  onComplete: () => void;
}

interface TutorialStepDef {
  id: number;
  hostId: TutorialHostId;
  hostName: string;
  hostTagline: string;
  tapLines: string[];
  shortLabel: string;
  title: string;
  taskText: string;
  accentFrom: string;
  accentTo: string;
  primaryAction: { label: string; target: TutorialQuickAction };
  secondaryActions: Array<{ label: string; target: TutorialQuickAction }>;
}

const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 0,
    hostId: 'blade',
    hostName: 'Klinge',
    hostTagline: 'Chef für Fächer & Ordnung',
    tapLines: [
      'Messerscharf sortiert! Klick unten, dann landest du direkt bei Fächern & Notizen.',
      'Alles sauber getrennt — Fach anlegen oder Aufgabe abhaken, schon geht es weiter!',
    ],
    shortLabel: 'Klinge · Fächer',
    title: 'Klinge übernimmt · Fächer & Ordner',
    taskText:
      'Spring direkt in deine Fächer & Ordner: Lege ein neues Fach an, bearbeite eine Notiz oder hake eine Aufgabe ab.',
    accentFrom: '#334155',
    accentTo: '#64748B',
    primaryAction: {
      label: 'Direkt zu Fächer & Ordner',
      target: { type: 'school', tab: 'Ordner' },
    },
    secondaryActions: [
      {
        label: 'Aufgaben & Lernkarten',
        target: { type: 'school', tab: 'Lernzentrum', learnSub: 'Aufgaben' },
      },
    ],
  },
  {
    id: 1,
    hostId: 'joint',
    hostName: 'Jay',
    hostTagline: 'Chef für Handy, Uhr & Sync',
    tapLines: [
      'Ganz entspannt vernetzt: Kopple Handy oder Uhr per Bluetooth mit 1x Auto-Install!',
      'Ein Zug reicht — einmal gekoppelt, synchronisieren sich deine PDFs & Lernkarten selbst.',
    ],
    shortLabel: 'Jay · Geräte',
    title: 'Jay übernimmt · Handy, Uhr & Bluetooth',
    taskText:
      'Öffne direkt die Bluetooth-Kopplung oder wechsle auf Handy bzw. Uhr und synchronisiere ein Gerät.',
    accentFrom: '#92400E',
    accentTo: '#D97706',
    primaryAction: {
      label: 'Bluetooth-Kopplung öffnen',
      target: { type: 'bluetooth' },
    },
    secondaryActions: [
      { label: 'Handy-App', target: { type: 'phone' } },
      { label: 'Uhr', target: { type: 'watch' } },
    ],
  },
  {
    id: 2,
    hostId: 'lighter',
    hostName: 'Clip',
    hostTagline: 'Chef für Schulmodus & Regeln',
    tapLines: [
      'Klick-Klack! Mit mir zündest du genau die Apps an, die im Schulmodus erlaubt bleiben.',
      'Volle Kontrolle über Schulbeginn, Schulfrei und einzelne App-Freigaben!',
    ],
    shortLabel: 'Clip · Freigaben',
    title: 'Clip übernimmt · Schulmodus & Freigaben',
    taskText:
      'Geh direkt in die App- oder Funktions-Freigaben und stelle ein, was bei Schulbeginn aktiv bleibt.',
    accentFrom: '#15803D',
    accentTo: '#22C55E',
    primaryAction: {
      label: 'App-Freigaben einstellen',
      target: { type: 'freigaben', tab: 'apps' },
    },
    secondaryActions: [
      { label: 'Funktions-Freigaben', target: { type: 'freigaben', tab: 'functions' } },
    ],
  },
  {
    id: 3,
    hostId: 'bong',
    hostName: 'Blubb',
    hostTagline: 'Chef für Gmail & Drive Cloud',
    tapLines: [
      'Blubb-blubb! Ich schick deine fertige App-ZIP & das Android-Paket direkt auf Google Drive.',
      'Und im Gmail-Bereich checkst & sendest du deine Mails ohne Umwege!',
    ],
    shortLabel: 'Blubb · Cloud',
    title: 'Blubb übernimmt · Gmail & Google Drive',
    taskText:
      'Öffne direkt Google Drive Backup oder dein Gmail-Postfach, verbinde Google und sichere deine Pakete.',
    accentFrom: '#0E7490',
    accentTo: '#06B6D4',
    primaryAction: {
      label: 'Direkt zu Google Drive Backup',
      target: { type: 'workspace', tab: 'drive' },
    },
    secondaryActions: [
      { label: 'Gmail-Postfach öffnen', target: { type: 'workspace', tab: 'gmail' } },
    ],
  },
];

export const OnboardingTutorialBar: React.FC<OnboardingTutorialBarProps> = ({
  stepsDone,
  onQuickJump,
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [minimized, setMinimized] = useState(false);
  const [bounceCount, setBounceCount] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const currentStep = TUTORIAL_STEPS[stepIdx];

  const isStepCompleted = (idx: number) =>
    (idx === 0 && stepsDone.step1Subjects) ||
    (idx === 1 && stepsDone.step2Devices) ||
    (idx === 2 && stepsDone.step3SchoolMode) ||
    (idx === 3 && stepsDone.step4Workspace);

  const currentDone = isStepCompleted(stepIdx);
  const isLastStep = stepIdx === TUTORIAL_STEPS.length - 1;
  const completedCount = [0, 1, 2, 3].filter(isStepCompleted).length;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 8,
      ry: (px - 0.5) * 10,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleTapHost = () => {
    setBounceCount((c) => c + 1);
    setLineIdx((i) => i + 1);
  };

  if (minimized) {
    return (
      <div className="pointer-events-none fixed right-5 bottom-5 z-30">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="tutorial-3d-enter pointer-events-auto flex items-center gap-3 rounded-2xl border border-[#1565A0]/35 bg-white/95 px-4 py-2.5 text-left shadow-[0_18px_40px_rgba(15,30,46,0.24)] backdrop-blur-md transition duration-200 hover:-translate-y-1"
        >
          <TutorialCharacterSprite
            hostId={currentStep.hostId}
            active
            sizeClass="h-11 w-11"
          />
          <div>
            <div className="text-xs font-bold text-[#0F1E2E]">
              {currentStep.hostName} · Schritt {stepIdx + 1}/4
            </div>
            <div className="text-[11px] font-medium text-[#1565A0]">
              {completedCount}/4 erledigt · Aufklappen
            </div>
          </div>
          <Maximize2 className="ml-1 h-4 w-4 text-[#64748B]" />
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 left-4 z-30 flex justify-end sm:left-auto">
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        className="tutorial-3d-enter pointer-events-auto relative w-full max-w-[590px] rounded-[26px] border border-[#1565A0]/25 bg-white/96 p-5 shadow-[0_30px_70px_rgba(15,30,46,0.24),0_4px_18px_rgba(21,101,160,0.14)] backdrop-blur-xl transition-transform duration-200 ease-out"
        style={{
          transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Dynamic 3D Specular Sheen */}
        <div
          className="pointer-events-none absolute inset-0 rounded-[26px] opacity-65 transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(56, 189, 248, 0.16), transparent 55%)`,
          }}
        />

        {/* Top Bar: Interactive 4-Host Switcher + Minimize / Finish */}
        <div
          className="relative mb-4 flex flex-wrap items-center justify-between gap-2"
          style={{ transform: 'translateZ(16px)' }}
        >
          <div className="flex items-center gap-1.5">
            {TUTORIAL_STEPS.map((s, idx) => {
              const done = isStepCompleted(idx);
              const active = idx === stepIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setStepIdx(idx);
                    setLineIdx(0);
                    setBounceCount((c) => c + 1);
                    onQuickJump(s.primaryAction.target);
                  }}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all duration-200 ${
                    active
                      ? '-translate-y-0.5 bg-[#0F1E2E] text-white shadow-[0_8px_18px_rgba(15,30,46,0.25)]'
                      : done
                        ? 'bg-[#DCFCE7] text-[#166534] hover:-translate-y-0.5'
                        : 'bg-[#EDF3F9] text-[#64748B] hover:bg-[#E2ECF7] hover:text-[#0F1E2E]'
                  }`}
                >
                  <span>{done ? '✓' : idx + 1}</span>
                  <span className="hidden sm:inline">{s.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#F6F9FC] hover:text-[#0F1E2E]"
              title="Tutorial minimieren"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#64748B] transition hover:bg-[#F6F9FC] hover:text-[#0F1E2E]"
            >
              Beenden
            </button>
          </div>
        </div>

        {/* 3D Animated Character Stage + Step Content */}
        <div
          key={stepIdx}
          className="tutorial-step-flip-3d relative flex flex-col gap-4 sm:flex-row sm:items-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Interactive 3D Character Pedestal */}
          <button
            type="button"
            onClick={handleTapHost}
            title={`Tippe auf ${currentStep.hostName}`}
            className="group relative flex h-28 w-28 shrink-0 cursor-pointer flex-col items-center justify-center self-center rounded-3xl border border-[#E4ECF5] bg-gradient-to-b from-[#F8FBFF] to-[#EBF3FB] p-2 shadow-[inset_0_2px_8px_rgba(255,255,255,0.9),0_16px_32px_rgba(15,30,46,0.14)] transition hover:scale-105 sm:self-auto"
            style={{ transform: 'translateZ(30px)', transformStyle: 'preserve-3d' }}
          >
            {/* 3D Orbital Ring */}
            <div
              className="tutorial-orbit-ring pointer-events-none absolute inset-1.5 rounded-full border-2 border-dashed"
              style={{ borderColor: `${currentStep.accentTo}66` }}
            />
            <TutorialCharacterSprite
              hostId={currentStep.hostId}
              active
              bounceKey={bounceCount}
              sizeClass="h-22 w-22"
            />
            <div className="tutorial-floor-shadow pointer-events-none absolute bottom-1.5 h-2 w-14 rounded-full bg-[#0F1E2E]/25 blur-[3px]" />
            <span className="sr-only">{currentStep.hostName} antippen</span>
          </button>

          {/* Character Speech Bubble + Direct Schnellzugriff */}
          <div className="min-w-0 flex-1" style={{ transform: 'translateZ(18px)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0F1E2E]">{currentStep.title}</h3>
                <div className="text-[11px] font-medium text-[#1565A0]">
                  {currentStep.hostTagline}
                </div>
              </div>
              <span
                className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  currentDone
                    ? 'bg-[#DCFCE7] text-[#166534]'
                    : 'bg-[#EDF5FC] text-[#1565A0]'
                }`}
              >
                {currentDone && <CheckCircle2 className="h-3 w-3" />}
                {currentDone ? 'Erledigt' : 'Offen'}
              </span>
            </div>

            {/* Interactive Speech Bubble */}
            <div
              onClick={handleTapHost}
              className="mt-2 cursor-pointer rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3 py-2 text-xs leading-relaxed text-[#0F1E2E] transition hover:border-[#1565A0]/35"
            >
              „{currentStep.tapLines[lineIdx % currentStep.tapLines.length]}“
              <span className="mt-0.5 block text-[11px] text-[#64748B]">
                {currentStep.taskText}
              </span>
            </div>

            {/* Schnellzugriff Buttons Directly to Target Setting */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBounceCount((c) => c + 1);
                  onQuickJump(currentStep.primaryAction.target);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-3.5 py-2 text-xs font-bold text-white shadow-[0_6px_16px_rgba(21,101,160,0.28)] transition hover:-translate-y-0.5 hover:bg-[#115385]"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>{currentStep.primaryAction.label}</span>
              </button>

              {currentStep.secondaryActions.map((sec) => (
                <button
                  key={sec.label}
                  type="button"
                  onClick={() => {
                    setBounceCount((c) => c + 1);
                    onQuickJump(sec.target);
                  }}
                  className="rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3 py-2 text-xs font-semibold text-[#0F1E2E] transition hover:-translate-y-0.5 hover:border-[#1565A0]/45 hover:bg-white"
                >
                  {sec.label}
                </button>
              ))}

              <button
                type="button"
                disabled={!currentDone}
                onClick={() => {
                  if (isLastStep) {
                    onComplete();
                  } else {
                    const nextIdx = stepIdx + 1;
                    setStepIdx(nextIdx);
                    setLineIdx(0);
                    setBounceCount((c) => c + 1);
                    onQuickJump(TUTORIAL_STEPS[nextIdx].primaryAction.target);
                  }
                }}
                className={`ml-auto flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  currentDone
                    ? 'bg-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)] hover:-translate-y-0.5 hover:bg-[#15803D]'
                    : 'cursor-not-allowed border border-[#E4ECF5] bg-[#F6F9FC] text-[#94A3B8]'
                }`}
                title={
                  currentDone
                    ? 'Weiter zum nächsten Teil'
                    : 'Öffne den Schnellzugriff und führe eine Aktion aus'
                }
              >
                {!currentDone && <Lock className="h-3.5 w-3.5" />}
                <span>{isLastStep ? 'Abschließen' : 'Weiter'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
