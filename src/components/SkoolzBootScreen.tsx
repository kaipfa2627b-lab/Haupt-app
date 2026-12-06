import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  HardDrive,
  Home,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react';
import { BONE31_ICON_IMAGE } from '../data/initialData';
import type { PWAInstallState } from '../hooks/usePWAInstall';
import type {
  OsFunctionKey,
  PermissionStatusState,
  TabletBootSetupState,
} from '../types/os';

interface SkoolzBootScreenProps {
  userName: string;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  bootModeEnabled: boolean;
  onSetBootModeEnabled: (enabled: boolean) => void;
  bootSetup: TabletBootSetupState;
  onUpdateBootSetup: (patch: Partial<TabletBootSetupState>) => void;
  onSyncFunctionAllowed: (key: OsFunctionKey, allowed: boolean) => void;
  pwaInstall: PWAInstallState;
  onFinishBootToIntro: () => void;
  onSkipToTablet: () => void;
}

async function queryBrowserPermission(
  name: 'camera' | 'microphone'
): Promise<PermissionStatusState> {
  try {
    if (!navigator.permissions?.query) return 'pending';
    const status = await navigator.permissions.query({ name: name as PermissionName });
    if (status.state === 'granted') return 'granted';
    if (status.state === 'denied') return 'denied';
    return 'pending';
  } catch {
    return 'pending';
  }
}

export const SkoolzBootScreen: React.FC<SkoolzBootScreenProps> = ({
  userName,
  isFullscreen,
  onToggleFullscreen,
  bootModeEnabled,
  onSetBootModeEnabled,
  bootSetup,
  onUpdateBootSetup,
  onSyncFunctionAllowed,
  pwaInstall,
  onFinishBootToIntro,
  onSkipToTablet,
}) => {
  const [percent, setPercent] = useState(0);
  const [autoBootPaused, setAutoBootPaused] = useState(!bootSetup.setupCompleted);
  const [requestingKey, setRequestingKey] = useState<string | null>(null);
  const [startHint, setStartHint] = useState<string | null>(null);
  const [showIOSStartGuide, setShowIOSStartGuide] = useState(false);

  // Inspect real browser / tablet permissions cleanly on boot
  useEffect(() => {
    let cancelled = false;

    const checkCurrentPermissions = async () => {
      const [camState, micState] = await Promise.all([
        queryBrowserPermission('camera'),
        queryBrowserPermission('microphone'),
      ]);

      let notifState: PermissionStatusState = 'unsupported';
      if (typeof Notification !== 'undefined') {
        notifState =
          Notification.permission === 'granted'
            ? 'granted'
            : Notification.permission === 'denied'
              ? 'denied'
              : 'pending';
      }

      let persisted = bootSetup.storagePersisted;
      try {
        if (navigator.storage?.persisted) {
          persisted = await navigator.storage.persisted();
        }
      } catch {
        // Ignore storage persistence probe failure
      }

      const nativeHomeActive = Boolean(window.SkoolzAndroidBridge?.isDefaultHome?.());

      if (!cancelled) {
        onUpdateBootSetup({
          cameraGranted: camState === 'pending' ? bootSetup.cameraGranted : camState,
          micGranted: micState === 'pending' ? bootSetup.micGranted : micState,
          notificationsGranted: notifState,
          storagePersisted: persisted,
          tabletStartEnabled:
            bootSetup.tabletStartEnabled || pwaInstall.isInstalled || nativeHomeActive,
        });
      }
    };

    void checkCurrentPermissions();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Boot gauge animation 0% -> 100%
  useEffect(() => {
    const startTs = performance.now();
    const duration = bootSetup.setupCompleted ? 2600 : 1900;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const raw = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - raw, 3);
      const nextPct = Math.min(100, Math.round(eased * 100));
      setPercent(nextPct);
      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [bootSetup.setupCompleted]);

  // Auto-advance only when setup was already completed & user didn't pause
  useEffect(() => {
    if (percent < 100 || autoBootPaused || !bootSetup.setupCompleted) return;
    const t = window.setTimeout(() => {
      onFinishBootToIntro();
    }, 650);
    return () => window.clearTimeout(t);
  }, [percent, autoBootPaused, bootSetup.setupCompleted, onFinishBootToIntro]);

  const handleRequestTabletStart = useCallback(async () => {
    setAutoBootPaused(true);
    setRequestingKey('start');
    setStartHint(null);
    try {
      const outcome = await pwaInstall.install();
      if (outcome === 'accepted' || outcome === 'native-android') {
        onUpdateBootSetup({
          tabletStartEnabled: true,
          taskTakeoverEnabled: true,
          lastCheckedAt: new Date().toISOString(),
        });
        onSetBootModeEnabled(true);
        setStartHint('Skoolz OS wurde als Tablet-Start verknüpft.');
      } else if (outcome === 'ios-guide') {
        setShowIOSStartGuide(true);
        onUpdateBootSetup({
          tabletStartEnabled: true,
          lastCheckedAt: new Date().toISOString(),
        });
      } else {
        onUpdateBootSetup({
          tabletStartEnabled: true,
          taskTakeoverEnabled: true,
          lastCheckedAt: new Date().toISOString(),
        });
        onSetBootModeEnabled(true);
        setStartHint(
          pwaInstall.isInstalled
            ? 'Tablet-Startbildschirm bereits aktiv.'
            : 'Tablet-Start bereit: Im Browser-Menü „Zum Startbildschirm“ oder in der Android APK als Start-Launcher wählen.'
        );
      }
    } finally {
      setRequestingKey(null);
    }
  }, [onSetBootModeEnabled, onUpdateBootSetup, pwaInstall]);

  const handleToggleTaskTakeover = useCallback(() => {
    setAutoBootPaused(true);
    const next = !bootSetup.taskTakeoverEnabled;
    onUpdateBootSetup({
      taskTakeoverEnabled: next,
      tabletStartEnabled: next ? true : bootSetup.tabletStartEnabled,
      lastCheckedAt: new Date().toISOString(),
    });
    onSetBootModeEnabled(next);
    window.SkoolzAndroidBridge?.setBootAutostart?.(next);
    if (next && !isFullscreen) {
      onToggleFullscreen();
    }
  }, [
    bootSetup.tabletStartEnabled,
    bootSetup.taskTakeoverEnabled,
    isFullscreen,
    onSetBootModeEnabled,
    onToggleFullscreen,
    onUpdateBootSetup,
  ]);

  const handleRequestMediaPermissions = useCallback(async () => {
    setAutoBootPaused(true);
    setRequestingKey('media');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        onUpdateBootSetup({
          cameraGranted: 'unsupported',
          micGranted: 'unsupported',
        });
        return;
      }

      let camState: PermissionStatusState = bootSetup.cameraGranted;
      let micState: PermissionStatusState = bootSetup.micGranted;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        stream.getTracks().forEach((t) => t.stop());
        camState = 'granted';
        micState = 'granted';
      } catch {
        try {
          const vStream = await navigator.mediaDevices.getUserMedia({ video: true });
          vStream.getTracks().forEach((t) => t.stop());
          camState = 'granted';
        } catch {
          camState = 'denied';
        }
        try {
          const aStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          aStream.getTracks().forEach((t) => t.stop());
          micState = 'granted';
        } catch {
          micState = 'denied';
        }
      }

      onUpdateBootSetup({
        cameraGranted: camState,
        micGranted: micState,
        lastCheckedAt: new Date().toISOString(),
      });
      if (camState === 'granted') onSyncFunctionAllowed('camera', true);
      if (micState === 'granted') onSyncFunctionAllowed('mic', true);
    } finally {
      setRequestingKey(null);
    }
  }, [bootSetup.cameraGranted, bootSetup.micGranted, onSyncFunctionAllowed, onUpdateBootSetup]);

  const handleRequestNotifications = useCallback(async () => {
    setAutoBootPaused(true);
    setRequestingKey('notifications');
    try {
      if (typeof Notification === 'undefined') {
        onUpdateBootSetup({ notificationsGranted: 'unsupported' });
        return;
      }
      const res = await Notification.requestPermission();
      const mapped: PermissionStatusState =
        res === 'granted' ? 'granted' : res === 'denied' ? 'denied' : 'pending';
      onUpdateBootSetup({
        notificationsGranted: mapped,
        lastCheckedAt: new Date().toISOString(),
      });
      onSyncFunctionAllowed('notifications', mapped === 'granted');
    } finally {
      setRequestingKey(null);
    }
  }, [onSyncFunctionAllowed, onUpdateBootSetup]);

  const handleRequestStorageAndSync = useCallback(async () => {
    setAutoBootPaused(true);
    setRequestingKey('storage');
    try {
      let persisted = true;
      if (navigator.storage?.persist) {
        persisted = await navigator.storage.persist();
      }
      onUpdateBootSetup({
        storagePersisted: persisted,
        lastCheckedAt: new Date().toISOString(),
      });
      onSyncFunctionAllowed('bluetooth', true);
      onSyncFunctionAllowed('wifi', true);
      onSyncFunctionAllowed('multitasking', true);
    } finally {
      setRequestingKey(null);
    }
  }, [onSyncFunctionAllowed, onUpdateBootSetup]);

  const handleGrantAllAndTakeover = useCallback(async () => {
    setAutoBootPaused(true);
    setRequestingKey('all');
    try {
      window.SkoolzAndroidBridge?.requestAllPermissions?.();
      await handleRequestMediaPermissions();
      await handleRequestNotifications();
      await handleRequestStorageAndSync();
      await handleRequestTabletStart();

      onSetBootModeEnabled(true);
      onUpdateBootSetup({
        setupCompleted: true,
        tabletStartEnabled: true,
        taskTakeoverEnabled: true,
        lastCheckedAt: new Date().toISOString(),
      });

      if (!isFullscreen) {
        onToggleFullscreen();
      }
    } finally {
      setRequestingKey(null);
    }
  }, [
    handleRequestMediaPermissions,
    handleRequestNotifications,
    handleRequestStorageAndSync,
    handleRequestTabletStart,
    isFullscreen,
    onSetBootModeEnabled,
    onToggleFullscreen,
    onUpdateBootSetup,
  ]);

  const handleCompleteAndProceed = (destination: 'intro' | 'tablet') => {
    onUpdateBootSetup({
      setupCompleted: true,
      lastCheckedAt: new Date().toISOString(),
    });
    if (destination === 'intro') {
      onFinishBootToIntro();
    } else {
      onSkipToTablet();
    }
  };

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - percent / 100);

  const readyItemsCount = [
    bootSetup.tabletStartEnabled || pwaInstall.isInstalled,
    bootSetup.taskTakeoverEnabled && bootModeEnabled,
    bootSetup.cameraGranted === 'granted' || bootSetup.micGranted === 'granted',
    bootSetup.notificationsGranted === 'granted',
    bootSetup.storagePersisted,
  ].filter(Boolean).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#0D0E11] px-4 py-6 text-zinc-100 sm:px-8 sm:py-8"
    >
      {/* Subtle Ambient Carbon/Lime Radial Halos — Zero Dark Blue */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.22, 0.34, 0.22] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -left-24 -top-24 h-96 w-96 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(183,255,53,0.22), transparent 70%)' }}
        />
        <motion.div
          animate={{ scale: [1.05, 0.96, 1.05], opacity: [0.16, 0.26, 0.16] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 -right-24 h-[28rem] w-[28rem] rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.22), transparent 70%)' }}
        />
      </div>

      {/* Top Tablet Header */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#B7FF35]">
            <Tablet className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-extrabold tracking-wide text-white">
              SKOOLZ OS · TABLET-START &amp; RECHTE
            </p>
            <p className="text-[11px] text-zinc-400">
              {userName} · Bereit für Tablet-Übernahme
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/15"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-[#B7FF35]" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 text-[#B7FF35]" aria-hidden="true" />
            )}
            <span>{isFullscreen ? 'Vollbild verlassen' : '100% Vollbild-Tablet'}</span>
          </button>

          {bootSetup.setupCompleted && (
            <button
              type="button"
              onClick={() => setAutoBootPaused((p) => !p)}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/15"
            >
              {autoBootPaused ? 'Auto-Start fortsetzen' : 'Anhalten'}
            </button>
          )}
        </div>
      </div>

      {/* Center Holographic Glass Tablet Hub */}
      <div className="relative z-10 mx-auto my-6 grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Animated Orbital Energy Core & 100% Ring */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center justify-center rounded-3xl border border-white/12 bg-[#16181D]/90 p-7 shadow-2xl backdrop-blur-xl lg:col-span-5"
        >
          <div className="relative flex h-48 w-48 items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 rounded-full border border-dashed border-white/15"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-4 rounded-full border border-[#B7FF35]/25"
            />

            <svg className="h-44 w-44 -rotate-90" viewBox="0 0 156 156" aria-hidden="true">
              <circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="8"
              />
              <circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke="#B7FF35"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                style={{ transition: 'stroke-dashoffset 80ms linear' }}
              />
            </svg>

            <div className="absolute flex flex-col items-center justify-center">
              <motion.img
                src={BONE31_ICON_IMAGE}
                alt="Skoolz OS Kern"
                animate={{ scale: percent === 100 ? [1, 1.06, 1] : 1 }}
                transition={{ duration: 0.5 }}
                className="h-14 w-14 rounded-2xl border border-white/25 object-cover shadow-lg"
              />
              <span className="mt-2 text-2xl font-extrabold tracking-tight text-white font-mono-tabular">
                {percent}%
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#B7FF35]">
                {percent === 100 ? 'Tablet Bereit' : 'Booting OS'}
              </span>
            </div>
          </div>

          <h1 className="mt-4 text-center text-xl font-extrabold tracking-tight text-white">
            Ein Tablet. Ein Start.
          </h1>
          <p className="mt-1 text-center text-xs leading-relaxed text-zinc-400">
            Hol dir beim Booten alle Tablet-Berechtigungen und füge Skoolz OS direkt als Start-App &amp; Aufgaben-Zentrale ein.
          </p>

          <button
            type="button"
            onClick={() => void handleGrantAllAndTakeover()}
            disabled={requestingKey === 'all'}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#B7FF35] px-4 py-3 text-xs font-extrabold text-zinc-950 shadow-lg transition hover:bg-[#c8ff66] disabled:opacity-60"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>
              {requestingKey === 'all'
                ? 'Berechtigungen werden eingeholt …'
                : 'Alle Rechte einholen & als Start einfügen'}
            </span>
          </button>

          {startHint && (
            <p className="mt-3 rounded-xl border border-[#B7FF35]/30 bg-[#191D16] px-3 py-2 text-center text-[11px] leading-relaxed text-[#d9ff8f]">
              {startHint}
            </p>
          )}
        </motion.div>

        {/* Right: Interactive Boot Permissions & Tablet Launcher Takeover */}
        <div className="space-y-2.5 lg:col-span-7">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Funktionen &amp; Berechtigungen einholen
            </span>
            <span className="text-xs font-semibold text-[#B7FF35] font-mono-tabular">
              {readyItemsCount}/5 aktiviert
            </span>
          </div>

          {/* 1. App als Tablet-Start einfügen */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
              bootSetup.tabletStartEnabled || pwaInstall.isInstalled
                ? 'border-[#B7FF35]/40 bg-[#191D16]'
                : 'border-white/15 bg-white/5'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  bootSetup.tabletStartEnabled || pwaInstall.isInstalled
                    ? 'bg-[#B7FF35]/15 text-[#B7FF35]'
                    : 'bg-white/10 text-zinc-300'
                }`}
              >
                <Home className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  App als Tablet-Start einfügen
                </p>
                <p className="truncate text-xs text-zinc-400">
                  Startbildschirm-App &amp; Android Standard-Launcher festlegen
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleRequestTabletStart()}
              disabled={requestingKey === 'start'}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                bootSetup.tabletStartEnabled || pwaInstall.isInstalled
                  ? 'border border-[#B7FF35]/35 bg-[#B7FF35]/15 text-[#B7FF35]'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {pwaInstall.isInstalled
                ? 'Als Start aktiv ✓'
                : bootSetup.tabletStartEnabled
                  ? 'Eingerichtet ✓'
                  : 'Als Start einfügen'}
            </button>
          </motion.div>

          {/* 2. System-Aufgabe & Boot-Autostart übernehmen */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
              bootSetup.taskTakeoverEnabled && bootModeEnabled
                ? 'border-[#B7FF35]/40 bg-[#191D16]'
                : 'border-white/15 bg-white/5'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  bootSetup.taskTakeoverEnabled && bootModeEnabled
                    ? 'bg-[#B7FF35]/15 text-[#B7FF35]'
                    : 'bg-white/10 text-zinc-300'
                }`}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  Aufgabe übernehmen &amp; Boot-Start
                </p>
                <p className="truncate text-xs text-zinc-400">
                  Beim Tablet-Einschalten direkt als Lern- &amp; Schulsystem starten
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleTaskTakeover}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                bootSetup.taskTakeoverEnabled && bootModeEnabled
                  ? 'border border-[#B7FF35]/35 bg-[#B7FF35]/15 text-[#B7FF35]'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {bootSetup.taskTakeoverEnabled && bootModeEnabled
                ? 'Übernommen ✓'
                : 'Übernehmen'}
            </button>
          </motion.div>

          {/* 3. Kamera & Mikrofon */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
              bootSetup.cameraGranted === 'granted' && bootSetup.micGranted === 'granted'
                ? 'border-[#B7FF35]/40 bg-[#191D16]'
                : 'border-white/15 bg-white/5'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  bootSetup.cameraGranted === 'granted' || bootSetup.micGranted === 'granted'
                    ? 'bg-[#B7FF35]/15 text-[#B7FF35]'
                    : 'bg-white/10 text-zinc-300'
                }`}
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  Kamera &amp; Mikrofon
                </p>
                <p className="truncate text-xs text-zinc-400">
                  Für Arbeitsblatt-Scanner, Kamera-Import &amp; Spracheingabe
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleRequestMediaPermissions()}
              disabled={requestingKey === 'media'}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                bootSetup.cameraGranted === 'granted'
                  ? 'border border-[#B7FF35]/35 bg-[#B7FF35]/15 text-[#B7FF35]'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {bootSetup.cameraGranted === 'granted'
                ? 'Erlaubt ✓'
                : bootSetup.cameraGranted === 'denied'
                  ? 'Gesperrt (Prüfen)'
                  : 'Erlauben'}
            </button>
          </motion.div>

          {/* 4. System-Mitteilungen */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
              bootSetup.notificationsGranted === 'granted'
                ? 'border-[#B7FF35]/40 bg-[#191D16]'
                : 'border-white/15 bg-white/5'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  bootSetup.notificationsGranted === 'granted'
                    ? 'bg-[#B7FF35]/15 text-[#B7FF35]'
                    : 'bg-white/10 text-zinc-300'
                }`}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  Mitteilungen &amp; Stundenhinweise
                </p>
                <p className="truncate text-xs text-zinc-400">
                  Unterrichts-Timer, Handy-PDF-Sync &amp; Watch-Meldungen
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleRequestNotifications()}
              disabled={requestingKey === 'notifications'}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                bootSetup.notificationsGranted === 'granted'
                  ? 'border border-[#B7FF35]/35 bg-[#B7FF35]/15 text-[#B7FF35]'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {bootSetup.notificationsGranted === 'granted'
                ? 'Erlaubt ✓'
                : bootSetup.notificationsGranted === 'denied'
                  ? 'Im Browser prüfen'
                  : 'Erlauben'}
            </button>
          </motion.div>

          {/* 5. Offline-Tresor & Geräte-Sync */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
              bootSetup.storagePersisted
                ? 'border-[#B7FF35]/40 bg-[#191D16]'
                : 'border-white/15 bg-white/5'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  bootSetup.storagePersisted
                    ? 'bg-[#B7FF35]/15 text-[#B7FF35]'
                    : 'bg-white/10 text-zinc-300'
                }`}
              >
                <HardDrive className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  Offline-Speicher &amp; Gerätefunktionen
                </p>
                <p className="truncate text-xs text-zinc-400">
                  CE-Ordner, Pflegias-Bücher &amp; Bluetooth-Kopplung lokal sichern
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleRequestStorageAndSync()}
              disabled={requestingKey === 'storage'}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                bootSetup.storagePersisted
                  ? 'border border-[#B7FF35]/35 bg-[#B7FF35]/15 text-[#B7FF35]'
                  : 'bg-white text-zinc-950 hover:bg-zinc-200'
              }`}
            >
              {bootSetup.storagePersisted ? (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Gesichert
                </span>
              ) : (
                'Freischalten'
              )}
            </button>
          </motion.div>
        </div>
      </div>

      {/* Bottom Launch Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCompleteAndProceed('tablet')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/15"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#B7FF35]" aria-hidden="true" />
            <span>Direkt zum Tablet-Start</span>
          </button>

          <button
            type="button"
            onClick={() => handleCompleteAndProceed('intro')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B7FF35] px-4 py-2 text-xs font-extrabold text-zinc-950 transition hover:bg-[#c8ff66]"
          >
            <span>Intro &amp; Tablet starten</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* iPad / iOS Add-to-Home-Screen Guide */}
      <AnimatePresence>
        {showIOSStartGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#16181D] p-6 text-zinc-100 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-white">
                  Auf dem iPad / Tablet als Start einfügen
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSStartGuide(false)}
                  aria-label="Schließen"
                  className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-zinc-300">
                <li>1. Tippe im Safari-Browser auf das Teilen-Symbol.</li>
                <li>2. Wähle „Zum Home-Bildschirm“.</li>
                <li>3. Bestätige oben rechts mit „Hinzufügen“ – Skoolz OS startet dann direkt als eigene Tablet-App im Vollbild.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSStartGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#B7FF35] py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-[#c8ff66]"
              >
                Verstanden
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
