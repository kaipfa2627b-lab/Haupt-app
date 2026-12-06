import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, X } from 'lucide-react';
import type { PinCredential } from '../types/os';
import { verifyPinHash } from '../utils/crypto';

interface PinModalProps {
  open: boolean;
  pinCredential: PinCredential | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  open,
  pinCredential,
  onSuccess,
  onCancel,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setError('');

    if (!pinCredential) {
      onSuccess();
      return;
    }

    if (!/^\d{6}$/.test(pin)) {
      setError('Bitte 6-stellige PIN eingeben.');
      return;
    }

    setChecking(true);
    try {
      const valid = await verifyPinHash(pin, pinCredential.saltHex, pinCredential.hashHex);
      if (!valid) {
        setError('PIN falsch. Demo-PIN bei Erststart: 123456.');
        setPin('');
        return;
      }
      setPin('');
      onSuccess();
    } finally {
      setChecking(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="liquid-glass w-full max-w-sm rounded-3xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Schulmodus entsperren
                </h2>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Abbrechen"
                className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">
              Gib deine 6-stellige Eltern-/Admin-PIN ein, um Freizeit-Apps und Mitteilungen freizugeben.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                autoFocus
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-center text-lg font-bold tracking-[0.4em] text-zinc-900 font-mono-tabular focus:border-teal-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />

              {error && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={checking}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  Entsperren
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
