import React, { useEffect, useRef, useState } from 'react';
import {
  Fingerprint,
  Lock,
  LogIn,
  Mail,
  ScanFace,
  School,
  User,
  UserPlus,
} from 'lucide-react';
import type { AuthUser, UserSpaceData } from '../types/os';
import {
  checkServerBiometricAvailable,
  getRememberedDeviceHint,
  isPlatformBiometricSupported,
  loginWithBiometricPasskey,
  saveRememberedDeviceHint,
} from '../services/biometricAuth';

const APP_ICON_URL = '/assets/aistudio/Screenshot_20260921_202324_ChatGPT_1__64f3e59d.jpg';

interface AuthGateScreenProps {
  onAuthenticated: (user: AuthUser, token: string, initialSpace: UserSpaceData | null) => void;
  onReplayIntro: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  onAuthenticated,
  onReplayIntro,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const rememberedHint = useRef(getRememberedDeviceHint());
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState(() => rememberedHint.current?.email ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);
  const [bioSupported, setBioSupported] = useState(false);
  const [bioProfile, setBioProfile] = useState<{
    available: boolean;
    email?: string;
    displayName?: string;
  } | null>(null);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    isPlatformBiometricSupported().then((ok) => {
      if (active) setBioSupported(ok);
    });
    const hint = rememberedHint.current;
    if (hint) {
      checkServerBiometricAvailable({
        email: hint.email,
        credentialId: hint.credentialId,
      }).then((res) => {
        if (active && res.available) {
          setBioProfile(res);
        }
      });
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) return;
    let active = true;
    const timer = window.setTimeout(() => {
      checkServerBiometricAvailable({ email: trimmed }).then((res) => {
        if (active) {
          setBioProfile(res.available ? res : null);
        }
      });
    }, 320);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [email]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/config')
      .then((r) => r.json())
      .then((data: { googleEnabled?: boolean; googleClientId?: string | null }) => {
        if (active && data.googleEnabled && data.googleClientId) {
          setGoogleClientId(data.googleClientId);
        }
      })
      .catch(() => {
        // Ignore config check errors
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;

    const initGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response.credential) {
            setError('Google-Anmeldung wurde abgebrochen.');
            return;
          }
          setBusy(true);
          setError('');
          try {
            const res = await fetch('/api/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: response.credential }),
            });
            const data = (await res.json()) as {
              user?: AuthUser;
              token?: string;
              space?: UserSpaceData | null;
              error?: string;
            };
            if (!res.ok || !data.user || !data.token) {
              setError(data.error || 'Google-Anmeldung fehlgeschlagen.');
            } else {
              saveRememberedDeviceHint({
                email: data.user.email,
                displayName: data.user.displayName,
              });
              onAuthenticated(data.user, data.token, data.space ?? null);
            }
          } catch {
            setError('Netzwerkfehler bei der Google-Anmeldung.');
          } finally {
            setBusy(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: 'signin_with',
        locale: 'de',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogleButton();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogleButton;
    document.head.appendChild(script);
  }, [googleClientId, onAuthenticated]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!email.trim()) {
      setError('Bitte gib deine E-Mail-Adresse ein.');
      return;
    }
    if (password.length < 8) {
      setError('Das Passwort muss mindestens 8 Zeichen lang sein.');
      return;
    }
    if (mode === 'register') {
      if (displayName.trim().length < 2) {
        setError('Bitte gib deinen Namen (mindestens 2 Zeichen) ein.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Die beiden Passwörter stimmen nicht überein.');
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'register'
            ? {
                displayName: displayName.trim(),
                email: email.trim(),
                password,
              }
            : {
                email: email.trim(),
                password,
              }
        ),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        token?: string;
        space?: UserSpaceData | null;
        error?: string;
      };
      if (!res.ok || !data.user || !data.token) {
        setError(data.error || 'Anmeldung fehlgeschlagen.');
        return;
      }
      saveRememberedDeviceHint({
        email: data.user.email,
        displayName: data.user.displayName,
      });
      onAuthenticated(data.user, data.token, data.space ?? null);
    } catch {
      setError('Verbindung zum Server fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  };

  const handleBiometricLogin = async () => {
    setError('');
    setNotice('');
    setBioBusy(true);
    try {
      const hint = rememberedHint.current;
      const result = await loginWithBiometricPasskey({
        email: bioProfile?.email || email.trim() || hint?.email,
        credentialId: hint?.credentialId,
      });
      onAuthenticated(result.user, result.token, result.space);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gesichtserkennung / Fingerabdruck fehlgeschlagen.'
      );
    } finally {
      setBioBusy(false);
    }
  };

  const handleFallbackGoogleClick = () => {
    setError('');
    setMode('register');
    setNotice(
      'Melde dich hier direkt mit deiner Google-E-Mail-Adresse und einem eigenen Passwort für deinen geschützten Schul-Space an.'
    );
  };

  const clock = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const dateLabel = now.toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="relative flex min-h-screen w-screen flex-col items-center justify-center overflow-y-auto bg-[#F6F9FC] p-6 text-[#0F1E2E]">
      {/* Top Status Strip */}
      <div className="mb-8 flex w-full max-w-4xl items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src={APP_ICON_URL}
            alt="SchulOrdner OS App Icon"
            className="h-11 w-11 rounded-2xl border border-[#E4ECF5] object-cover shadow-xs"
          />
          <div>
            <div className="text-sm font-bold text-[#0F1E2E]">SchulOrdner OS</div>
            <div className="text-xs text-[#64748B]">Persönlicher Zugang</div>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={onReplayIntro}
            className="text-xs font-semibold text-[#1565A0] hover:underline"
          >
            Intro ansehen
          </button>
          <div className="text-right">
            <div className="text-base font-bold tabular-nums text-[#0F1E2E]">{clock}</div>
            <div className="text-[11px] text-[#64748B]">{dateLabel}</div>
          </div>
        </div>
      </div>

      {/* Main Auth Card */}
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-[#E4ECF5] bg-white shadow-[0_12px_36px_rgba(15,30,46,0.06)] md:grid-cols-5">
        {/* Left Info Column */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-[#1565A0] to-[#1F7CC0] p-8 text-white md:col-span-2">
          <div>
            <p className="text-xs font-medium text-white/80">Geschützter Schul-Space</p>
            <h1 className="mt-3 text-2xl font-bold leading-snug text-balance">
              Dein eigener Bereich für Schule, Tablet &amp; Uhr.
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-white/80">
              Melde dich an oder registriere ein eigenes Konto. Fächer, PDF-Scans, Admin-PIN und
              gekoppelte Geräte bleiben strikt auf deinen Space begrenzt.
            </p>
          </div>

          <div className="mt-8 space-y-2 border-t border-white/15 pt-5 text-xs text-white/85">
            <div>Eigene Fächer, Lernkarten &amp; Dateien</div>
            <div>Individueller Schulmodus mit Admin-PIN</div>
            <div>Verbunden mit Handy-Scanner &amp; Wear OS</div>
          </div>
        </div>

        {/* Right Login / Registration Column */}
        <div className="p-7 md:col-span-3">
          {/* Biometric 1-Tap Quick Login Banner (when previously logged in + enrolled) */}
          {bioProfile?.available && (
            <div className="mb-5 rounded-2xl border border-[#1565A0]/25 bg-gradient-to-br from-[#F0F7FF] to-[#E6F1FD] p-4 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1565A0] text-white shadow-sm">
                    <ScanFace className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0F1E2E]">
                      Schnell-Login für {bioProfile.displayName}
                    </div>
                    <div className="text-[11px] text-[#64748B]">{bioProfile.email}</div>
                  </div>
                </div>
                <Fingerprint className="h-5 w-5 shrink-0 text-[#1565A0]" />
              </div>

              <button
                type="button"
                disabled={bioBusy || !bioSupported}
                onClick={() => void handleBiometricLogin()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F1E2E] py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#1565A0] disabled:opacity-50"
              >
                <ScanFace className="h-4 w-4" />
                <Fingerprint className="h-4 w-4" />
                <span>
                  {bioBusy
                    ? 'Prüfe Biometrie …'
                    : bioSupported
                      ? 'Mit Gesichtserkennung / Fingerabdruck anmelden'
                      : 'Biometrie auf diesem Browser nicht verfügbar'}
                </span>
              </button>
            </div>
          )}

          {/* Tabs */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[#EDF3F9] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-[#0F1E2E] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F1E2E]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Anmelden
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-[#0F1E2E] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F1E2E]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Registrieren
            </button>
          </div>

          {/* Google Sign-In Section */}
          {googleClientId ? (
            <div className="mb-4 flex flex-col items-center">
              <div ref={googleBtnRef} className="flex justify-center" />
            </div>
          ) : (
            <button
              type="button"
              onClick={handleFallbackGoogleClick}
              className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#E4ECF5] bg-white py-2.5 text-xs font-semibold text-[#0F1E2E] shadow-xs transition hover:border-[#1565A0]/45 hover:bg-[#F8FAFC]"
            >
              <svg width="16" height="16" viewBox="0 0 48 48" className="shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              Mit Google-Adresse starten
            </button>
          )}

          <div className="mb-4 flex items-center gap-3 text-[11px] font-medium text-[#64748B]">
            <div className="h-px flex-1 bg-[#E4ECF5]" />
            <span>oder mit E-Mail &amp; Passwort</span>
            <div className="h-px flex-1 bg-[#E4ECF5]" />
          </div>

          {notice && (
            <div className="mb-3 rounded-xl border border-[#1565A0]/25 bg-[#EDF5FC] px-3.5 py-2.5 text-xs text-[#0F1E2E]">
              {notice}
            </div>
          )}

          {error && (
            <div className="mb-3 rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E2E]">
                  Name
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-[#E4ECF5] bg-[#F8FAFC] px-3.5 py-2.5 transition focus-within:border-[#1565A0] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1565A0]/12">
                  <User className="h-4 w-4 text-[#64748B]" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="z. B. Kai"
                    className="flex-1 bg-transparent text-xs text-[#0F1E2E] outline-none placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E2E]">
                E-Mail-Adresse
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#E4ECF5] bg-[#F8FAFC] px-3.5 py-2.5 transition focus-within:border-[#1565A0] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1565A0]/12">
                <Mail className="h-4 w-4 text-[#64748B]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@beispiel.de"
                  className="flex-1 bg-transparent text-xs text-[#0F1E2E] outline-none placeholder:text-[#94A3B8]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E2E]">
                Passwort (mind. 8 Zeichen)
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#E4ECF5] bg-[#F8FAFC] px-3.5 py-2.5 transition focus-within:border-[#1565A0] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1565A0]/12">
                <Lock className="h-4 w-4 text-[#64748B]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex-1 bg-transparent text-xs text-[#0F1E2E] outline-none placeholder:text-[#94A3B8]"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E2E]">
                  Passwort bestätigen
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-[#E4ECF5] bg-[#F8FAFC] px-3.5 py-2.5 transition focus-within:border-[#1565A0] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1565A0]/12">
                  <Lock className="h-4 w-4 text-[#64748B]" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Passwort wiederholen"
                    className="flex-1 bg-transparent text-xs text-[#0F1E2E] outline-none placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1565A0] py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#105082] disabled:opacity-50"
            >
              <School className="h-4 w-4" />
              {busy
                ? 'Bitte warten …'
                : mode === 'register'
                  ? 'Konto erstellen & Space öffnen'
                  : 'Anmelden & Space öffnen'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
