import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookMarked,
  BookOpenCheck,
  FolderKanban,
  Home,
  Maximize2,
  Minimize2,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { MainTab, WorkspaceSection } from '../types/os';

interface TabletDockProps {
  activeTab: MainTab;
  workspaceSection: WorkspaceSection;
  isFullscreen: boolean;
  onNavigate: (tab: MainTab, section?: WorkspaceSection) => void;
  onOpenControlCenter: () => void;
  onOpenTutorial?: () => void;
  onToggleFullscreen: () => void;
}

interface DockItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onClick: () => void;
}

const AUTO_HIDE_MS = 10_000;

export const TabletDock: React.FC<TabletDockProps> = ({
  activeTab,
  workspaceSection,
  isFullscreen,
  onNavigate,
  onOpenControlCenter,
  onToggleFullscreen,
}) => {
  const [visible, setVisible] = useState(true);
  const hideTimerRef = useRef<number | null>(null);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
    }, AUTO_HIDE_MS);
  }, []);

  useEffect(() => {
    scheduleHide();
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [scheduleHide]);

  const handleRevealByDoubleClick = () => {
    setVisible(true);
    scheduleHide();
  };

  const items: DockItem[] = [
    {
      id: 'dock-home',
      label: 'Start',
      icon: Home,
      active: activeTab === 'launcher',
      onClick: () => onNavigate('launcher'),
    },
    {
      id: 'dock-binder',
      label: 'CE-Ordner',
      icon: BookOpenCheck,
      active: activeTab === 'workspace' && workspaceSection === 'folders',
      onClick: () => onNavigate('workspace', 'folders'),
    },
    {
      id: 'dock-pflegias',
      label: 'Pflegias',
      icon: BookMarked,
      active: activeTab === 'workspace' && workspaceSection === 'pflegias',
      onClick: () => onNavigate('workspace', 'pflegias'),
    },
    {
      id: 'dock-ai',
      label: 'KI & Tools',
      icon: Sparkles,
      active: activeTab === 'workspace' && workspaceSection === 'learning',
      onClick: () => onNavigate('workspace', 'learning'),
    },
    {
      id: 'dock-files',
      label: 'Dateien',
      icon: FolderKanban,
      active: activeTab === 'workspace' && workspaceSection === 'files',
      onClick: () => onNavigate('workspace', 'files'),
    },
    {
      id: 'dock-companion',
      label: 'Geräte',
      icon: Smartphone,
      active: activeTab === 'companion',
      onClick: () => onNavigate('companion'),
    },
    {
      id: 'dock-designs',
      label: 'Designs',
      icon: Palette,
      active: activeTab === 'designs',
      onClick: () => onNavigate('designs'),
    },
    {
      id: 'dock-permissions',
      label: 'Freigaben',
      icon: ShieldCheck,
      active: activeTab === 'permissions',
      onClick: () => onNavigate('permissions'),
    },
    {
      id: 'dock-control',
      label: 'Regler',
      icon: SlidersHorizontal,
      active: false,
      onClick: onOpenControlCenter,
    },
    {
      id: 'dock-fullscreen',
      label: isFullscreen ? 'Fenster' : '100% Voll',
      icon: isFullscreen ? Minimize2 : Maximize2,
      active: isFullscreen,
      onClick: onToggleFullscreen,
    },
  ];

  return (
    <AnimatePresence mode="wait">
      {visible ? (
        <div
          key="dock-visible"
          className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3"
        >
          <motion.nav
            aria-label="Tablet OS Dock"
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 56, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onMouseEnter={scheduleHide}
            onMouseMove={scheduleHide}
            onPointerDown={scheduleHide}
            onFocusCapture={scheduleHide}
            className="liquid-dock pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl px-2.5 py-2"
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    scheduleHide();
                    item.onClick();
                  }}
                  whileHover={{ y: -4, scale: 1.08 }}
                  whileTap={{ scale: 0.93 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                  title={item.label}
                  className={`relative flex shrink-0 flex-col items-center justify-center rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition-colors ${
                    item.active
                      ? 'bg-[var(--sk-accent)] text-white shadow-sm'
                      : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/12'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="mt-0.5 hidden whitespace-nowrap sm:inline">{item.label}</span>
                  {item.active && (
                    <motion.span
                      layoutId="tablet-dock-active-dot"
                      className="mt-0.5 h-1 w-3 rounded-full bg-white/90 sm:hidden"
                    />
                  )}
                </motion.button>
              );
            })}
          </motion.nav>
        </div>
      ) : (
        <motion.div
          key="dock-hidden-zone"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onDoubleClick={handleRevealByDoubleClick}
          title="Doppelklick in diesen Bereich, um die Taskleiste einzublenden"
          aria-label="Taskleiste per Doppelklick einblenden"
          className="fixed inset-x-0 bottom-0 z-30 flex h-12 cursor-pointer items-end justify-center pb-2.5 select-none"
        >
          <span className="h-1.5 w-20 rounded-full border border-white/15 bg-zinc-500/35 backdrop-blur-md transition-all hover:w-28 hover:bg-[var(--sk-accent)]/70 dark:bg-white/25" />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
