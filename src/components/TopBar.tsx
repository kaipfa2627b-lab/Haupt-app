import React from 'react';
import { motion } from 'motion/react';
import {
  BookOpenCheck,
  Home,
  Lock,
  LogOut,
  Mail,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Smartphone,
  Unlock,
  Watch,
} from 'lucide-react';
import { BONE31_ICON_IMAGE } from '../data/initialData';
import type { MainTab } from '../types/os';

interface TopBarProps {
  activeTab: MainTab;
  companionFocus?: 'phone' | 'watch';
  phoneConnected?: boolean;
  watchConnected?: boolean;
  gmailConnected?: boolean;
  gmailEmail?: string | null;
  gmailUnreadCount?: number;
  onSelectTab: (tab: MainTab) => void;
  onSelectCompanion?: (target: 'phone' | 'watch') => void;
  onOpenGmail?: () => void;
  schoolModeActive: boolean;
  onToggleSchoolMode: () => void;
  onOpenControlCenter: () => void;
  onOpenTutorial?: () => void;
  onLogout: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  companionFocus = 'phone',
  phoneConnected = false,
  watchConnected = false,
  gmailConnected = false,
  gmailEmail = null,
  gmailUnreadCount = 0,
  onSelectTab,
  onSelectCompanion,
  onOpenGmail,
  schoolModeActive,
  onToggleSchoolMode,
  onOpenControlCenter,
  onLogout,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const isCompanionPhone = activeTab === 'companion' && companionFocus === 'phone';
  const isCompanionWatch = activeTab === 'companion' && companionFocus === 'watch';

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/75 backdrop-blur-2xl dark:border-white/12 dark:bg-[#141518]/55">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelectTab('launcher')}
          className="flex shrink-0 items-center gap-2.5 text-left"
        >
          <img
            src={BONE31_ICON_IMAGE}
            alt="Skoolz OS"
            className="h-8 w-8 rounded-lg border border-zinc-200 object-cover shadow-xs dark:border-white/15"
          />
          <span className="whitespace-nowrap text-sm font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
            Skoolz <span className="text-[var(--sk-accent)]">OS</span>
          </span>
        </motion.button>

        {/* Zone 2: Clean Single-Line Navigation (Start, Lernworkspace, Handy, Uhr, Gmail) */}
        <nav aria-label="Hauptnavigation" className="flex items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => onSelectTab('launcher')}
            className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'launcher'
                ? 'text-[var(--sk-accent)]'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            {activeTab === 'launcher' && (
              <motion.span
                layoutId="topbar-tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[var(--sk-accent)]/14"
              />
            )}
            <Home className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
            <span className="relative z-10">Start</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('workspace')}
            className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'workspace'
                ? 'text-[var(--sk-accent)]'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            {activeTab === 'workspace' && (
              <motion.span
                layoutId="topbar-tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[var(--sk-accent)]/14"
              />
            )}
            <BookOpenCheck className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
            <span className="relative z-10">Lernworkspace</span>
          </button>

          {/* Punkt 1: Handy */}
          <button
            type="button"
            onClick={() => (onSelectCompanion ? onSelectCompanion('phone') : onSelectTab('companion'))}
            title="Handy-Begleiter öffnen"
            className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isCompanionPhone
                ? 'text-[var(--sk-accent)]'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            {isCompanionPhone && (
              <motion.span
                layoutId="topbar-tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[var(--sk-accent)]/14"
              />
            )}
            <span
              className={`relative z-10 h-2 w-2 rounded-full ${
                phoneConnected ? 'bg-[var(--sk-accent)]' : 'bg-zinc-400 dark:bg-zinc-500'
              }`}
              aria-hidden="true"
            />
            <Smartphone className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
            <span className="relative z-10">Handy</span>
          </button>

          {/* Punkt 2: Uhr */}
          <button
            type="button"
            onClick={() => (onSelectCompanion ? onSelectCompanion('watch') : onSelectTab('companion'))}
            title="Smartwatch-Begleiter öffnen"
            className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isCompanionWatch
                ? 'text-[var(--sk-accent)]'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            {isCompanionWatch && (
              <motion.span
                layoutId="topbar-tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[var(--sk-accent)]/14"
              />
            )}
            <span
              className={`relative z-10 h-2 w-2 rounded-full ${
                watchConnected ? 'bg-[var(--sk-accent)]' : 'bg-zinc-400 dark:bg-zinc-500'
              }`}
              aria-hidden="true"
            />
            <Watch className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
            <span className="relative z-10">Uhr</span>
          </button>

          {/* Gmail direkt neben Uhr */}
          {onOpenGmail && (
            <button
              type="button"
              onClick={onOpenGmail}
              title={gmailConnected && gmailEmail ? `Gmail: ${gmailEmail}` : 'Mit Gmail anmelden'}
              className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                gmailConnected
                  ? 'text-[var(--sk-accent)] hover:bg-[var(--sk-accent)]/10'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              <Mail className="h-3.5 w-3.5 text-[var(--sk-accent)]" aria-hidden="true" />
              <span className="max-w-[140px] truncate">
                {gmailConnected && gmailEmail ? gmailEmail : 'Gmail'}
              </span>
              {gmailConnected && gmailUnreadCount > 0 && (
                <span className="rounded-full bg-[var(--sk-accent)] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white font-mono-tabular">
                  {gmailUnreadCount}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Clean Quick Controls + Single Primary CTA */}
        <div className="flex shrink-0 items-center gap-2">
          {onToggleFullscreen && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Vollbild beenden' : '100% Tablet-Vollbild'}
              aria-label={isFullscreen ? 'Vollbild beenden' : '100% Tablet-Vollbild'}
              className={`hidden h-8 w-8 items-center justify-center rounded-lg border transition-colors sm:inline-flex ${
                isFullscreen
                  ? 'border-[var(--sk-accent)] bg-[var(--sk-accent)]/15 text-[var(--sk-accent)]'
                  : 'border-zinc-200 bg-white/90 text-zinc-700 hover:bg-zinc-50 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/[0.12]'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={onOpenControlCenter}
            title="Kontrollzentrum"
            aria-label="Kontrollzentrum öffnen"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white/90 text-zinc-700 hover:bg-zinc-50 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/[0.12]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onToggleSchoolMode}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--sk-accent)] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--sk-accent-hover)]"
          >
            {schoolModeActive ? (
              <>
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Schulfrei</span>
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Schulbeginn</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={onLogout}
            title="Abmelden / Outro"
            aria-label="Abmelden"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white/90 text-zinc-700 hover:bg-zinc-50 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/[0.12]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.button>
        </div>
      </div>
    </header>
  );
};
