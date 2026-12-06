import React, { useState } from 'react';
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
import type { DeviceEcosystemState } from '../types/os';

interface DevicePairingModalProps {
  isOpen: boolean;
  bluetoothEnabled: boolean;
  devices: DeviceEcosystemState;
  onUpdateDevices: (next: DeviceEcosystemState) => void;
  onOpenWatch: () => void;
  onOpenPhone: () => void;
  onClose: () => void;
}

type TargetKind = 'watch' | 'phone';

export const DevicePairingModal: React.FC<DevicePairingModalProps> = ({
  isOpen,
  bluetoothEnabled,
  devices,
  onUpdateDevices,
  onOpenWatch,
  onOpenPhone,
  onClose,
}) => {
  const [busyTarget, setBusyTarget] = useState<TargetKind | null>(null);
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'installing' | 'done'>('idle');
  const [logMessage, setLogMessage] = useState('');

  if (!isOpen) return null;

  const pairAndInstallOnce = async (target: TargetKind) => {
    if (!bluetoothEnabled) {
      setLogMessage('Bluetooth ist im Schulmodus gesperrt. Bitte unter Freigaben aktivieren.');
      return;
    }

    const current = devices[target];
    setBusyTarget(target);
    setPhase('scanning');
    setLogMessage(
      target === 'watch'
        ? 'Suche Wear OS Uhr per Bluetooth …'
        : 'Suche Smartphone per Bluetooth …'
    );

    let detectedName =
      target === 'watch' ? 'Galaxy Watch6 (Wear OS)' : 'SchulOrdnerAI Phone (Android)';
    let viaWebBt = false;

    // Optional real Web Bluetooth check if browser supports it
    const navWithBt = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<{ name?: string }>;
      };
    };

    if (navWithBt.bluetooth?.requestDevice) {
      try {
        const picked = await navWithBt.bluetooth.requestDevice({ acceptAllDevices: true });
        if (picked?.name) {
          detectedName = picked.name;
          viaWebBt = true;
        }
      } catch {
        // User canceled native picker or environment blocks dialog -> continue with companion link
      }
    } else {
      await new Promise((r) => setTimeout(r, 700));
    }

    const nowTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    if (!current.installedOnce) {
      setPhase('installing');
      setLogMessage(
        target === 'watch'
          ? `Verbunden mit ${detectedName}. Installiere Wear-OS-App einmalig automatisch …`
          : `Verbunden mit ${detectedName}. Installiere Telefon-App einmalig automatisch …`
      );
      await new Promise((r) => setTimeout(r, 1200));
    }

    const updated: DeviceEcosystemState = {
      ...devices,
      [target]: {
        connected: true,
        installedOnce: true,
        deviceName: detectedName,
        pairedAt: current.pairedAt ?? `${nowTime} Uhr`,
        lastSyncAt: `${nowTime} Uhr`,
        viaWebBluetooth: viaWebBt || current.viaWebBluetooth,
      },
    };

    onUpdateDevices(updated);
    setPhase('done');
    setBusyTarget(null);
    setLogMessage(
      !current.installedOnce
        ? `${detectedName} gekoppelt — Begleit-App einmalig installiert.`
        : `${detectedName} verbunden — Daten synchronisiert.`
    );
  };

  const resetOneTimeInstall = (target: TargetKind) => {
    onUpdateDevices({
      ...devices,
      [target]: {
        connected: false,
        installedOnce: false,
        deviceName: target === 'watch' ? 'Keine Uhr gekoppelt' : 'Kein Telefon gekoppelt',
        pairedAt: null,
        lastSyncAt: null,
        viaWebBluetooth: false,
      },
    });
    setPhase('idle');
    setLogMessage(
      target === 'watch'
        ? 'Uhr entkoppelt. Bei nächster Bluetooth-Verbindung wird die App wieder 1x installiert.'
        : 'Telefon entkoppelt. Bei nächster Bluetooth-Verbindung wird die App wieder 1x installiert.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F1E2E]/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[#E4ECF5] bg-white p-6 shadow-[0_24px_60px_rgba(15,30,46,0.18)]"
      >
        <div className="mb-5 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF5FC] text-[#1565A0]">
              <Bluetooth className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F1E2E]">
                Bluetooth-Kopplung &amp; Geräte
              </h2>
              <p className="text-xs text-[#64748B]">
                Installiert die Begleit-App beim ersten Verbinden einmalig auf Uhr und Telefon.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F6F9FC] hover:text-[#0F1E2E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!bluetoothEnabled && (
          <div className="mb-4 rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#991B1B]">
            Bluetooth-Sync ist aktuell im Schulmodus gesperrt. Bitte unter Freigaben aktivieren.
          </div>
        )}

        {logMessage && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#1565A0]/25 bg-[#EDF5FC] px-4 py-3 text-xs font-medium text-[#0F1E2E]">
            {phase === 'scanning' && (
              <BluetoothSearching className="h-4 w-4 shrink-0 animate-pulse text-[#1565A0]" />
            )}
            {phase === 'installing' && (
              <Download className="h-4 w-4 shrink-0 animate-bounce text-[#1565A0]" />
            )}
            {phase === 'done' && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
            )}
            <span>{logMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Wear OS Watch Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E4ECF5] bg-[#F8FAFC] p-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Watch className="h-4 w-4 text-[#1565A0]" />
                  <span className="text-sm font-bold text-[#0F1E2E]">Wear OS Uhr</span>
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    devices.watch.connected ? 'text-[#16A34A]' : 'text-[#64748B]'
                  }`}
                >
                  {devices.watch.connected ? 'Verbunden' : 'Getrennt'}
                </span>
              </div>

              <div className="text-xs font-semibold text-[#0F1E2E]">
                {devices.watch.deviceName}
              </div>
              <div className="mt-1 text-[11px] text-[#64748B]">
                App:{' '}
                <strong
                  className={devices.watch.installedOnce ? 'text-[#16A34A]' : 'text-[#1565A0]'}
                >
                  {devices.watch.installedOnce
                    ? 'Einmalig installiert'
                    : 'Wird bei Kopplung installiert'}
                </strong>
              </div>
              {devices.watch.lastSyncAt && (
                <div className="mt-0.5 text-[10px] text-[#64748B]">
                  Letzter Sync: {devices.watch.lastSyncAt}
                </div>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={busyTarget !== null || !bluetoothEnabled}
                onClick={() => void pairAndInstallOnce('watch')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1565A0] py-2 text-xs font-bold text-white transition hover:bg-[#105082] disabled:opacity-45"
              >
                {devices.watch.connected ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Neu synchronisieren
                  </>
                ) : (
                  <>
                    <Bluetooth className="h-3.5 w-3.5" />
                    Per Bluetooth verbinden
                  </>
                )}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWatch();
                  }}
                  className="flex-1 rounded-xl border border-[#E4ECF5] bg-white py-1.5 text-[11px] font-semibold text-[#0F1E2E] hover:border-[#1565A0]/45"
                >
                  Uhr öffnen
                </button>
                {devices.watch.installedOnce && (
                  <button
                    type="button"
                    onClick={() => resetOneTimeInstall('watch')}
                    className="rounded-xl border border-[#E4ECF5] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#DC2626] hover:bg-[#FEE2E2]/50"
                  >
                    Entkoppeln
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Phone Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E4ECF5] bg-[#F8FAFC] p-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-[#1565A0]" />
                  <span className="text-sm font-bold text-[#0F1E2E]">Telefon-App</span>
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    devices.phone.connected ? 'text-[#16A34A]' : 'text-[#64748B]'
                  }`}
                >
                  {devices.phone.connected ? 'Verbunden' : 'Getrennt'}
                </span>
              </div>

              <div className="text-xs font-semibold text-[#0F1E2E]">
                {devices.phone.deviceName}
              </div>
              <div className="mt-1 text-[11px] text-[#64748B]">
                App:{' '}
                <strong
                  className={devices.phone.installedOnce ? 'text-[#16A34A]' : 'text-[#1565A0]'}
                >
                  {devices.phone.installedOnce
                    ? 'Einmalig installiert'
                    : 'Wird bei Kopplung installiert'}
                </strong>
              </div>
              {devices.phone.lastSyncAt && (
                <div className="mt-0.5 text-[10px] text-[#64748B]">
                  Letzter Sync: {devices.phone.lastSyncAt}
                </div>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={busyTarget !== null || !bluetoothEnabled}
                onClick={() => void pairAndInstallOnce('phone')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1565A0] py-2 text-xs font-bold text-white transition hover:bg-[#105082] disabled:opacity-45"
              >
                {devices.phone.connected ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Neu synchronisieren
                  </>
                ) : (
                  <>
                    <Bluetooth className="h-3.5 w-3.5" />
                    Per Bluetooth verbinden
                  </>
                )}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPhone();
                  }}
                  className="flex-1 rounded-xl border border-[#E4ECF5] bg-white py-1.5 text-[11px] font-semibold text-[#0F1E2E] hover:border-[#1565A0]/45"
                >
                  Telefon öffnen
                </button>
                {devices.phone.installedOnce && (
                  <button
                    type="button"
                    onClick={() => resetOneTimeInstall('phone')}
                    className="rounded-xl border border-[#E4ECF5] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#DC2626] hover:bg-[#FEE2E2]/50"
                  >
                    Entkoppeln
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
