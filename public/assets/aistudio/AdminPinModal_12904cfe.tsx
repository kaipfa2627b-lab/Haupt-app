import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { createAdminPinSalt, hashAdminPin } from '../utils/crypto';

interface AdminPinModalProps {
  isOpen: boolean;
  isPinSetup: boolean;
  pinSalt: string;
  pinHash: string;
  onPinCreated: (salt: string, hash: string) => void;
  onSuccess: () => void;
  onClose: () => void;
}

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  isOpen,
  isPinSetup,
  pinSalt,
  pinHash,
  onPinCreated,
  onSuccess,
  onClose,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.length !== 6) {
      setError('Bitte genau 6 Ziffern eingeben.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (isPinSetup) {
        const salt = createAdminPinSalt();
        const hash = await hashAdminPin(pinInput, salt);
        onPinCreated(salt, hash);
        setPinInput('');
        onSuccess();
      } else {
        const computed = await hashAdminPin(pinInput, pinSalt);
        if (computed === pinHash) {
          setPinInput('');
          onSuccess();
        } else {
          setPinInput('');
          setError('PIN ist falsch. Bitte erneut versuchen.');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F1E2E]/45 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-[#E4ECF5] bg-white p-6 shadow-[0_24px_60px_rgba(15,30,46,0.18)]"
      >
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF5FC] text-[#1565A0]">
              {isPinSetup ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F1E2E]">
                {isPinSetup ? 'Administrator-PIN festlegen' : 'Administrator-PIN eingeben'}
              </h2>
              <p className="text-xs text-[#64748B]">6-stelliger Schutzcode</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F6F9FC] hover:text-[#0F1E2E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-[#64748B]">
          {isPinSetup
            ? 'Lege eine 6-stellige PIN fest. Nur damit lassen sich Schulbeginn, Schulfrei und Freigaben ändern.'
            : 'Diese Aktion ist für Administratoren geschützt.'}
        </p>

        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          autoFocus
          value={pinInput}
          onChange={(e) => {
            setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
            setError('');
          }}
          placeholder="••••••"
          className="w-full rounded-xl border border-[#E4ECF5] bg-[#F8FAFC] px-4 py-3 text-center text-xl font-bold tracking-[0.45em] text-[#0F1E2E] outline-none transition focus:border-[#1565A0] focus:bg-white focus:ring-2 focus:ring-[#1565A0]/12"
        />

        {error && <p className="mt-2 text-xs font-semibold text-[#DC2626]">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E4ECF5] bg-white px-4 py-2 text-xs font-semibold text-[#64748B] hover:text-[#0F1E2E]"
          >
            Abbrechen
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#1565A0] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#105082] disabled:opacity-50"
          >
            {isPinSetup ? 'PIN speichern' : 'Freigeben'}
          </button>
        </div>
      </form>
    </div>
  );
};
