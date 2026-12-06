import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileArchive,
  Inbox,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ensureSchulOrdnerDriveFolder,
  getWorkspaceAccessToken,
  initWorkspaceAuth,
  listAppDriveFiles,
  listGmailMessages,
  sendGmailMessage,
  signInWorkspaceGoogle,
  signOutWorkspaceGoogle,
  uploadBlobToGoogleDrive,
  type DriveUploadedFile,
  type GmailMessageSummary,
} from '../services/googleWorkspace';

interface WorkspaceHubScreenProps {
  initialSubTab?: 'gmail' | 'drive';
  subTabRequestKey?: number;
  schoolMode: boolean;
  wifiEnabled: boolean;
  onTutorialWorkspaceAction?: () => void;
}

interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  execute: () => Promise<void>;
}

const DRIVE_PACKAGES = [
  {
    id: 'pkg_web_os',
    url: '/SchulOrdnerOS_fertig.zip',
    fileName: 'SchulOrdnerOS_fertig.zip',
    title: 'Fertige SchulOrdner OS Web-ZIP',
    subtitle: 'Komplettes Web-OS mit BONE_31 App-Icon, Hauptschule-Film, Tutorial, Gmail & Drive',
    sizeHint: '~8,8 MB · .zip',
  },
  {
    id: 'pkg_android_src',
    url: '/SchulOrdnerAI.zip',
    fileName: 'SchulOrdnerAI.zip',
    title: 'Android-Studio-Quellpaket (Tablet, Handy & Wear OS)',
    subtitle: 'Alle Kotlin/Compose-Quellen zum direkten Öffnen und Erstellen der APK in Android Studio',
    sizeHint: '~2,9 MB · .zip',
  },
];

export const WorkspaceHubScreen: React.FC<WorkspaceHubScreenProps> = ({
  initialSubTab = 'gmail',
  subTabRequestKey = 0,
  schoolMode,
  wifiEnabled,
  onTutorialWorkspaceAction,
}) => {
  const [subTab, setSubTab] = useState<'gmail' | 'drive'>(initialSubTab);

  useEffect(() => {
    if (subTabRequestKey > 0) {
      setSubTab(initialSubTab);
    }
  }, [subTabRequestKey, initialSubTab]);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getWorkspaceAccessToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getWorkspaceAccessToken());
  const [authBusy, setAuthBusy] = useState(false);

  // Gmail State
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedMsg, setSelectedMsg] = useState<GmailMessageSummary | null>(null);
  const [mailSearch, setMailSearch] = useState('');
  const [mailBusy, setMailBusy] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  // Drive State
  const [driveFiles, setDriveFiles] = useState<DriveUploadedFile[]>([]);
  const [driveBusy, setDriveBusy] = useState(false);
  const [uploadTargetName, setUploadTargetName] = useState<string | null>(null);

  // Status & Mandatory Confirmation Dialog
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  useEffect(() => {
    const unsub = initWorkspaceAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  const loadGmailInbox = useCallback(
    async (tok: string, q = '') => {
      setMailBusy(true);
      setErrorMsg('');
      try {
        const list = await listGmailMessages(tok, q, 12);
        setMessages(list);
        if (list.length > 0) {
          setSelectedMsg((prev) => list.find((m) => m.id === prev?.id) ?? list[0]);
        } else {
          setSelectedMsg(null);
        }
        onTutorialWorkspaceAction?.();
      } catch (err) {
        if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
          setNeedsAuth(true);
          setAccessToken(null);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Gmail konnte nicht geladen werden.');
        }
      } finally {
        setMailBusy(false);
      }
    },
    [onTutorialWorkspaceAction]
  );

  const loadDriveFiles = useCallback(async (tok: string) => {
    setDriveBusy(true);
    setErrorMsg('');
    try {
      const files = await listAppDriveFiles(tok);
      setDriveFiles(files);
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        setNeedsAuth(true);
        setAccessToken(null);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Google-Drive-Dateien konnten nicht geladen werden.'
        );
      }
    } finally {
      setDriveBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!accessToken || needsAuth) return;
    if (subTab === 'gmail' && messages.length === 0) {
      void loadGmailInbox(accessToken);
    } else if (subTab === 'drive' && driveFiles.length === 0) {
      void loadDriveFiles(accessToken);
    }
  }, [accessToken, needsAuth, subTab, messages.length, driveFiles.length, loadGmailInbox, loadDriveFiles]);

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setErrorMsg('');
    try {
      const res = await signInWorkspaceGoogle();
      setGoogleUser(res.user);
      setAccessToken(res.accessToken);
      setNeedsAuth(false);
      setStatusMsg(`Mit Google verbunden (${res.user.email ?? res.user.displayName}).`);
      onTutorialWorkspaceAction?.();
      await Promise.all([loadGmailInbox(res.accessToken), loadDriveFiles(res.accessToken)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google-Anmeldung fehlgeschlagen.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleDisconnect = async () => {
    await signOutWorkspaceGoogle();
    setGoogleUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setMessages([]);
    setDriveFiles([]);
    setStatusMsg('Google-Workspace-Sitzung getrennt.');
  };

  const requestSendEmail = () => {
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) {
      setErrorMsg('Bitte Empfänger, Betreff und Nachricht ausfüllen.');
      return;
    }
    if (!accessToken) {
      setNeedsAuth(true);
      return;
    }

    setPendingConfirm({
      title: 'E-Mail jetzt über Gmail senden?',
      description: `An: ${composeTo.trim()} · Betreff: „${composeSubject.trim()}“`,
      confirmLabel: 'Bestätigen & Senden',
      execute: async () => {
        setMailBusy(true);
        setErrorMsg('');
        try {
          await sendGmailMessage(accessToken, composeTo, composeSubject, composeBody);
          setStatusMsg(`E-Mail an ${composeTo.trim()} erfolgreich über Gmail gesendet.`);
          setComposeOpen(false);
          setComposeTo('');
          setComposeSubject('');
          setComposeBody('');
          onTutorialWorkspaceAction?.();
          await loadGmailInbox(accessToken, mailSearch);
        } catch (err) {
          if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
            setNeedsAuth(true);
            setAccessToken(null);
          } else {
            setErrorMsg(err instanceof Error ? err.message : 'Fehler beim Senden.');
          }
        } finally {
          setMailBusy(false);
        }
      },
    });
  };

  const requestUploadPackages = (packages: typeof DRIVE_PACKAGES) => {
    if (!accessToken) {
      setNeedsAuth(true);
      return;
    }

    setPendingConfirm({
      title: `${packages.length === 1 ? 'Paket' : `${packages.length} Pakete`} auf Google Drive hochladen?`,
      description: `Zielordner „SchulOrdner OS“ in deinem Google Drive (${
        googleUser?.email ?? 'Google-Konto'
      }): ${packages.map((p) => p.fileName).join(', ')}`,
      confirmLabel: 'Jetzt auf Drive hochladen',
      execute: async () => {
        setDriveBusy(true);
        setErrorMsg('');
        try {
          const folderId = await ensureSchulOrdnerDriveFolder(accessToken);
          for (const pkg of packages) {
            setUploadTargetName(pkg.fileName);
            const fileRes = await fetch(pkg.url);
            if (!fileRes.ok) {
              throw new Error(`Lokales Paket ${pkg.fileName} nicht gefunden.`);
            }
            const blob = await fileRes.blob();
            await uploadBlobToGoogleDrive(
              accessToken,
              pkg.fileName,
              'application/zip',
              blob,
              folderId
            );
          }
          setStatusMsg(
            `${packages.map((p) => p.fileName).join(' & ')} erfolgreich in Google Drive hochgeladen.`
          );
          onTutorialWorkspaceAction?.();
          await loadDriveFiles(accessToken);
        } catch (err) {
          if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
            setNeedsAuth(true);
            setAccessToken(null);
          } else {
            setErrorMsg(err instanceof Error ? err.message : 'Google-Drive-Upload fehlgeschlagen.');
          }
        } finally {
          setUploadTargetName(null);
          setDriveBusy(false);
        }
      },
    });
  };

  if (schoolMode && !wifiEnabled) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#E4ECF5] bg-white p-8 text-center">
        <Mail className="h-10 w-10 text-[#DC2626]" />
        <h2 className="text-lg font-bold text-[#0F1E2E]">Gmail &amp; Drive im Schulmodus gesperrt</h2>
        <p className="max-w-md text-xs leading-relaxed text-[#64748B]">
          WLAN &amp; Internetzugang ist im aktiven Schulmodus ausgeschaltet. Wenn du Gmail oder
          Google Drive im Unterricht nutzen möchtest, erlaube die Funktion kurz unter{' '}
          <strong className="text-[#0F1E2E]">Freigaben</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col gap-5 overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4ECF5] bg-white px-6 py-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F1E2E]">Gmail &amp; Google Drive</h2>
          <p className="text-xs text-[#64748B]">
            {googleUser
              ? `Verbunden mit ${googleUser.email ?? googleUser.displayName}`
              : 'Verbinde dein Google-Konto für Schul-E-Mails und Drive-Backup'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#EDF3F9] p-1">
            <button
              type="button"
              onClick={() => setSubTab('gmail')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                subTab === 'gmail'
                  ? 'bg-white text-[#0F1E2E] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F1E2E]'
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              Gmail-Bereich
            </button>
            <button
              type="button"
              onClick={() => setSubTab('drive')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                subTab === 'drive'
                  ? 'bg-white text-[#0F1E2E] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F1E2E]'
              }`}
            >
              <CloudUpload className="h-3.5 w-3.5" />
              Google Drive Backup
            </button>
          </div>

          {!needsAuth && (
            <button
              type="button"
              onClick={handleGoogleDisconnect}
              className="flex items-center gap-1.5 rounded-xl border border-[#E4ECF5] bg-white px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#DC2626]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Trennen
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center justify-between rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#166534]">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg('')} className="hover:opacity-70">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center justify-between rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2] px-4 py-2.5 text-xs font-medium text-[#991B1B]">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="hover:opacity-70">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Official Google Sign-In Card when Workspace Token Needed */}
      {needsAuth ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#E4ECF5] bg-white p-8 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDF5FC] text-[#1565A0]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h3 className="text-xl font-bold text-[#0F1E2E]">Mit Google Workspace verbinden</h3>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-[#64748B]">
            Melde dich einmalig mit deinem Google-Konto an, um im{' '}
            <strong className="text-[#0F1E2E]">Gmail-Bereich</strong> Schul-Mails zu lesen/senden
            und deine ZIP-Pakete (<code className="text-[#1565A0]">SchulOrdnerOS_fertig.zip</code>{' '}
            &amp; <code className="text-[#1565A0]">SchulOrdnerAI.zip</code>) auf{' '}
            <strong className="text-[#0F1E2E]">Google Drive</strong> hochzuladen.
          </p>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleLogin}
            className="gsi-material-button mt-6 flex items-center gap-3 rounded-full border border-[#747775]/40 bg-white px-5 py-2.5 text-sm font-medium text-[#1F1F1F] shadow-xs transition hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <svg width="20" height="20" viewBox="0 0 48 48" className="block shrink-0">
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
            <span>{authBusy ? 'Verbinde …' : 'Sign in with Google'}</span>
          </button>
        </div>
      ) : subTab === 'gmail' ? (
        /* GMAIL BEREICH */
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Message List */}
          <div className="flex min-h-0 flex-col rounded-2xl border border-[#E4ECF5] bg-white p-4 lg:col-span-5">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3 py-2">
                <Search className="h-3.5 w-3.5 text-[#64748B]" />
                <input
                  value={mailSearch}
                  onChange={(e) => setMailSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && accessToken) {
                      void loadGmailInbox(accessToken, mailSearch);
                    }
                  }}
                  placeholder="E-Mails suchen …"
                  className="flex-1 bg-transparent text-xs text-[#0F1E2E] outline-none placeholder:text-[#64748B]"
                />
              </div>
              <button
                type="button"
                disabled={mailBusy}
                onClick={() => accessToken && void loadGmailInbox(accessToken, mailSearch)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4ECF5] bg-white text-[#1565A0] hover:bg-[#F6F9FC]"
                title="Posteingang aktualisieren"
              >
                <RefreshCw className={`h-4 w-4 ${mailBusy ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setComposeOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-3 py-2 text-xs font-semibold text-white hover:bg-[#115385]"
              >
                <Send className="h-3.5 w-3.5" />
                Neu
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#64748B]">
                  {mailBusy ? 'Lade Gmail-Posteingang …' : 'Keine E-Mails gefunden.'}
                </div>
              ) : (
                messages.map((msg) => (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => {
                      setComposeOpen(false);
                      setSelectedMsg(msg);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selectedMsg?.id === msg.id && !composeOpen
                        ? 'border-[#1565A0] bg-[#EDF5FC]'
                        : 'border-[#E4ECF5] bg-white hover:border-[#1565A0]/45'
                    }`}
                  >
                    <div className="truncate text-[11px] font-bold text-[#1565A0]">{msg.from}</div>
                    <div className="mt-0.5 truncate text-xs font-bold text-[#0F1E2E]">
                      {msg.subject}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] text-[#64748B]">
                      {msg.snippet}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Reader / Compose */}
          <div className="flex min-h-0 flex-col rounded-2xl border border-[#E4ECF5] bg-white p-6 lg:col-span-7">
            {composeOpen ? (
              <div className="flex h-full flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#E4ECF5] pb-3">
                  <h3 className="text-base font-bold text-[#0F1E2E]">Neue E-Mail schreiben</h3>
                  <button
                    type="button"
                    onClick={() => setComposeOpen(false)}
                    className="text-xs font-semibold text-[#64748B] hover:text-[#0F1E2E]"
                  >
                    Abbrechen
                  </button>
                </div>
                <input
                  type="email"
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  placeholder="Empfänger (z. B. lehrer@schule.de)"
                  className="rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3.5 py-2.5 text-xs text-[#0F1E2E] outline-none focus:border-[#1565A0]"
                />
                <input
                  type="text"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Betreff"
                  className="rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3.5 py-2.5 text-xs text-[#0F1E2E] outline-none focus:border-[#1565A0]"
                />
                <textarea
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="Nachricht schreiben …"
                  className="min-h-[180px] flex-1 resize-none rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] p-3.5 text-xs text-[#0F1E2E] outline-none focus:border-[#1565A0]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={mailBusy}
                    onClick={requestSendEmail}
                    className="flex items-center gap-2 rounded-xl bg-[#1565A0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#115385] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Senden prüfen
                  </button>
                </div>
              </div>
            ) : selectedMsg ? (
              <div className="flex h-full flex-col overflow-hidden">
                <div className="border-b border-[#E4ECF5] pb-4">
                  <h3 className="text-lg font-bold text-[#0F1E2E]">{selectedMsg.subject}</h3>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span>Von: {selectedMsg.from}</span>
                    <span>{selectedMsg.date}</span>
                  </div>
                </div>
                <div className="mt-4 flex-1 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-[#0F1E2E]">
                  {selectedMsg.bodyText}
                </div>
                <div className="mt-4 border-t border-[#E4ECF5] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      const emailMatch = selectedMsg.from.match(/<([^>]+)>/);
                      setComposeTo(emailMatch ? emailMatch[1] : selectedMsg.from);
                      setComposeSubject(`Re: ${selectedMsg.subject}`);
                      setComposeBody('');
                      setComposeOpen(true);
                    }}
                    className="rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-4 py-2 text-xs font-semibold text-[#1565A0] hover:bg-[#EDF5FC]"
                  >
                    Antworten
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-xs text-[#64748B]">
                Wähle links eine E-Mail aus oder erstelle eine neue Nachricht.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* GOOGLE DRIVE BACKUP BEREICH */
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto lg:grid-cols-12">
          {/* Upload Cards */}
          <div className="space-y-4 rounded-2xl border border-[#E4ECF5] bg-white p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0F1E2E]">
                  Projekt-Pakete auf Google Drive hochladen
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Speichert deine fertige Web-ZIP und das Android-Studio-Quellpaket im Ordner
                  „SchulOrdner OS“.
                </p>
              </div>
              <button
                type="button"
                disabled={driveBusy}
                onClick={() => requestUploadPackages(DRIVE_PACKAGES)}
                className="flex items-center gap-2 rounded-xl bg-[#1565A0] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#115385] disabled:opacity-50"
              >
                <CloudUpload className="h-4 w-4" />
                {driveBusy && uploadTargetName
                  ? `Lade ${uploadTargetName} hoch …`
                  : 'Beide Pakete auf Drive hochladen'}
              </button>
            </div>

            <div className="space-y-3">
              {DRIVE_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1565A0] shadow-xs">
                      <FileArchive className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F1E2E]">{pkg.title}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {pkg.fileName} · {pkg.sizeHint}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#64748B]">{pkg.subtitle}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={driveBusy}
                    onClick={() => requestUploadPackages([pkg])}
                    className="rounded-xl border border-[#E4ECF5] bg-white px-3.5 py-2 text-xs font-semibold text-[#1565A0] hover:border-[#1565A0]/45 disabled:opacity-50"
                  >
                    Auf Drive sichern
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#E4ECF5] bg-white p-3.5 text-[11px] leading-relaxed text-[#64748B]">
              <strong className="text-[#0F1E2E]">Hinweis zur Android-APK:</strong> Für die direkte
              Erstellung einer installierbaren APK-Datei wird Android Studio benötigt. Öffne dazu
              einfach das hier hochgeladene Quellpaket <code>SchulOrdnerAI.zip</code> auf deinem PC.
            </div>
          </div>

          {/* Right Drive File List */}
          <div className="flex flex-col rounded-2xl border border-[#E4ECF5] bg-white p-6 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F1E2E]">Hochgeladene Drive-Dateien</h3>
              <button
                type="button"
                disabled={driveBusy}
                onClick={() => accessToken && void loadDriveFiles(accessToken)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4ECF5] text-[#1565A0] hover:bg-[#F6F9FC]"
                title="Liste aktualisieren"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${driveBusy ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto">
              {driveFiles.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#64748B]">
                  Noch keine Dateien über SchulOrdner OS hochgeladen.
                </div>
              ) : (
                driveFiles.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F1E2E]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                        <span className="truncate">{f.name}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#64748B]">
                        {f.size
                          ? `${(Number(f.size) / (1024 * 1024)).toFixed(2)} MB`
                          : 'Google Drive'}
                      </div>
                    </div>
                    {f.webViewLink && (
                      <a
                        href={f.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                        className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E4ECF5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1565A0] hover:border-[#1565A0]"
                      >
                        Öffnen
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Modal for Send / Upload */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E2E]/45 p-4 backdrop-blur-xs"
          onClick={() => setPendingConfirm(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E4ECF5] bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#0F1E2E]">{pendingConfirm.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              {pendingConfirm.description}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="rounded-xl border border-[#E4ECF5] bg-white px-4 py-2 text-xs font-semibold text-[#64748B] hover:text-[#0F1E2E]"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = pendingConfirm.execute;
                  setPendingConfirm(null);
                  void act();
                }}
                className="rounded-xl bg-[#1565A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#115385]"
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
