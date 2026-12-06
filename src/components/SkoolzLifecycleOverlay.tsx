import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, KeyRound, Lock, LogIn } from 'lucide-react';
import { BONE31_ICON_IMAGE } from '../data/initialData';
import type { PWAInstallState } from '../hooks/usePWAInstall';
import type {
  IntroStyle,
  LifecycleStage,
  OsFunctionKey,
  PinCredential,
  TabletBootSetupState,
  UserProfile,
} from '../types/os';
import { createPinHash, verifyPinHash } from '../utils/crypto';
import { BoneIntroOverlay } from './BoneIntroOverlay';
import { HauptschuleEntranceScene } from './HauptschuleEntranceScene';
import { SkoolzBootScreen } from './SkoolzBootScreen';

interface SkoolzLifecycleOverlayProps {
  stage: Exclude<LifecycleStage, 'app'>;
  introStyle: IntroStyle;
  onChangeIntroStyle: (style: IntroStyle) => void;
  user: UserProfile;
  pinCredential: PinCredential | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  bootModeEnabled: boolean;
  onSetBootModeEnabled: (enabled: boolean) => void;
  bootSetup: TabletBootSetupState;
  onUpdateBootSetup: (patch: Partial<TabletBootSetupState>) => void;
  onSyncFunctionAllowed: (key: OsFunctionKey, allowed: boolean) => void;
  pwaInstall: PWAInstallState;
  onFinishBoot: () => void;
  onSkipBootToAuth: () => void;
  onSkipAuthAndBoot: () => void;
  onFinishIntro: () => void;
  onCompleteAuth: (profile: UserProfile, newPinCred: PinCredential) => void;
  onUnlockExisting: () => void;
  onFinishOutro: () => void;
}

export const SkoolzLifecycleOverlay: React.FC<SkoolzLifecycleOverlayProps> = ({
  stage,
  introStyle,
  onChangeIntroStyle,
  user,
  pinCredential,
  isFullscreen,
  onToggleFullscreen,
  bootModeEnabled,
  onSetBootModeEnabled,
  bootSetup,
  onUpdateBootSetup,
  onSyncFunctionAllowed,
  pwaInstall,
  onFinishBoot,
  onSkipBootToAuth,
  onSkipAuthAndBoot,
  onFinishIntro,
  onCompleteAuth,
  onUnlockExisting,
  onFinishOutro,
}) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [className, setClassName] = useState(user.className);
  const [role, setRole] = useState<UserProfile['role']>(user.role);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [unlockPin, setUnlockPin] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [appTestOpen, setAppTestOpen] = useState(false);
  const [appTestPin, setAppTestPin] = useState('');
  const [appTestError, setAppTestError] = useState<string | null>(null);

  const completeSetupWithPins = async (firstPin: string, secondPin: string) => {
    if (busy) return;
    setAuthError(null);

    if (!name.trim()) {
      setAuthError('Bitte gib deinen Namen ein.');
      return;
    }
    if (!/^\d{6}$/.test(firstPin)) {
      setAuthError('Die Eltern-/Admin-PIN muss genau 6 Ziffern lang sein.');
      return;
    }
    if (firstPin !== secondPin) {
      setAuthError('Die beiden PIN-Eingaben stimmen nicht überein.');
      return;
    }

    setBusy(true);
    try {
      const cred = await createPinHash(firstPin);
      onCompleteAuth(
        {
          name: name.trim(),
          email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@skoolz.local`,
          className: className.trim() || 'PFA-Klasse',
          role,
        },
        cred
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await completeSetupWithPins(pinInput, pinConfirm);
  };

  const verifyAndUnlock = async (pinValue: string) => {
    if (!pinCredential || busy) return;
    setAuthError(null);

    if (!/^\d{6}$/.test(pinValue)) {
      setAuthError('Bitte 6-stellige PIN eingeben.');
      return;
    }

    setBusy(true);
    try {
      const valid = await verifyPinHash(pinValue, pinCredential.saltHex, pinCredential.hashHex);
      if (!valid) {
        setAuthError('Falsche PIN. Bitte erneut versuchen.');
        setUnlockPin('');
        return;
      }
      onUnlockExisting();
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifyAndUnlock(unlockPin);
  };

  return (
    <AnimatePresence mode="wait">
      {stage === 'boot' && (
        <SkoolzBootScreen
          key="stage-boot"
          userName={user.name}
          isFullscreen={isFullscreen}
          onToggleFullscreen={onToggleFullscreen}
          bootModeEnabled={bootModeEnabled}
          onSetBootModeEnabled={onSetBootModeEnabled}
          bootSetup={bootSetup}
          onUpdateBootSetup={onUpdateBootSetup}
          onSyncFunctionAllowed={onSyncFunctionAllowed}
          pwaInstall={pwaInstall}
          onFinishBootToIntro={onFinishBoot}
          onSkipToTablet={onSkipBootToAuth}
        />
      )}

      {stage === 'intro' && (
        <motion.div
          key={`stage-intro-${introStyle}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {introStyle === 'hauptschule' ? (
            <HauptschuleEntranceScene
              userName={user.name}
              onContinue={onFinishIntro}
              onSwitchIntroStyle={() => onChangeIntroStyle('comic3panel')}
            />
          ) : (
            <BoneIntroOverlay
              onContinue={onFinishIntro}
              onSwitchIntroStyle={() => onChangeIntroStyle('hauptschule')}
            />
          )}
        </motion.div>
      )}

      {stage === 'outro' && (
        <motion.div
          key="stage-outro"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-6 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="liquid-glass max-w-md rounded-3xl p-8 text-center"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600/12 text-teal-700 dark:text-teal-300">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Bis bald, {user.name}!
            </h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
              Alle CE-Ordner, Spickzettel, Scans und Watch-Sticker wurden sicher lokal gesichert.
            </p>
            <button
              type="button"
              onClick={onFinishOutro}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Zurück zur Anmeldung</span>
            </button>
          </motion.div>
        </motion.div>
      )}

      {stage === 'auth' && (
        <motion.div
          key="stage-auth"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="skoolz-shell fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="liquid-glass relative w-full max-w-xl rounded-3xl p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-700/70">
              <div className="flex items-center gap-3.5">
                <img
                  src={BONE31_ICON_IMAGE}
                  alt="Skoolz OS"
                  className="h-12 w-12 rounded-2xl border border-zinc-200 object-cover shadow-sm dark:border-zinc-700"
                />
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                    Skoolz OS · Anmeldung
                  </h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Helles Lern-OS mit CE-Ordner, Handy-PDF-Scanner, Watch-Spicker &amp; KI
                  </p>
                </div>
              </div>
            </div>

            {pinCredential ? (
              <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-5">
                <div className="smoked-subcard flex items-center gap-3 rounded-2xl p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--sk-accent)]/15 text-[var(--sk-accent)]">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Willkommen zurück, {user.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {user.className} · {user.email}
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="unlock-pin"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    6-stellige System-PIN eingeben
                  </label>
                  <input
                    id="unlock-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={unlockPin}
                    onChange={(e) => {
                      const next = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setUnlockPin(next);
                      if (next.length === 6) {
                        void verifyAndUnlock(next);
                      }
                    }}
                    placeholder="••••••"
                    className="smoked-subcard mt-1.5 w-full rounded-xl px-4 py-3 text-center text-lg font-bold tracking-[0.4em] text-zinc-900 font-mono-tabular focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                  />
                </div>

                {authError && (
                  <p
                    className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300"
                    role="alert"
                  >
                    {authError}
                  </p>
                )}

                <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
              </form>
            ) : (
              <form onSubmit={handleSetupSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="setup-name"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Vorname / Profilname
                    </label>
                    <input
                      id="setup-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="smoked-subcard mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="setup-class"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Klasse / Ausbildung
                    </label>
                    <input
                      id="setup-class"
                      type="text"
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      className="smoked-subcard mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="setup-email"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Konto-Adresse (lokal getrennt)
                    </label>
                    <input
                      id="setup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="smoked-subcard mt-1 w-full rounded-xl px-3.5 py-2 text-sm text-zinc-900 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="setup-role"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Profilrolle
                    </label>
                    <select
                      id="setup-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserProfile['role'])}
                      className="smoked-subcard mt-1 w-full rounded-xl px-3.5 py-2 text-sm font-semibold text-zinc-900 focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100 dark:[color-scheme:dark]"
                    >
                      <option value="Schüler">Schüler</option>
                      <option value="Eltern/Admin">Eltern / Admin</option>
                    </select>
                  </div>
                </div>

                <div className="smoked-subcard grid grid-cols-1 gap-3.5 rounded-2xl p-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="setup-pin1"
                      className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                      <span>6-stellige Schulmodus-PIN</span>
                    </label>
                    <input
                      id="setup-pin1"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="z. B. 123456"
                      className="smoked-subcard mt-1 w-full rounded-xl px-3.5 py-2 text-sm font-bold tracking-widest text-zinc-900 font-mono-tabular focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="setup-pin2"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      PIN bestätigen
                    </label>
                    <input
                      id="setup-pin2"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinConfirm}
                      onChange={(e) => {
                        const next = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setPinConfirm(next);
                        if (next.length === 6 && pinInput.length === 6 && next === pinInput) {
                          void completeSetupWithPins(pinInput, next);
                        }
                      }}
                      placeholder="6 Ziffern"
                      className="smoked-subcard mt-1 w-full rounded-xl px-3.5 py-2 text-sm font-bold tracking-widest text-zinc-900 font-mono-tabular focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                    />
                  </div>
                </div>

                {authError && (
                  <p
                    className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300"
                    role="alert"
                  >
                    {authError}
                  </p>
                )}

                <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
              </form>
            )}
            {/* Kleiner, sichtbarer Punkt unten links in der Anmeldung für App Test */}
            <button
              type="button"
              onClick={() => {
                setAppTestPin('');
                setAppTestError(null);
                setAppTestOpen(true);
              }}
              aria-label="App Test öffnen"
              title="App Test"
              className="absolute bottom-3 left-3 z-20 flex h-5 w-5 items-center justify-center rounded-full focus:outline-none"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--sk-accent)]/85 ring-2 ring-[var(--sk-accent)]/25 transition hover:scale-125" />
            </button>
          </motion.div>

          {/* App Test Pop-up */}
          <AnimatePresence>
            {appTestOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-60 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                onClick={() => setAppTestOpen(false)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6 }}
                  onClick={(e) => e.stopPropagation()}
                  className="liquid-glass w-full max-w-xs rounded-3xl p-6"
                >
                  <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                    App Test
                  </h2>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
                    PIN eingeben, um Anmeldung und Booten zu überspringen.
                  </p>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (appTestPin.trim() === '123') {
                        setAppTestOpen(false);
                        onSkipAuthAndBoot();
                      } else {
                        setAppTestError('Falsche PIN.');
                        setAppTestPin('');
                      }
                    }}
                    className="mt-4 space-y-3"
                  >
                    <input
                      type="password"
                      inputMode="numeric"
                      autoFocus
                      maxLength={6}
                      value={appTestPin}
                      onChange={(e) => {
                        setAppTestError(null);
                        setAppTestPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      }}
                      placeholder="PIN"
                      className="smoked-subcard w-full rounded-xl px-3.5 py-2.5 text-center text-base font-bold tracking-[0.35em] text-zinc-900 font-mono-tabular focus:border-[var(--sk-accent)] focus:outline-none dark:text-zinc-100"
                    />

                    {appTestError && (
                      <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                        {appTestError}
                      </p>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setAppTestOpen(false)}
                        className="smoked-subcard flex-1 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:brightness-110 dark:text-zinc-300"
                      >
                        Abbrechen
                      </button>
                      <button
                        type="submit"
                        className="flex-1 rounded-xl bg-[var(--sk-accent)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--sk-accent-hover)]"
                      >
                        Überspringen
                      </button>
                    </div>
                  </form>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
