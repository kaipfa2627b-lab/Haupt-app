import React from 'react';
import { Lock, LogOut, SlidersHorizontal, Unlock } from 'lucide-react';
import type { MainTab } from '../types/os';

interface TopBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  schoolModeActive: boolean;
  onToggleSchoolMode: () => void;
  onOpenControlCenter: () => void;
  onTriggerLogout: () => void;
  userName?: string;
  tutorialLocked?: boolean;
}

const NAV_ITEMS: Array<{ id: MainTab; label: string }> = [
  { id: 'launcher', label: 'Launcher' },
  { id: 'workspace', label: 'Lernworkspace' },
  { id: 'permissions', label: 'Freigaben' },
  { id: 'watch', label: 'Watch-Sync' },
  { id: 'tutorial', label: 'Tutorial' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  schoolModeActive,
  onToggleSchoolMode,
  onOpenControlCenter,
  onTriggerLogout,
  userName,
  tutorialLocked = false,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/75 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/75">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
        <button
          type="button"
          disabled={tutorialLocked}
          onClick={() => onSelectTab('launcher')}
          className="text-left text-lg font-bold tracking-tight text-[#0F1E2E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565A0] disabled:cursor-default dark:text-slate-100"
        >
          Skoolz OS
          {userName ? (
            <span className="ml-2 hidden text-xs font-medium text-slate-500 sm:inline dark:text-slate-400">
              · {userName}
            </span>
          ) : null}
        </button>

        <nav
          aria-label="Hauptnavigation"
          className="flex items-center gap-4 overflow-x-auto sm:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const isDisabled = tutorialLocked && item.id !== 'tutorial';
            return (
              <button
                key={item.id}
                type="button"
                disabled={isDisabled}
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565A0] ${
                  isActive
                    ? 'font-semibold text-[#1565A0] dark:text-sky-400'
                    : isDisabled
                      ? 'cursor-not-allowed text-slate-300 dark:text-slate-600'
                      : 'text-slate-600 hover:text-[#0F1E2E] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-3 h-0.5 bg-[#1565A0] sm:-bottom-3.5 dark:bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={tutorialLocked}
            onClick={onOpenControlCenter}
            aria-label="Kontrollzentrum öffnen"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs font-semibold text-[#0F1E2E] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
            <span className="hidden md:inline">Kontrollzentrum</span>
          </button>

          {!tutorialLocked && (
            <button
              type="button"
              onClick={onTriggerLogout}
              aria-label="Abmelden und Outro starten"
              title="Sitzung beenden (Outro & Anmeldung)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-white whitespace-nowrap dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
              <span className="hidden lg:inline">Abmelden</span>
            </button>
          )}

          <button
            type="button"
            disabled={tutorialLocked}
            onClick={onToggleSchoolMode}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565A0] disabled:cursor-not-allowed disabled:opacity-45 ${
              schoolModeActive
                ? 'bg-[#0F1E2E] text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600'
                : 'bg-[#1565A0] text-white hover:bg-[#115385]'
            }`}
          >
            {schoolModeActive ? (
              <>
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>Schulfrei</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Schulbeginn</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
