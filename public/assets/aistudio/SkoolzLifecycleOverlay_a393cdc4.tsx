import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { TEAM_3D_IMAGE } from '../data/initialData';
import type {
  OutroVariant,
  PinCredential,
  SystemPhase,
  TutorialAudioMode,
  UserProfile,
} from '../types/os';
import { verifyPinCredential } from '../utils/crypto';
import { SkoolzCharacterStage } from './SkoolzCharacterStage';

interface SkoolzLifecycleOverlayProps {
  phase: SystemPhase;
  outroVariant: OutroVariant;
  userProfile: UserProfile | null;
  pinCredential: PinCredential | null;
  tutorialCompleted: boolean;
  preferredAudioMode: TutorialAudioMode;
  doneTasksCount: number;
  masteredCardsCount: number;
  documentsCount: number;
  onFinishIntro: () => void;
  onCompleteSetup: (
    profile: UserProfile,
    pinSixDigits: string
  ) => Promise<string | null>;
  onSignInExisting: () => void;
  onResetProfileToSetup: () => void;
  onFinishOutro: () => void;
}

export const SkoolzLifecycleOverlay: React.FC<SkoolzLifecycleOverlayProps> = ({
  phase,
  outroVariant,
  userProfile,
  pinCredential,
  tutorialCompleted,
  preferredAudioMode,
  doneTasksCount,
  masteredCardsCount,
  documentsCount,
  onFinishIntro,
  onCompleteSetup,
  onSignInExisting,
  onResetProfileToSetup,
  onFinishOutro,
}) => {
  // Setup form state (when no userProfile yet)
  const [displayName, setDisplayName] = useState('');
  const [schoolClass, setSchoolClass] = useState('Pflegefachkraft 24B');
  const [schoolName, setSchoolName] = useState('Pflegeschule Skoolz');
  const [setupPin, setSetupPin] = useState('');
  const [setupPinConfirm, setSetupPinConfirm] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Returning sign-in PIN verification
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const outroAudioLevelRef = useRef(0);

  // Auto-advance Intro smoothly after boot animation
  useEffect(() => {
    if (phase !== 'intro') return;
    const timer = window.setTimeout(() => {
      onFinishIntro();
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [phase, onFinishIntro]);

  // Auto-advance Outro smoothly
  useEffect(() => {
    if (phase !== 'outro') return;
    const timer = window.setTimeout(() => {
      onFinishOutro();
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [phase, onFinishOutro]);

  if (phase === 'ready') return null;

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanClass = schoolClass.trim();
    if (!cleanName) {
      setSetupError('Bitte gib deinen Namen ein.');
      return;
    }
    if (!cleanClass) {
      setSetupError('Bitte gib deine Klasse oder deinen Kurs ein.');
      return;
    }
    if (!/^\d{6}$/.test(setupPin)) {
      setSetupError('Bitte lege einen 6-stelligen Ziffern-PIN fest.');
      return;
    }
    if (setupPin !== setupPinConfirm) {
      setSetupError('Die beiden PIN-Eingaben stimmen nicht überein.');
      return;
    }

    setSubmitting(true);
    setSetupError(null);
    const err = await onCompleteSetup(
      {
        displayName: cleanName,
        schoolClass: cleanClass,
        schoolName: schoolName.trim() || 'Skoolz Tablet',
        createdAt: new Date().toLocaleDateString('de-DE'),
      },
      setupPin
    );
    setSubmitting(false);
    if (err) {
      setSetupError(err);
    }
  };

  const handleReturningLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinCredential) {
      onSignInExisting();
      return;
    }
    if (!/^\d{6}$/.test(loginPin)) {
      setLoginError('Bitte gib deinen 6-stelligen Administrator-PIN ein.');
      return;
    }
    const valid = await verifyPinCredential(loginPin, pinCredential);
    if (!valid) {
      setLoginError('PIN nicht korrekt. Bitte erneut versuchen.');
      return;
    }
    setLoginPin('');
    setLoginError(null);
    onSignInExisting();
  };

  // PHASE 1: INTRO (Liquid Signature Boot-Animation)
  if (phase === 'intro') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-white backdrop-blur-2xl"
        role="region"
        aria-label="Skoolz Startanimation"
      >
        <div className="skoolz-boot-reveal relative flex w-full max-w-xl flex-col items-center rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900/90 to-slate-950/95 p-8 text-center shadow-2xl">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1565A0] to-sky-400 shadow-lg shadow-sky-500/25">
            <Sparkles className="h-8 w-8 text-white" aria-hidden="true" />
          </div>

          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.25em] text-sky-400">
            Liquid Signature OS
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Skoolz
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Dein eigenes Tablet-System. Dein Schulalltag. Alles an einem Ort.
          </p>

          <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-full origin-left animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#1565A0] via-sky-400 to-cyan-300" />
          </div>

          <button
            type="button"
            onClick={onFinishIntro}
            className="mt-7 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <span>Weiter</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  // PHASE 2: ANMELDUNG (Ersteinrichtung oder Wiedereinloggen)
  if (phase === 'anmeldung') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="anmeldung-title"
      >
        <div className="liquid-glass w-full max-w-lg rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-4 border-b border-slate-200/70 pb-4 dark:border-slate-700/60">
            <img
              src={TEAM_3D_IMAGE}
              alt="Skoolz Team"
              className="h-14 w-20 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1565A0] dark:text-sky-400">
                Skoolz Anmeldung
              </p>
              <h2 id="anmeldung-title" className="text-xl font-bold text-[#0F1E2E] dark:text-slate-100">
                {userProfile ? `Willkommen zurück, ${userProfile.displayName}` : 'Einrichtungsassistent'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {userProfile
                  ? `${userProfile.schoolClass} · ${userProfile.schoolName}`
                  : 'Richte dein Tablet-Profil und den 6-stelligen Schutz-PIN ein.'}
              </p>
            </div>
          </div>

          {!userProfile ? (
            <form onSubmit={handleSetupSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="setup-name"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Dein Name
                  </label>
                  <input
                    id="setup-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      setSetupError(null);
                    }}
                    placeholder="z. B. Max"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-class"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Klasse / Kurs
                  </label>
                  <input
                    id="setup-class"
                    type="text"
                    value={schoolClass}
                    onChange={(e) => {
                      setSchoolClass(e.target.value);
                      setSetupError(null);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="setup-school"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Schule / Einrichtung
                </label>
                <input
                  id="setup-school"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="setup-pin"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Schutz-PIN (6 Ziffern)
                  </label>
                  <input
                    id="setup-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={setupPin}
                    onChange={(e) => {
                      setSetupPin(e.target.value.replace(/\D/g, ''));
                      setSetupError(null);
                    }}
                    placeholder="••••••"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular tracking-widest text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-pin-confirm"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    PIN bestätigen
                  </label>
                  <input
                    id="setup-pin-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={setupPinConfirm}
                    onChange={(e) => {
                      setSetupPinConfirm(e.target.value.replace(/\D/g, ''));
                      setSetupError(null);
                    }}
                    placeholder="••••••"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-mono-tabular tracking-widest text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {setupError && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                  {setupError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1565A0] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#115385] disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {tutorialCompleted
                    ? 'Anmelden & Skoolz öffnen'
                    : 'Anmelden & Pflicht-Tutorial starten'}
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleReturningLogin} className="mt-5 space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-slate-700/70 dark:bg-slate-900/60">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1565A0] text-sm font-bold text-white">
                  {userProfile.displayName.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0F1E2E] dark:text-slate-100">
                    {userProfile.displayName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {userProfile.schoolClass} · {userProfile.schoolName}
                  </p>
                </div>
                <UserCheck className="ml-auto h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              </div>

              {pinCredential && (
                <div>
                  <label
                    htmlFor="login-pin"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#1565A0]" aria-hidden="true" />
                    <span>Administrator-PIN zum Entsperren eingeben</span>
                  </label>
                  <input
                    id="login-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    value={loginPin}
                    onChange={(e) => {
                      setLoginPin(e.target.value.replace(/\D/g, ''));
                      setLoginError(null);
                    }}
                    placeholder="••••••"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-center text-lg font-mono-tabular tracking-[0.4em] text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              {loginError && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                  {loginError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={onResetProfileToSetup}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#1565A0] dark:text-slate-400"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Neues Profil einrichten</span>
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1565A0] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#115385]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Anmelden</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // PHASE 3: OUTRO (Tutorial-Abschluss ODER Abmelden-Outro — nahtlos animiert)
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-white backdrop-blur-2xl"
      role="region"
      aria-label="Skoolz Outro"
    >
      <div className="skoolz-boot-reveal w-full max-w-xl rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-7 text-center shadow-2xl">
        {outroVariant === 'tutorial_complete' ? (
          <>
            <SkoolzCharacterStage
              spotlightIndex={-1}
              isSpeaking
              audioMode={preferredAudioMode}
              audioLevelRef={outroAudioLevelRef}
            />
            <h2 className="mt-5 text-2xl font-bold text-white">
              Bis gleich im Schulalltag{userProfile ? `, ${userProfile.displayName}` : ''}!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Klinge, Joint, Feuerzeug, Bong und Ratte haben alles freigeschaltet. Dein Skoolz-System startet jetzt.
            </p>
            <button
              type="button"
              onClick={onFinishOutro}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1565A0] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#115385]"
            >
              <span>Launcher öffnen</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1565A0]/30 text-sky-300">
              <LogOut className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-white">
              Auf Wiedersehen{userProfile ? `, ${userProfile.displayName}` : ''}!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Alle {documentsCount} Dokumente, {doneTasksCount} erledigten Aufgaben und {masteredCardsCount} gelernten Karten sind gesichert.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onFinishOutro}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <span>Zur Anmeldung</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
