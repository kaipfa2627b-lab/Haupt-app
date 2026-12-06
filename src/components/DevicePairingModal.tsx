import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bluetooth,
  BluetoothSearching,
  CheckCircle2,
  Download,
  RefreshCw,
  Smartphone,
  Watch,
  X,
} from 'lucide-react';
import type { PairedDeviceInfo } from '../types/os';

interface DevicePairingModalProps {
  open: boolean;
  onClose: () => void;
  bluetoothAllowed: boolean;
  schoolModeActive: boolean;
  phoneDevice: PairedDeviceInfo;
  watchDevice: PairedDeviceInfo;
  onUpdatePhone: (next: PairedDeviceInfo) => void;
  onUpdateWatch: (next: PairedDeviceInfo) => void;
}

type TargetKind = 'phone' | 'watch';

export const DevicePairingModal: React.FC<DevicePairingModalProps> = ({
  open,
  onClose,
  bluetoothAllowed,
  schoolModeActive,
  phoneDevice,
  watchDevice,
  onUpdatePhone,
  onUpdateWatch,
}) => {
  const [busyTarget, setBusyTarget] = useState<TargetKind | null>(null);
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'installing' | 'done'>('idle');
  const [statusLog, setStatusLog] = useState<string>(
    'Verbinde zuerst dein Handy per Bluetooth mit dem Tablet und installiere die Phone-App. Danach direkt die Smartwatch verbinden & Watch-App installieren.'
  );

  const btBlocked = schoolModeActive && !bluetoothAllowed;

  const connectAndInstall = async (target: TargetKind) => {
    if (btBlocked) {
      setStatusLog('Bluetooth ist im Schulmodus gesperrt. Bitte unter Freigaben aktivieren.');
      return;
    }

    const current = target === 'phone' ? phoneDevice : watchDevice;
    setBusyTarget(target);
    setPhase('scanning');
    setStatusLog(
      target === 'phone'
        ? 'Suche Smartphone per Bluetooth in Tablet-Nähe …'
        : 'Suche Smartwatch (Wear OS) per Bluetooth in Tablet-Nähe …'
    );

    let detectedName =
      target === 'phone' ? 'Galaxy S24 · Skoolz Phone' : 'Galaxy Watch6 · Skoolz Wear';

    const navWithBt = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<{ name?: string }>;
      };
    };

    if (navWithBt.bluetooth?.requestDevice) {
      try {
        const picked = await navWithBt.bluetooth.requestDevice({ acceptAllDevices: true });
        if (picked?.name) detectedName = picked.name;
      } catch {
        // Fallback when Web Bluetooth chooser is cancelled or blocked by iFrame policy
        await new Promise((r) => setTimeout(r, 550));
      }
    } else {
      await new Promise((r) => setTimeout(r, 650));
    }

    const timeLabel = new Date().toLocaleTimeString('de-DE', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (!current.appInstalled) {
      setPhase('installing');
      setStatusLog(
        target === 'phone'
          ? `Verbunden mit „${detectedName}“. Übertrage & installiere Telefon-App einmalig vom Tablet …`
          : `Verbunden mit „${detectedName}“. Übertrage & installiere Watch-App einmalig vom Tablet …`
      );
      await new Promise((r) => setTimeout(r, 1100));
    }

    const nextState: PairedDeviceInfo = {
      deviceName: detectedName,
      connected: true,
      appInstalled: true,
      pairedAt: current.pairedAt ?? `${timeLabel} Uhr`,
      lastSynced: `Verbunden & App installiert (${timeLabel} Uhr)`,
    };

    if (target === 'phone') {
      onUpdatePhone(nextState);
    } else {
      onUpdateWatch(nextState);
    }

    setPhase('done');
    setBusyTarget(null);
    setStatusLog(
      !current.appInstalled
        ? target === 'phone'
          ? `Handy verbunden & App installiert! Jetzt kannst du als Nächstes die Uhr verbinden.`
          : `Uhr verbunden & Watch-App installiert! Tablet, Handy und Watch sind einsatzbereit.`
        : `${detectedName} erneut synchronisiert.`
    );
  };

  const resetDevice = (target: TargetKind) => {
    const emptyState: PairedDeviceInfo = {
      deviceName: target === 'phone' ? 'Kein Telefon gekoppelt' : 'Keine Uhr gekoppelt',
      connected: false,
      appInstalled: false,
      pairedAt: null,
      lastSynced: 'Entkoppelt · App nicht installiert',
    };
    if (target === 'phone') {
      onUpdatePhone(emptyState);
    } else {
      onUpdateWatch(emptyState);
    }
    setPhase('idle');
    setStatusLog(
      target === 'phone'
        ? 'Handy entkoppelt. Du kannst es jetzt einzeln neu verbinden und die App installieren.'
        : 'Uhr entkoppelt. Du kannst sie jetzt einzeln neu verbinden und die App installieren.'
    );
  };

  const phoneReady = phoneDevice.connected && Boolean(phoneDevice.appInstalled);
  const watchReady = watchDevice.connected && Boolean(watchDevice.appInstalled);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Geräte einzeln mit Tablet verbinden"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass w-full max-w-2xl space-y-5 rounded-3xl p-6 shadow-2xl"
          >
        <div className="flex items-start justify-between border-b border-zinc-200 pb-4 dark:border-zinc-700">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-400">
              <Bluetooth className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                Geräte einzeln mit Tablet verbinden &amp; App installieren
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                1. Handy koppeln &amp; App übers Tablet installieren → 2. Dasselbe mit der Uhr
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Status Banner */}
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            btBlocked
              ? 'border-red-300 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
              : 'border-teal-700/20 bg-teal-50/70 text-teal-900 dark:border-teal-400/25 dark:bg-teal-950/40 dark:text-teal-200'
          }`}
        >
          {phase === 'scanning' ? (
            <BluetoothSearching className="h-4 w-4 shrink-0 animate-pulse text-teal-700 dark:text-teal-400" />
          ) : phase === 'installing' ? (
            <Download className="h-4 w-4 shrink-0 animate-bounce text-teal-700 dark:text-teal-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
          )}
          <span>{statusLog}</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Schritt 1: Smartphone */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  <Smartphone className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                  <span>Schritt 1 · Smartphone</span>
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    phoneReady
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {phoneReady ? 'Installiert' : 'Ausstehend'}
                </span>
              </div>

              <p className="mt-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                {phoneDevice.deviceName}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                Status:{' '}
                <strong className={phoneReady ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                  {phoneDevice.appInstalled
                    ? 'Skoolz Phone App über Tablet installiert'
                    : 'App wird nach Bluetooth-Kopplung installiert'}
                </strong>
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">{phoneDevice.lastSynced}</p>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={busyTarget !== null || btBlocked}
                onClick={() => void connectAndInstall('phone')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-45"
              >
                {phoneReady ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Handy neu syncen</span>
                  </>
                ) : (
                  <>
                    <Bluetooth className="h-3.5 w-3.5" />
                    <span>Handy verbinden &amp; App installieren</span>
                  </>
                )}
              </button>
              {phoneDevice.appInstalled && (
                <button
                  type="button"
                  onClick={() => resetDevice('phone')}
                  className="w-full rounded-xl border border-zinc-200 py-1.5 text-[11px] font-semibold text-zinc-600 hover:text-red-600 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Handy entkoppeln &amp; Setup testen
                </button>
              )}
            </div>
          </div>

          {/* Schritt 2: Smartwatch */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  <Watch className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                  <span>Schritt 2 · Smartwatch</span>
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    watchReady
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {watchReady ? 'Installiert' : 'Ausstehend'}
                </span>
              </div>

              <p className="mt-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                {watchDevice.deviceName}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                Status:{' '}
                <strong className={watchReady ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                  {watchDevice.appInstalled
                    ? 'Skoolz Wear App über Tablet installiert'
                    : phoneReady
                      ? 'Handy fertig → Jetzt Uhr koppeln & App installieren'
                      : 'Wird bei Bluetooth-Kopplung installiert'}
                </strong>
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">{watchDevice.lastSynced}</p>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={busyTarget !== null || btBlocked}
                onClick={() => void connectAndInstall('watch')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-45"
              >
                {watchReady ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Uhr neu syncen</span>
                  </>
                ) : (
                  <>
                    <Bluetooth className="h-3.5 w-3.5" />
                    <span>Uhr verbinden &amp; App installieren</span>
                  </>
                )}
              </button>
              {watchDevice.appInstalled && (
                <button
                  type="button"
                  onClick={() => resetDevice('watch')}
                  className="w-full rounded-xl border border-zinc-200 py-1.5 text-[11px] font-semibold text-zinc-600 hover:text-red-600 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Uhr entkoppeln &amp; Setup testen
                </button>
              )}
            </div>
          </div>
          </div>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};
