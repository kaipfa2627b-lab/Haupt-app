import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, X } from 'lucide-react';
import { INTRO_SOURCES } from '../data/initialData';

interface IntroSourcesModalProps {
  open: boolean;
  onClose: () => void;
}

export const IntroSourcesModal: React.FC<IntroSourcesModalProps> = ({ open, onClose }) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="intro-sources-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#141518] p-6 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#B7FF35]">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="intro-sources-title" className="text-base font-extrabold text-white">
                    Quellen &amp; Verweise · Skoolz OS
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Curriculare Einheiten (CE 01–CE 11), medizinische Leitlinien &amp; genutzte Medien
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Quellen schließen"
                className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
              {INTRO_SOURCES.map((item) => (
                <div
                  key={item.category}
                  className="rounded-xl border border-white/10 bg-[#1E2025] p-3.5"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#B7FF35]">
                    {item.category}
                  </p>
                  <p className="mt-1 text-sm font-bold text-white">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">{item.detail}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              <span className="text-xs text-zinc-400">Intro pausiert während der Ansicht</span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#B7FF35] px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-[#c8ff66]"
              >
                Intro fortsetzen
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
