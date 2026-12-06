import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Bell,
  BellOff,
  Camera,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Palette,
  RotateCcw,
  Smartphone,
  Sun,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { BONE31_ICON_IMAGE } from '../data/initialData';
import type { MainTab, WorkspaceSection } from '../types/os';

interface ControlCenterModalProps {
  open: boolean;
  onClose: () => void;
  brightness: number;
  onChangeBrightness: (val: number) => void;
  volume: number;
  onChangeVolume: (val: number) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  schoolModeActive: boolean;
  onToggleSchoolMode: () => void;
  wifiAllowed?: boolean;
  onToggleWifi?: () => void;
  cameraAllowed?: boolean;
  onToggleCamera?: () => void;
  bluetoothAllowed?: boolean;
  onToggleBluetooth?: () => void;
  notificationsAllowed?: boolean;
  onToggleNotifications?: () => void;
  notificationsCount?: number;
  phoneConnected?: boolean;
  watchConnected?: boolean;
  nextLessonSummary?: string;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onNavigate?: (tab: MainTab, section?: WorkspaceSection) => void;
  onRebootBootMode?: () => void;
  onOpenDevicePairing?: () => void;
  onOpenDesigns?: () => void;
}

interface GlassToggleProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

const GlassToggle: React.FC<GlassToggleProps> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-all duration-200 focus:outline-none ${
      checked
        ? 'border-white/25 bg-[var(--sk-accent)] shadow-[0_6px_16px_-4px_var(--sk-accent)]'
        : 'border-zinc-300/80 bg-zinc-200/80 dark:border-white/12 dark:bg-white/[0.08]'
    }`}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

export const ControlCenterModal: React.FC<ControlCenterModalProps> = ({
  open,
  onClose,
  brightness,
  onChangeBrightness,
  volume,
  onChangeVolume,
  darkMode,
  onToggleDarkMode,
  schoolModeActive,
  onToggleSchoolMode,
  wifiAllowed = true,
  onToggleWifi,
  cameraAllowed = true,
  onToggleCamera,
  bluetoothAllowed = true,
  onToggleBluetooth,
  notificationsAllowed = true,
  onToggleNotifications,
  notificationsCount = 0,
  phoneConnected = false,
  watchConnected = false,
  nextLessonSummary = 'Unterrichts-Fokus',
  isFullscreen = false,
  onToggleFullscreen,
  onNavigate,
  onRebootBootMode,
  onOpenDevicePairing,
  onOpenDesigns,
}) => {
  const notificationsMuted = schoolModeActive && !notificationsAllowed;

  const jumpTo = (tab: MainTab, section?: WorkspaceSection) => {
    onClose();
    onNavigate?.(tab, section);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Kontrollzentrum"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            drag="x"
            dragConstraints={{ left: -440, right: 0 }}
            dragElastic={{ left: 0.18, right: 0 }}
            onDragEnd={(_e, info) => {
              if (info.offset.x < -75 || info.velocity.x < -300) {
                onClose();
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass flex h-full w-full max-w-[430px] flex-col overflow-y-auto rounded-r-[32px] p-5 shadow-2xl sm:p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-200/80 pb-3.5 dark:border-white/12">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
                  Kontrollzentrum
                </h2>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Von links nach rechts gewischt · Nach links zum Schließen
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Kontrollzentrum schließen"
                className="smoked-subcard flex h-8 w-8 items-center justify-center rounded-full text-zinc-600 transition hover:brightness-110 dark:text-zinc-300"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* 1. Schulmodus Strip */}
              <div className="smoked-subcard flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Schulmodus</p>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                    {schoolModeActive ? 'Unterrichts-Fokus aktiv' : 'Freier Tablet-Modus'} ·{' '}
                    {nextLessonSummary}
                  </p>
                </div>
                <GlassToggle
                  checked={schoolModeActive}
                  onChange={onToggleSchoolMode}
                  label={schoolModeActive ? 'Schulmodus deaktivieren' : 'Schulmodus aktivieren'}
                />
              </div>

              {/* 2. 4-Tile System Controls (WLAN & KI, Kamera, Handy & Watch, Mitteilungen) */}
              <div className="grid grid-cols-2 gap-3">
                {/* WLAN & KI */}
                <div className="smoked-subcard flex flex-col justify-between rounded-2xl p-3.5">
                  <div className="flex items-start justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-zinc-800 dark:text-zinc-100">
                      <Wifi className="h-4 w-4" aria-hidden="true" />
                    </div>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => jumpTo('workspace', 'learning')}
                        aria-label="KI-Lernstudio öffnen"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-600 hover:text-[var(--sk-accent)] dark:text-zinc-300"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">WLAN &amp; KI</p>
                      <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                        {wifiAllowed ? 'Freigegeben' : 'Pausiert'}
                      </p>
                    </div>
                    {onToggleWifi && (
                      <GlassToggle
                        checked={wifiAllowed}
                        onChange={onToggleWifi}
                        label="WLAN & KI umschalten"
                      />
                    )}
                  </div>
                </div>

                {/* Kamera */}
                <div className="smoked-subcard flex flex-col justify-between rounded-2xl p-3.5">
                  <div className="flex items-start justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-zinc-800 dark:text-zinc-100">
                      <Camera className="h-4 w-4" aria-hidden="true" />
                    </div>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => jumpTo('workspace', 'files')}
                        aria-label="Dateimanager öffnen"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-600 hover:text-[var(--sk-accent)] dark:text-zinc-300"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Kamera</p>
                      <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                        {cameraAllowed ? 'Scan aktiv' : 'Blockiert'}
                      </p>
                    </div>
                    {onToggleCamera && (
                      <GlassToggle
                        checked={cameraAllowed}
                        onChange={onToggleCamera}
                        label="Kamera umschalten"
                      />
                    )}
                  </div>
                </div>

                {/* Handy & Watch */}
                <div className="smoked-subcard flex flex-col justify-between rounded-2xl p-3.5">
                  <div className="flex items-start justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-zinc-800 dark:text-zinc-100">
                      <Smartphone className="h-4 w-4" aria-hidden="true" />
                    </div>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => jumpTo('companion')}
                        aria-label="Handy & Watch Sync öffnen"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-600 hover:text-[var(--sk-accent)] dark:text-zinc-300"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        Handy &amp; Watch
                      </p>
                      <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                        {bluetoothAllowed
                          ? phoneConnected || watchConnected
                            ? 'Synchron'
                            : 'BT bereit'
                          : 'BT aus'}
                      </p>
                    </div>
                    {onToggleBluetooth && (
                      <GlassToggle
                        checked={bluetoothAllowed}
                        onChange={onToggleBluetooth}
                        label="Bluetooth & Geräte umschalten"
                      />
                    )}
                  </div>
                </div>

                {/* Mitteilungen */}
                <div className="smoked-subcard flex flex-col justify-between rounded-2xl p-3.5">
                  <div className="flex items-start justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-zinc-800 dark:text-zinc-100">
                      {notificationsMuted ? (
                        <BellOff className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                      ) : (
                        <Bell className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => jumpTo('permissions')}
                        aria-label="Freigaben öffnen"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-600 hover:text-[var(--sk-accent)] dark:text-zinc-300"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        Mitteilungen
                      </p>
                      <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                        {notificationsMuted ? 'Stumm' : `${notificationsCount} Hinweise`}
                      </p>
                    </div>
                    {onToggleNotifications && (
                      <GlassToggle
                        checked={notificationsAllowed}
                        onChange={onToggleNotifications}
                        label="Mitteilungen umschalten"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Skoolz System-Audio Slider Strip */}
              <div className="smoked-subcard space-y-3 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={BONE31_ICON_IMAGE}
                    alt="Skoolz Audio"
                    className="h-9 w-9 rounded-xl border border-white/15 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Skoolz System-Audio
                    </p>
                    <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                      Vorlesen &amp; Fokus-Signale
                    </p>
                  </div>
                  <span className="text-xs font-bold text-zinc-700 font-mono-tabular dark:text-zinc-200">
                    {volume}%
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Volume2 className="h-4 w-4 shrink-0 text-[var(--sk-accent)]" aria-hidden="true" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={volume}
                    aria-label="Systemlautstärke"
                    onChange={(e) => onChangeVolume(Number(e.target.value))}
                    style={{ accentColor: 'var(--sk-accent)' }}
                    className="h-1.5 w-full cursor-pointer rounded-full bg-zinc-200 dark:bg-white/15"
                  />
                </div>
              </div>

              {/* 4. Bildschirmhelligkeit */}
              <div className="smoked-subcard space-y-2 rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Sun className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                    <span>Bildschirmhelligkeit</span>
                  </span>
                  <span className="font-mono-tabular">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={105}
                  value={brightness}
                  aria-label="Bildschirmhelligkeit"
                  onChange={(e) => onChangeBrightness(Number(e.target.value))}
                  style={{ accentColor: 'var(--sk-accent)' }}
                  className="h-1.5 w-full cursor-pointer rounded-full bg-zinc-200 dark:bg-white/15"
                />
              </div>

              {/* 5. Quick System Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={onToggleDarkMode}
                  className="smoked-subcard flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold text-zinc-900 transition hover:brightness-110 dark:text-zinc-100"
                >
                  {darkMode ? (
                    <>
                      <Sun className="h-4 w-4 text-[var(--sk-accent)]" aria-hidden="true" />
                      <span>Helles Pearl</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4 text-zinc-700" aria-hidden="true" />
                      <span>Smoked Glass</span>
                    </>
                  )}
                </motion.button>

                {onToggleFullscreen && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={onToggleFullscreen}
                    className="smoked-subcard flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-bold text-zinc-900 transition hover:brightness-110 dark:text-zinc-100"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                    )}
                    <span>{isFullscreen ? 'Fenster' : '100% Vollbild'}</span>
                  </motion.button>
                )}

                {onRebootBootMode && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      onClose();
                      onRebootBootMode();
                    }}
                    className="smoked-subcard flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-bold text-zinc-900 transition hover:brightness-110 dark:text-zinc-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                    <span>Bootmodus</span>
                  </motion.button>
                )}

                {onOpenDesigns && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDesigns();
                    }}
                    className="smoked-subcard flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-bold text-zinc-900 transition hover:brightness-110 dark:text-zinc-100"
                  >
                    <Palette className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
                    <span>10 Designs</span>
                  </button>
                )}
              </div>

              {onOpenDevicePairing && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDevicePairing();
                  }}
                  className="smoked-subcard flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold text-[var(--sk-accent)] transition hover:brightness-110"
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  <span>Geräte einzeln koppeln (Handy → Uhr)</span>
                </button>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
