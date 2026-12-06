import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Inbox, Loader2, LogOut, Mail, RefreshCw, X } from 'lucide-react';
import { fetchGmailMessageBody, type GmailMessageSummary } from '../utils/gmailAuth';

interface GmailInboxModalProps {
  open: boolean;
  onClose: () => void;
  accessToken: string | null;
  userEmail: string | null;
  userName: string | null;
  messages: GmailMessageSummary[];
  loading: boolean;
  error: string | null;
  onSignIn: () => void;
  onRefresh: () => void;
  onSignOut: () => void;
}

function formatShortDate(raw: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 16);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
}

export const GmailInboxModal: React.FC<GmailInboxModalProps> = ({
  open,
  onClose,
  accessToken,
  userEmail,
  userName,
  messages,
  loading,
  error,
  onSignIn,
  onRefresh,
  onSignOut,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messageBody, setMessageBody] = useState<string>('');
  const [bodyLoading, setBodyLoading] = useState<boolean>(false);

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;

  useEffect(() => {
    if (!open) {
      setSelectedId(null);
      setMessageBody('');
    }
  }, [open]);

  const handleSelectMessage = async (msg: GmailMessageSummary) => {
    setSelectedId(msg.id);
    if (!accessToken) return;
    setBodyLoading(true);
    try {
      const body = await fetchGmailMessageBody(accessToken, msg.id);
      setMessageBody(body);
    } catch {
      setMessageBody(msg.snippet || 'Nachrichtentext konnte nicht geladen werden.');
    } finally {
      setBodyLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Gmail Postfach"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass flex max-h-[84vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 px-6 py-4 dark:border-white/12">
              <div className="flex items-center gap-3">
                <div className="smoked-subcard flex h-10 w-10 items-center justify-center rounded-2xl text-[var(--sk-accent)]">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                    Gmail · Postfach
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {accessToken && userEmail
                      ? `Angemeldet als ${userName ? `${userName} (${userEmail})` : userEmail}`
                      : 'Direkt im Browser über Google-Konto anmelden'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {accessToken && (
                  <>
                    <button
                      type="button"
                      onClick={onRefresh}
                      disabled={loading}
                      title="Posteingang aktualisieren"
                      aria-label="Posteingang aktualisieren"
                      className="smoked-subcard flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 transition hover:brightness-110 disabled:opacity-50 dark:text-zinc-200"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="smoked-subcard inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:brightness-110 dark:text-zinc-200"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Abmelden</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Schließen"
                  className="smoked-subcard flex h-9 w-9 items-center justify-center rounded-full text-zinc-600 transition hover:brightness-110 dark:text-zinc-300"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="min-h-0 flex-1 overflow-y-auto p-6">
              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              {!accessToken ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="smoked-subcard flex h-16 w-16 items-center justify-center rounded-3xl text-[var(--sk-accent)]">
                    <Inbox className="h-8 w-8" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                    Mit Google / Gmail anmelden
                  </h3>
                  <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    Verbinde deine Gmail-Adresse direkt oben in der Leiste, um neue E-Mails aus
                    deinem Posteingang schnell und übersichtlich im Tablet zu lesen.
                  </p>

                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={loading}
                    className="mt-6 inline-flex items-center gap-3 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 shadow-sm transition hover:bg-zinc-50 disabled:opacity-60"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span>{loading ? 'Anmeldung läuft …' : 'Sign in with Google'}</span>
                  </button>
                </div>
              ) : loading && messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-xs text-zinc-500 dark:text-zinc-400">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--sk-accent)]" />
                  <span className="mt-2">Gmail-Posteingang wird geladen …</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  Keine Nachrichten im Posteingang gefunden.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  {/* Message List */}
                  <div className="space-y-2 md:col-span-5">
                    {messages.map((m) => {
                      const active = m.id === selectedId;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => void handleSelectMessage(m)}
                          className={`smoked-subcard flex w-full flex-col gap-1 rounded-2xl p-3 text-left transition ${
                            active ? 'border-[var(--sk-accent)] ring-1 ring-[var(--sk-accent)]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              {m.unread && (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--sk-accent)]" />
                              )}
                              <span className="truncate">{m.from.replace(/<[^>]+>/g, '').trim()}</span>
                            </span>
                            <span className="shrink-0 text-[10px] text-zinc-500 font-mono-tabular dark:text-zinc-400">
                              {formatShortDate(m.date)}
                            </span>
                          </div>
                          <p className="truncate text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                            {m.subject}
                          </p>
                          <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                            {m.snippet}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Message Reader */}
                  <div className="smoked-subcard rounded-2xl p-4 md:col-span-7">
                    {selectedMessage ? (
                      <div className="space-y-3">
                        <div className="border-b border-zinc-200/80 pb-3 dark:border-white/10">
                          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                            {selectedMessage.subject}
                          </h3>
                          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                            Von: {selectedMessage.from}
                          </p>
                          {selectedMessage.date && (
                            <p className="text-[11px] text-zinc-400 font-mono-tabular">
                              {selectedMessage.date}
                            </p>
                          )}
                        </div>
                        {bodyLoading ? (
                          <div className="flex items-center gap-2 py-8 text-xs text-zinc-500">
                            <Loader2 className="h-4 w-4 animate-spin text-[var(--sk-accent)]" />
                            <span>Nachricht wird geladen …</span>
                          </div>
                        ) : (
                          <div className="max-h-[46vh] overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                            {messageBody}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex h-full min-h-[220px] items-center justify-center text-center text-xs text-zinc-500 dark:text-zinc-400">
                        Wähle links eine E-Mail aus, um den Inhalt zu lesen.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
