import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  CalendarClock,
  FolderKanban,
  FolderOpen,
  Sparkles,
  X,
} from 'lucide-react';
import type { MainTab, StudyDocument, SubjectFolder, WorkspaceSection } from '../types/os';

interface DirectAccessDrawerProps {
  open: boolean;
  onClose: () => void;
  subjects: SubjectFolder[];
  documents: StudyDocument[];
  filesCount: number;
  onNavigate: (tab: MainTab, section?: WorkspaceSection, subjectId?: string) => void;
}

export const DirectAccessDrawer: React.FC<DirectAccessDrawerProps> = ({
  open,
  onClose,
  subjects,
  documents,
  filesCount,
  onNavigate,
}) => {
  const jump = (tab: MainTab, section?: WorkspaceSection, subjectId?: string) => {
    onClose();
    onNavigate(tab, section, subjectId);
  };

  const quickTools: Array<{
    id: string;
    label: string;
    section: WorkspaceSection;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'da-folders', label: 'CE-Ordner', section: 'folders', icon: FolderOpen },
    { id: 'da-pflegias', label: 'Pflegias', section: 'pflegias', icon: BookOpen },
    { id: 'da-ai', label: 'KI-Studio', section: 'learning', icon: Sparkles },
    { id: 'da-files', label: 'Dateien', section: 'files', icon: FolderKanban },
    { id: 'da-planner', label: 'Planer', section: 'planner', icon: CalendarClock },
    { id: 'da-calc', label: 'Rechner', section: 'calculator', icon: Calculator },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="CE-Schulordner Direktzugriff"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            drag="x"
            dragConstraints={{ left: 0, right: 440 }}
            dragElastic={{ left: 0, right: 0.18 }}
            onDragEnd={(_e, info) => {
              if (info.offset.x > 75 || info.velocity.x > 300) {
                onClose();
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass flex h-full w-full max-w-[430px] flex-col overflow-y-auto rounded-l-[32px] p-5 shadow-2xl sm:p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-200/80 pb-3.5 dark:border-white/12">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
                  CE-Schulordner Direktzugriff
                </h2>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Von rechts nach links gewischt · Nach rechts zum Schließen
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Direktzugriff schließen"
                className="smoked-subcard flex h-8 w-8 items-center justify-center rounded-full text-zinc-600 transition hover:brightness-110 dark:text-zinc-300"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-5">
              {/* Quick Workspace Shortcuts */}
              <div>
                <p className="mb-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Arbeitsbereiche
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {quickTools.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <motion.button
                        key={tool.id}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => jump('workspace', tool.section)}
                        className="smoked-subcard flex flex-col items-center justify-center gap-1.5 rounded-2xl p-3 text-center transition hover:brightness-110"
                      >
                        <Icon className="h-4 w-4 text-[var(--sk-accent)]" aria-hidden="true" />
                        <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                          {tool.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Register Subjects */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Registerfächer ({subjects.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => jump('workspace', 'files')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sk-accent)] hover:underline"
                  >
                    <span>Dateimanager ({filesCount})</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {subjects.map((subj) => {
                    const docCount = documents.filter((d) => d.subjectId === subj.id).length;
                    return (
                      <motion.button
                        key={subj.id}
                        type="button"
                        whileHover={{ x: -3 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => jump('workspace', 'folders', subj.id)}
                        className="smoked-subcard group flex w-full items-center justify-between rounded-2xl p-3.5 text-left transition hover:border-white/25"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="h-9 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: subj.color }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                              {subj.name}
                            </p>
                            <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                              {subj.ceReihe} · {subj.room} · {docCount} Notizen
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-zinc-400 transition group-hover:text-[var(--sk-accent)]"
                          aria-hidden="true"
                        />
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
