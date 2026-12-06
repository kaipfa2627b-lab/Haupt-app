import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileArchive,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type { OsAppItem, OsFunctionToggle, SystemErrorLog } from '../types/os';

interface PermissionsViewProps {
  schoolModeActive: boolean;
  pinConfigured: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  apps: OsAppItem[];
  functions: OsFunctionToggle[];
  onToggleFunction: (id: string) => void;
  onToggleApp: (id: string) => void;
  onAddApp: (
    name: string,
    category: string,
    allowedInSchoolMode: boolean,
    externalUrl?: string,
    onDone?: () => void
  ) => void;
  onRemoveApp: (id: string) => void;
  onRequestChangePin: () => void;
  onRequestToggleSchoolMode: () => void;
  onRestartTutorial: () => void;
  onPlayIntro: () => void;
  onTriggerLogout: () => void;
  onExportBackup: () => void;
  onRestoreBackup: (jsonText: string) => { ok: boolean; message: string };
  errorLogs: SystemErrorLog[];
  onClearErrorLogs: () => void;
}

export const PermissionsView: React.FC<PermissionsViewProps> = ({
  schoolModeActive,
  pinConfigured,
  darkMode,
  onToggleDarkMode,
  apps,
  functions,
  onToggleFunction,
  onToggleApp,
  onAddApp,
  onRemoveApp,
  onRequestChangePin,
  onRequestToggleSchoolMode,
  onRestartTutorial,
  onPlayIntro,
  onTriggerLogout,
  onExportBackup,
  onRestoreBackup,
  errorLogs,
  onClearErrorLogs,
}) => {
  const [newAppName, setNewAppName] = useState('');
  const [newAppCategory, setNewAppCategory] = useState('Lernwerkzeug');
  const [newAppUrl, setNewAppUrl] = useState('');
  const [newAppAllowed, setNewAppAllowed] = useState(true);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreateApp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newAppName.trim();
    if (!cleanName) {
      setFormNotice('Bitte gib einen App-Namen ein.');
      return;
    }
    const rawUrl = newAppUrl.trim();
    let validUrl: string | undefined;
    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          validUrl = parsed.toString();
        }
      } catch {
        setFormNotice('Bitte gib eine gültige Web-URL (z. B. https://geogebra.org) ein.');
        return;
      }
    }

    onAddApp(cleanName, newAppCategory, newAppAllowed, validUrl, () => {
      setNewAppName('');
      setNewAppUrl('');
      setFormNotice(`„${cleanName}“ wurde installiert.`);
    });
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const result = onRestoreBackup(reader.result);
        setBackupNotice({ ok: result.ok, text: result.message });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Skoolz OS · Geräteverwaltung, Freigaben & Datensicherung
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E2E] dark:text-slate-100">
            Freigaben, Apps & System-Sicherheit
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Verwalte Systemfunktionen, installiere eigene Web-Apps, sichere alle Lernunterlagen und prüfe Fehlerprotokolle.
            {schoolModeActive
              ? ' Im aktiven Schulmodus erfordert jede Änderung deine PIN-Freigabe.'
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRequestChangePin}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-semibold text-[#0F1E2E] transition-colors hover:bg-white whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <KeyRound className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
            <span>{pinConfigured ? 'Admin-PIN ändern' : 'Admin-PIN festlegen'}</span>
          </button>
          <button
            type="button"
            onClick={onRequestToggleSchoolMode}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
              schoolModeActive
                ? 'bg-[#0F1E2E] hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600'
                : 'bg-[#1565A0] hover:bg-[#115385]'
            }`}
          >
            {schoolModeActive ? (
              <>
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>Schulfrei</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Schulbeginn</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Two-Column Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          {/* OS Functions */}
          <section className="liquid-glass rounded-3xl p-6">
            <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
              OS-Funktionen im Schulmodus
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Einzelsteuerung nach dem Flugmodus-Prinzip
            </p>

            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {functions.map((fn) => (
                <li key={fn.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-[#0F1E2E] dark:text-slate-100">{fn.label}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {fn.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={fn.allowedInSchoolMode}
                    aria-label={`${fn.label} im Schulmodus ${fn.allowedInSchoolMode ? 'deaktivieren' : 'erlauben'}`}
                    onClick={() => onToggleFunction(fn.id)}
                    className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      fn.allowedInSchoolMode ? 'bg-[#1565A0]' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        fn.allowedInSchoolMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Backup & Restore + Security */}
          <section className="liquid-glass rounded-3xl p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1565A0]/10 text-[#1565A0] dark:bg-sky-500/15 dark:text-sky-400">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                  Datensicherung & Wiederherstellung
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  PBKDF2-SHA256 PIN · JSON-Vollbackup aller Schuldaten
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Exportiere Ordner, Notizen, Präsentationen, Stundenplan, Lernkarten und Aufgaben jederzeit als Backup-Datei oder stelle einen gesicherten Stand wieder her.
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1565A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115385] whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Backup exportieren (.json)</span>
              </button>

              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestoreFile}
                className="hidden"
                aria-label="Backup-Datei auswählen"
              />
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Upload className="h-4 w-4 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                <span>Wiederherstellen</span>
              </button>
            </div>

            {backupNotice && (
              <p
                className={`mt-3 rounded-xl px-3 py-2 text-xs font-medium ${
                  backupNotice.ok
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                }`}
              >
                {backupNotice.text}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-700/60">
              <button
                type="button"
                onClick={onRestartTutorial}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                <span>Tutorial neu starten</span>
              </button>
              <button
                type="button"
                onClick={onPlayIntro}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                <span>Intro abspielen</span>
              </button>
              <button
                type="button"
                onClick={onTriggerLogout}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <LogOut className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                <span>Abmelden (Outro)</span>
              </button>
              <a
                href="/skoolz-webos-source.zip"
                download="skoolz-webos-source.zip"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <FileArchive className="h-3.5 w-3.5 text-[#1565A0] dark:text-sky-400" aria-hidden="true" />
                <span>Quellcode (.zip)</span>
              </a>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {darkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    <span>Helles Design</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#1565A0]" aria-hidden="true" />
                    <span>Dunkles Design</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Error Logs */}
          <section className="liquid-glass rounded-3xl p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#0F1E2E] dark:text-slate-100">
                  Fehlerprotokolle ({errorLogs.length})
                </h2>
              </div>
              {errorLogs.length > 0 && (
                <button
                  type="button"
                  onClick={onClearErrorLogs}
                  className="text-xs font-semibold text-[#1565A0] hover:underline dark:text-sky-400"
                >
                  Protokoll leeren
                </button>
              )}
            </div>
            {errorLogs.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Keine System- oder KI-Fehler protokolliert. Alle Dienste arbeiten normal.
              </p>
            ) : (
              <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1 text-xs">
                {errorLogs.map((log) => (
                  <li
                    key={log.id}
                    className="rounded-xl border border-red-200/80 bg-red-50/70 p-2.5 dark:border-red-900/50 dark:bg-red-950/30"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-red-800 dark:text-red-300">
                      <span>{log.source}</span>
                      <span className="font-mono-tabular">{log.timestamp}</span>
                    </div>
                    <p className="mt-1 text-red-700 dark:text-red-200">{log.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6 lg:col-span-7">
          {/* Install New App */}
          <section className="liquid-glass rounded-3xl p-6">
            <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">
              Neue App installieren & freigeben
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Installiere eigene Web-Apps oder Lernportale mit direkter Startadresse im Skoolz-Launcher
            </p>

            <form onSubmit={handleCreateApp} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label htmlFor="new-app-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  App-Name
                </label>
                <input
                  id="new-app-name"
                  type="text"
                  value={newAppName}
                  onChange={(e) => {
                    setNewAppName(e.target.value);
                    setFormNotice(null);
                  }}
                  placeholder="z. B. GeoGebra"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white/85 px-3 py-2 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="new-app-url" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Web-App URL (optional)
                </label>
                <input
                  id="new-app-url"
                  type="text"
                  value={newAppUrl}
                  onChange={(e) => {
                    setNewAppUrl(e.target.value);
                    setFormNotice(null);
                  }}
                  placeholder="https://geogebra.org"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white/85 px-3 py-2 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="new-app-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Kategorie
                </label>
                <select
                  id="new-app-cat"
                  value={newAppCategory}
                  onChange={(e) => setNewAppCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white/85 px-3 py-2 text-sm text-[#0F1E2E] focus:border-[#1565A0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Lernwerkzeug">Lernwerkzeug</option>
                  <option value="Fachliteratur">Fachliteratur</option>
                  <option value="Produktivität">Produktivität</option>
                  <option value="Medien & Freizeit">Medien & Freizeit</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 sm:col-span-12">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={newAppAllowed}
                    onChange={(e) => setNewAppAllowed(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1565A0]"
                  />
                  <span>Direkt für den Schulmodus freigeben</span>
                </label>

                <div className="flex items-center gap-3">
                  {formNotice && (
                    <span className="text-xs font-medium text-[#1565A0] dark:text-sky-400">
                      {formNotice}
                    </span>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1565A0] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#115385] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Installieren</span>
                  </button>
                </div>
              </div>
            </form>
          </section>

          {/* App Toggles & Uninstall */}
          <section className="liquid-glass rounded-3xl p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0F1E2E] dark:text-slate-100">App-Freigaben & Verwaltung</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {apps.filter((a) => a.allowedInSchoolMode).length} von {apps.length} Apps im Schulmodus erlaubt
                </p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {apps.map((app) => {
                const removable = !app.isCoreLearning || app.id.startsWith('custom-');
                return (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F1E2E] dark:text-slate-100">
                        {app.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {app.category} · {app.developer}
                        {app.externalUrl ? ` · ${app.externalUrl}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {removable && (
                        <button
                          type="button"
                          onClick={() => onRemoveApp(app.id)}
                          aria-label={`${app.name} deinstallieren`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      <span className="text-xs font-medium text-slate-500 whitespace-nowrap dark:text-slate-400">
                        {app.allowedInSchoolMode ? 'Erlaubt' : 'Versteckt'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={app.allowedInSchoolMode}
                        aria-label={`${app.name} im Schulmodus ${app.allowedInSchoolMode ? 'sperren' : 'erlauben'}`}
                        onClick={() => onToggleApp(app.id)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                          app.allowedInSchoolMode ? 'bg-[#1565A0]' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            app.allowedInSchoolMode ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Honest Web vs Android System Boundary Info */}
          <section className="liquid-glass-subtle rounded-3xl p-5">
            <h3 className="text-sm font-bold text-[#0F1E2E] dark:text-slate-100">
              System-Status: Web-OS vs. Android Tablet (Device Owner)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Alle Lernfunktionen, CE-Ordner, KI-Scanner, PowerPoint-Exporte, Splitscreen, Backup/Restore und PIN-Sperren laufen direkt hier in Echtzeit. Systemnahe Funktionen wie automatisches Starten nach Tablet-Neustart, Hardware-Home-Taste sperren und native APK-Installation über das System erfolgen beim späteren Bauen der Android-Launcher-APK (Device Owner).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
