import React from 'react';
import { Bluetooth, Lock, LogOut, Mail, Moon, Plane, Settings, Sun, X, Sparkles } from 'lucide-react';
import type { AuthUser, OsFunction, OsPage } from '../types/os';

interface QuickSettingsPanelProps {
  isOpen: boolean;
  currentUser: AuthUser;
  theme: 'light' | 'dark';
  onThemeChange: (theme: 'light' | 'dark') => void;
  schoolMode: boolean;
  functions: OsFunction[];
  onClose: () => void;
  onToggleSchoolMode: () => void;
  onNavigate: (page: OsPage) => void;
  onOpenBluetoothPairing: () => void;
  onSignOut: () => void;
}

export const QuickSettingsPanel: React.FC<QuickSettingsPanelProps> = ({
  isOpen,
  currentUser,
  theme,
  onThemeChange,
  schoolMode,
  functions,
  onClose,
  onToggleSchoolMode,
  onNavigate,
  onOpenBluetoothPairing,
  onSignOut,
}) => {
  if (!isOpen) return null;

  const isFnActive = (id: string) => {
    const fn = functions.find((f) => f.id === id);
    if (!fn) return true;
    return schoolMode ? fn.enabledInSchoolMode : fn.enabledInNormalMode;
  };

  const wifiOn = isFnActive('fn_wifi');
  const btOn = isFnActive('fn_bluetooth_wear');
  const camOn = isFnActive('fn_camera');

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#0F1E2E]/25 p-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-12 h-fit w-80 rounded-2xl border border-[#E4ECF5] bg-white p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F1E2E]">{currentUser.displayName}</h3>
            <p className="text-xs text-[#64748B]">{currentUser.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F6F9FC] hover:text-[#0F1E2E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl border border-white/30 bg-gradient-to-br from-violet-500/15 via-cyan-400/10 to-fuchsia-500/15 p-3 shadow-inner">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold"><Sparkles className="h-4 w-4 text-violet-500" /> Skoolz Liquid Signature</div>
          <div className="text-[11px] opacity-70">Premium-Oberfläche · organische Glasoptik</div>
        </div>
        <button type="button" onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')} className="mb-4 flex w-full items-center justify-between rounded-xl border border-[#8B7CF6]/25 bg-gradient-to-r from-violet-500/10 to-cyan-400/10 p-3 text-left transition hover:shadow-md">
          <span className="flex items-center gap-2 text-xs font-bold">{theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />} {theme === 'dark' ? 'Dark Mode aktiv' : 'Light Mode aktiv'}</span>
          <span className="text-[11px] font-semibold">Wechseln</span>
        </button>

        {/* School Mode Primary Control */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onToggleSchoolMode();
          }}
          className={`mb-4 flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
            schoolMode
              ? 'border-[#16A34A]/35 bg-[#F0FDF4]'
              : 'border-[#E4ECF5] bg-[#F6F9FC] hover:border-[#1565A0]/40'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                schoolMode ? 'bg-[#16A34A] text-white' : 'bg-[#1565A0] text-white'
              }`}
            >
              <Plane className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0F1E2E]">
                {schoolMode ? 'Schulmodus aktiv' : 'Schulfrei'}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {schoolMode ? 'Beenden (PIN)' : 'Schulbeginn starten'}
              </div>
            </div>
          </div>
          <span
            className={`text-xs font-bold ${schoolMode ? 'text-[#16A34A]' : 'text-[#1565A0]'}`}
          >
            {schoolMode ? 'Ein' : 'Aus'}
          </span>
        </button>

        {/* Quiet System Status Summary (unboxed text, zero pill scatter) */}
        <div className="mb-4 flex items-center justify-between border-y border-[#E4ECF5] py-2.5 text-[11px] text-[#64748B]">
          <span>
            WLAN:{' '}
            <strong className={wifiOn ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
              {wifiOn ? 'Ein' : 'Aus'}
            </strong>
          </span>
          <span>
            Bluetooth:{' '}
            <strong className={btOn ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
              {btOn ? 'Ein' : 'Aus'}
            </strong>
          </span>
          <span>
            Kamera:{' '}
            <strong className={camOn ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
              {camOn ? 'Ein' : 'Aus'}
            </strong>
          </span>
        </div>

        {/* Clean Action List */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('Freigaben');
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#0F1E2E] transition hover:bg-[#F6F9FC]"
          >
            <Lock className="h-4 w-4 text-[#1565A0]" />
            <span>App- &amp; Funktionsfreigaben</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBluetoothPairing();
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#0F1E2E] transition hover:bg-[#F6F9FC]"
          >
            <Bluetooth className="h-4 w-4 text-[#1565A0]" />
            <span>Bluetooth-Kopplung (Uhr &amp; Telefon)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('Workspace');
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#0F1E2E] transition hover:bg-[#F6F9FC]"
          >
            <Mail className="h-4 w-4 text-[#1565A0]" />
            <span>Gmail &amp; Google Drive</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('System');
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#0F1E2E] transition hover:bg-[#F6F9FC]"
          >
            <Settings className="h-4 w-4 text-[#1565A0]" />
            <span>Systemeinstellungen &amp; ZIP</span>
          </button>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E4ECF5] py-2 text-xs font-semibold text-[#DC2626] transition hover:bg-[#FEE2E2]/60"
            >
              <LogOut className="h-3.5 w-3.5" />
              Abmelden / Space wechseln
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
