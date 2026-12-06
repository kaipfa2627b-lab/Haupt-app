import React from 'react';
import {
  Bell,
  BellOff,
  Bluetooth,
  Camera,
  Columns2,
  FolderOpen,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Unlock,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { MainTab, OsFunctionToggle, WorkspaceSection } from '../types/os';

interface ControlCenterModalProps {
  open: boolean;
  onClose: () => void;
  schoolModeActive: boolean;
  onToggleSchoolMode: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  brightness: number;
  onChangeBrightness: (val: number) => void;
  volume: number;
  onChangeVolume: (val: number) => void;
  splitScreen: boolean;
  onToggleSplitScreen: () => void;
  functions: OsFunctionToggle[];
  onToggleFunction: (id: string) => void;
  isOnline: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onNavigate: (tab: MainTab, section?: WorkspaceSection) => void;
  onPlayIntro: () => void;
  onTriggerLogout: () => void;
}

export const ControlCenterModal: React.FC<ControlCenterModalProps> = ({
  open,
  onClose,
  schoolModeActive,
  onToggleSchoolMode,
  darkMode,
  onToggleDarkMode,
  brightness,
  onChangeBrightness,
  volume,
  onChangeVolume,
  splitScreen,
  onToggleSplitScreen,
  functions,
  onToggleFunction,
  isOnline,
  isFullscreen,
  onToggleFullscreen,
  onNavigate,
  onPlayIntro,
  onTriggerLogout,
}) => {
  if (!open) return null;

  const wifiFn = functions.find((f) => f.id === 'wifi');
  const btFn = functions.find((f) => f.id === 'bluetooth');
  const notifFn = functions.find((f) => f.id === 'notifications');
  const camFn = functions.find((f) => f.id === 'camera');

  const wifiActive = wifiFn ? (!schoolModeActive || wifiFn.allowedInSchoolMode) && isOnline : isOnline;
  const btActive = btFn ? !schoolModeActive || btFn.allowedInSchoolMode : true;
  const notifActive = notifFn ? !schoolModeActive || notifFn.allowedInSchoolMode : false;
  const camActive = camFn ? !schoolModeActive || camFn.allowedInSchoolMode : true;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-slate-950/45 p-4 pt-16 backdrop-blur-xs sm:p-6 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cc-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass w-full max-w-md rounded-3xl p-6">
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-4 dark:border-slate-700/60">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Skoolz Systemsteuerung
            </p>
            <h2 id="cc-title" className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
              Kontrollzentrum
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kontrollzentrum schließen"
            className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Connectivity & Hardware Tiles */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onToggleFunction('wifi')}
            className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
              wifiActive
                ? 'border-[#1565A0]/40 bg-[#1565A0] text-white'
                : 'border-slate-200 bg-white/75 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
            }`}
          >
            {wifiActive ? <Wifi className="h-5 w-5 shrink-0" /> : <WifiOff className="h-5 w-5 shrink-0" />}
            <div className="min-w-0">
              <p className="text-xs font-bold">WLAN</p>
              <p className={`truncate text-[11px] ${wifiActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {!isOnline ? 'Kein Netz' : wifiFn?.allowedInSchoolMode ? 'Verbunden' : 'Im Schulmodus aus'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleFunction('bluetooth')}
            className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
              btActive
                ? 'border-[#1565A0]/40 bg-[#1565A0] text-white'
                : 'border-slate-200 bg-white/75 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
            }`}
          >
            <Bluetooth className="h-5 w-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold">Bluetooth & Watch</p>
              <p className={`truncate text-[11px] ${btActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {btActive ? 'Watch-Sync bereit' : 'Im Schulmodus aus'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleFunction('notifications')}
            className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
              notifActive
                ? 'border-[#1565A0]/40 bg-[#1565A0] text-white'
                : 'border-slate-200 bg-white/75 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
            }`}
          >
            {notifActive ? <Bell className="h-5 w-5 shrink-0" /> : <BellOff className="h-5 w-5 shrink-0" />}
            <div className="min-w-0">
              <p className="text-xs font-bold">Mitteilungen</p>
              <p className={`truncate text-[11px] ${notifActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {notifActive ? 'Aktiviert' : 'Lautlos (Schulmodus)'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleFunction('camera')}
            className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
              camActive
                ? 'border-[#1565A0]/40 bg-[#1565A0] text-white'
                : 'border-slate-200 bg-white/75 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
            }`}
          >
            <Camera className="h-5 w-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold">Scanner / Kamera</p>
              <p className={`truncate text-[11px] ${camActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {camActive ? 'Freigegeben' : 'Gesperrt'}
              </p>
            </div>
          </button>
        </div>

        {/* Sliders: Brightness & Volume */}
        <div className="mt-5 space-y-4 rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-slate-700/70 dark:bg-slate-900/60">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F1E2E] dark:text-slate-100">
              <span className="inline-flex items-center gap-2">
                <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>Display-Helligkeit</span>
              </span>
              <span className="font-mono-tabular">{brightness}%</span>
            </div>
            <input
              type="range"
              min={55}
              max={100}
              value={brightness}
              onChange={(e) => onChangeBrightness(Number(e.target.value))}
              aria-label="Display-Helligkeit anpassen"
              className="mt-2 w-full accent-[#1565A0]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F1E2E] dark:text-slate-100">
              <span className="inline-flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                <span>System- & Sprachlautstärke</span>
              </span>
              <span className="font-mono-tabular">{volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              aria-label="System-Lautstärke anpassen"
              className="mt-2 w-full accent-[#1565A0]"
            />
          </div>
        </div>

        {/* Mode & Window Controls */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/85 px-3 py-2.5 text-xs font-semibold text-[#0F1E2E] transition-colors hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {darkMode ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>Heller Modus</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#1565A0]" aria-hidden="true" />
                <span>Dunkler Modus</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleSplitScreen();
              onNavigate('workspace', 'folders');
              onClose();
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
              splitScreen
                ? 'border-[#1565A0] bg-[#1565A0]/15 text-[#1565A0] dark:text-sky-300'
                : 'border-slate-200 bg-white/85 text-[#0F1E2E] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
          >
            <Columns2 className="h-4 w-4" aria-hidden="true" />
            <span>{splitScreen ? 'Splitscreen aktiv' : 'Splitscreen öffnen'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/85 px-3 py-2.5 text-xs font-semibold text-[#0F1E2E] transition-colors hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                <span>Vollbild beenden</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span>Vollbild</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleSchoolMode();
              onClose();
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition-colors ${
              schoolModeActive
                ? 'bg-[#0F1E2E] hover:bg-slate-800 dark:bg-slate-700'
                : 'bg-[#1565A0] hover:bg-[#115385]'
            }`}
          >
            {schoolModeActive ? (
              <>
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>Schulfrei (PIN)</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Schulbeginn</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Navigation + Intro/Outro */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-4 dark:border-slate-700/60">
          <button
            type="button"
            onClick={() => {
              onNavigate('workspace', 'folders');
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ordner</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPlayIntro();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Intro</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('permissions');
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Freigaben</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onTriggerLogout();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Abmelden (Outro)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
