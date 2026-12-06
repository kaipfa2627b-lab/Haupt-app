import React, { useCallback, useEffect, useState } from 'react';
import { Delete, ShieldCheck, X } from 'lucide-react';

export type PinModalMode = 'setup' | 'verify' | 'change';

interface PinModalProps {
  open: boolean;
  mode: PinModalMode;
  title: string;
  subtitle: string;
  onClose: () => void;
  onConfirmPin: (pin: string, newPin?: string) => Promise<string | null>;
}

export const PinModal: React.FC<PinModalProps> = ({
  open,
  mode,
  title,
  subtitle,
  onClose,
  onConfirmPin,
}) => {
  const [step, setStep] = useState<'primary' | 'confirmNew'>('primary');
  const [pin, setPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCompletePrimary = useCallback(
    async (completedPin: string) => {
      if (mode === 'setup' || mode === 'change') {
        if (mode === 'change') {
          setSubmitting(true);
          try {
            const verifyErr = await onConfirmPin(completedPin);
            if (verifyErr) {
              setError(verifyErr);
              setPin('');
              return;
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : 'PIN-Prüfung fehlgeschlagen.');
            setPin('');
            return;
          } finally {
            setSubmitting(false);
          }
        }
        setStep('confirmNew');
        setNewPin('');
        return;
      }

      setSubmitting(true);
      try {
        const err = await onConfirmPin(completedPin);
        if (err) {
          setError(err);
          setPin('');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'PIN-Prüfung fehlgeschlagen.');
        setPin('');
      } finally {
        setSubmitting(false);
      }
    },
    [mode, onConfirmPin]
  );

  const handleCompleteConfirm = useCallback(
    async (confirmed: string) => {
      if (mode === 'setup' && confirmed !== pin) {
        setError('Die beiden PIN-Eingaben stimmen nicht überein.');
        setNewPin('');
        return;
      }
      setSubmitting(true);
      try {
        const err = await onConfirmPin(pin, confirmed);
        if (err) {
          setError(err);
          setNewPin('');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'PIN konnte nicht gespeichert werden.');
        setNewPin('');
      } finally {
        setSubmitting(false);
      }
    },
    [mode, onConfirmPin, pin]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (submitting) return;
      setError(null);
      if (step === 'primary') {
        if (pin.length < 6) {
          const next = pin + digit;
          setPin(next);
          if (next.length === 6) {
            void handleCompletePrimary(next);
          }
        }
      } else {
        if (newPin.length < 6) {
          const next = newPin + digit;
          setNewPin(next);
          if (next.length === 6) {
            void handleCompleteConfirm(next);
          }
        }
      }
    },
    [handleCompleteConfirm, handleCompletePrimary, newPin, pin, step, submitting]
  );

  const handleBackspace = useCallback(() => {
    if (submitting) return;
    setError(null);
    if (step === 'primary') {
      setPin((prev) => prev.slice(0, -1));
    } else {
      setNewPin((prev) => prev.slice(0, -1));
    }
  }, [step, submitting]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (/^\d$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, handleDigit, handleBackspace]);

  if (!open) return null;

  const currentValue = step === 'primary' ? pin : newPin;

  const stepPrompt =
    mode === 'verify'
      ? '6-stelligen Administrator-PIN eingeben'
      : mode === 'setup'
        ? step === 'primary'
          ? 'Neuen 6-stelligen Administrator-PIN festlegen'
          : 'Neuen PIN zur Bestätigung wiederholen'
        : step === 'primary'
          ? 'Aktuellen 6-stelligen PIN eingeben'
          : 'Neuen 6-stelligen PIN eingeben';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1565A0]/10 text-[#1565A0] dark:bg-sky-500/15 dark:text-sky-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="pin-modal-title" className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
                {title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                PBKDF2-SHA256 · 120.000 Iterationen
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="PIN-Dialog schließen"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{subtitle}</p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-[#F6F9FC] p-4 dark:border-slate-700 dark:bg-slate-800/70">
          <p className="text-center text-xs font-medium text-slate-600 dark:text-slate-300">{stepPrompt}</p>
          <div className="mt-3 flex justify-center gap-2.5" aria-live="polite">
            {Array.from({ length: 6 }).map((_, idx) => {
              const filled = idx < currentValue.length;
              return (
                <div
                  key={idx}
                  className={`flex h-11 w-10 items-center justify-center rounded-lg border text-base font-semibold font-mono-tabular transition-colors ${
                    filled
                      ? 'border-[#1565A0] bg-white text-[#1565A0] dark:border-sky-400 dark:bg-slate-900 dark:text-sky-300'
                      : 'border-slate-200 bg-white/70 text-slate-300 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-600'
                  }`}
                >
                  {filled ? '•' : '–'}
                </div>
              );
            })}
          </div>
          {error && (
            <p className="mt-3 text-center text-xs font-medium text-red-700 dark:text-red-400" role="alert">
              {error}
            </p>
          )}
          {mode === 'setup' && step === 'primary' && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <span>Schnellstart-Vorschlag: 258042</span>
              <button
                type="button"
                onClick={() => {
                  setPin('258042');
                  setStep('confirmNew');
                  setNewPin('');
                  setError(null);
                }}
                className="font-semibold text-[#1565A0] hover:underline whitespace-nowrap shrink-0 dark:text-sky-400"
              >
                Vorschlag übernehmen
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={submitting}
              onClick={() => handleDigit(digit)}
              className="h-12 rounded-xl border border-slate-200 bg-white text-base font-semibold text-[#0F1E2E] font-mono-tabular transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-12 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Abbrechen
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDigit('0')}
            className="h-12 rounded-xl border border-slate-200 bg-white text-base font-semibold text-[#0F1E2E] font-mono-tabular transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            0
          </button>
          <button
            type="button"
            disabled={submitting || currentValue.length === 0}
            onClick={handleBackspace}
            aria-label="Letzte Ziffer löschen"
            className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Delete className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
