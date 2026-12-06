import React, { useRef, useState } from 'react';
import {
  Download,
  Film,
  FolderArchive,
  Home,
  KeyRound,
  Lock,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type { PWAInstallState } from '../hooks/usePWAInstall';
import type {
  IntroStyle,
  OsAppItem,
  OsFunctionKey,
  OsFunctionToggle,
  SystemErrorLog,
  TabletBootSetupState,
  UserProfile,
} from '../types/os';

interface PermissionsViewProps {
  user: UserProfile;
  schoolModeActive: boolean;
  introStyle: IntroStyle;
  onChangeIntroStyle: (style: IntroStyle) => void;
  onReplayIntro: () => void;
  onReplayTutorial: () => void;
  bootModeEnabled?: boolean;
  onToggleBootMode?: () => void;
  onRebootBootMode?: () => void;
  tabletBootSetup?: TabletBootSetupState;
  pwaInstall?: PWAInstallState;
  onToggleSchoolMode: () => void;
  apps: OsAppItem[];
  onToggleAppPermission: (id: string) => void;
  onAddCustomApp: (app: Omit<OsAppItem, 'id'>) => void;
  functions: OsFunctionToggle[];
  onToggleFunctionPermission: (key: OsFunctionKey) => void;
  onChangePin: (newPin: string) => Promise<void>;
  onUploadIntroVideo: (file: File) => Promise<void>;
  onResetIntroVideo: () => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onResetAllData?: () => void;
  errorLogs?: SystemErrorLog[];
  onClearLogs?: () => void;
}

const ANDROID_LIGHT_THEME_KT = `package com.example.schulordnerai.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Neues helles Pearl-White & Teal Design (kein Dunkelblau mehr)
private val LightColors = lightColorScheme(
    primary = Color(0xFF0F766E),
    onPrimary = Color.White,
    background = Color(0xFFF5F6F8),
    surface = Color(0xFFFFFFFF),
    onBackground = Color(0xFF18181B),
    onSurface = Color(0xFF18181B),
)

private val NeutralDarkColors = darkColorScheme(
    primary = Color(0xFF14B8A6),
    onPrimary = Color(0xFF09090B),
    background = Color(0xFF111214),
    surface = Color(0xFF18191D),
    onBackground = Color(0xFFF4F4F5),
    onSurface = Color(0xFFF4F4F5),
)
`;

export const PermissionsView: React.FC<PermissionsViewProps> = ({
  user,
  schoolModeActive,
  introStyle,
  onChangeIntroStyle,
  onReplayIntro,
  onReplayTutorial,
  bootModeEnabled = true,
  onToggleBootMode,
  onRebootBootMode,
  tabletBootSetup,
  pwaInstall,
  onToggleSchoolMode,
  apps,
  onToggleAppPermission,
  onAddCustomApp,
  functions,
  onToggleFunctionPermission,
  onChangePin,
  onUploadIntroVideo,
  onResetIntroVideo,
  onExportBackup,
  onImportBackup,
  onResetAllData,
}) => {
  const [newAppName, setNewAppName] = useState('');
  const [newAppUrl, setNewAppUrl] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [showApkGuide, setShowApkGuide] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [androidStatus, setAndroidStatus] = useState<{
    checkedAt: string;
    canCompileApk: boolean;
    javaInstalled: boolean;
    gradleInstalled: boolean;
    androidSdkPath: string | null;
    webDistBuilt: boolean;
    bundledFilesReady: number;
    bundledFilesTotal: number;
    modules: string[];
    themePatchedNoDarkBlue: boolean;
    apkBuildCommand: string;
    summary: string;
  } | null>(null);
  const [checkingAndroid, setCheckingAndroid] = useState(false);

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const handleRunAndroidCheck = async () => {
    setCheckingAndroid(true);
    try {
      const res = await fetch('/api/android/status');
      const data = await res.json();
      setAndroidStatus(data);
      setShowApkGuide(true);
    } catch {
      setStatusNotice('Systemcheck konnte Server-Status nicht laden.');
    } finally {
      setCheckingAndroid(false);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(newPin)) {
      setPinSavedMsg('Bitte exakt 6 Ziffern eingeben.');
      return;
    }
    await onChangePin(newPin);
    setNewPin('');
    setPinSavedMsg('Neue 6-stellige PIN per PBKDF2-SHA256 gespeichert.');
  };

  const handleDownloadThemePatch = () => {
    const blob = new Blob([ANDROID_LIGHT_THEME_KT], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Theme.kt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div>
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Schulmodus, Sicherheit &amp; Systemverwaltung · {user.role}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
            Freigaben, Intro &amp; Android APK Status
          </h1>
        </div>

        <button
          type="button"
          onClick={onToggleSchoolMode}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm ${
            schoolModeActive
              ? 'bg-emerald-700 hover:bg-emerald-800'
              : 'bg-teal-700 hover:bg-teal-800'
          }`}
        >
          {schoolModeActive ? (
            <>
              <Unlock className="h-4 w-4" aria-hidden="true" />
              <span>Schulmodus beenden (PIN)</span>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Schulbeginn aktivieren</span>
            </>
          )}
        </button>
      </div>

      {statusNotice && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          {statusNotice}
        </div>
      )}

      {/* System Functions & App Permissions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="liquid-glass rounded-3xl p-6 lg:col-span-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Systemfunktionen im Schulmodus
            </h2>
          </div>

          <div className="mt-4 space-y-2.5">
            {functions.map((fn) => (
              <div
                key={fn.key}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{fn.label}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{fn.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={fn.allowedInSchoolMode}
                  onClick={() => onToggleFunctionPermission(fn.key)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    fn.allowedInSchoolMode ? 'bg-teal-700' : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white transition-transform ${
                      fn.allowedInSchoolMode ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="liquid-glass rounded-3xl p-6 lg:col-span-6">
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            App-Freigaben &amp; Eigene Web-Apps
          </h2>

          <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
            {apps.map((app) => (
              <div
                key={app.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{app.name}</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{app.category}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAppPermission(app.id)}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                    app.allowedInSchoolMode
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {app.allowedInSchoolMode ? 'Erlaubt' : 'Gesperrt'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newAppName.trim()) return;
              onAddCustomApp({
                name: newAppName.trim(),
                category: 'Schule',
                url: newAppUrl.trim() || 'https://de.wikipedia.org',
                allowedInSchoolMode: true,
              });
              setNewAppName('');
              setNewAppUrl('');
            }}
            className="mt-4 flex flex-wrap gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-700"
          >
            <input
              type="text"
              value={newAppName}
              onChange={(e) => setNewAppName(e.target.value)}
              placeholder="Neue Lern-App …"
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <input
              type="url"
              value={newAppUrl}
              onChange={(e) => setNewAppUrl(e.target.value)}
              placeholder="https://…"
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hinzufügen</span>
            </button>
          </form>
        </section>
      </div>

      {/* Intro Style, Custom Video, PIN & Backups */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="liquid-glass space-y-4 rounded-3xl p-6 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Intro, Tutorial &amp; PIN-Sicherheit
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onChangeIntroStyle('hauptschule')}
              className={`rounded-2xl border p-3 text-left text-xs transition ${
                introStyle === 'hauptschule'
                  ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/30'
                  : 'border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900'
              }`}
            >
              <p className="font-bold text-zinc-900 dark:text-zinc-100">
                Eingangsszene
              </p>
              <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                Animierte Ankunft an der Schule
              </p>
            </button>
            <button
              type="button"
              onClick={() => onChangeIntroStyle('comic3panel')}
              className={`rounded-2xl border p-3 text-left text-xs transition ${
                introStyle === 'comic3panel'
                  ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/30'
                  : 'border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900'
              }`}
            >
              <p className="font-bold text-zinc-900 dark:text-zinc-100">Kamerafahrt / Video</p>
              <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                Animierte Sequenz oder eigenes Video
              </p>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onReplayIntro}
              className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              Intro jetzt abspielen
            </button>
            <button
              type="button"
              onClick={onReplayTutorial}
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              Team-Tutorial wiederholen
            </button>
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                await onUploadIntroVideo(file);
                setStatusNotice(`Eigenes Intro-Video „${file.name}“ gespeichert.`);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              Eigenes Video
            </button>
            <button
              type="button"
              onClick={async () => {
                await onResetIntroVideo();
                setStatusNotice('Standard-Comic-Intro wiederhergestellt.');
              }}
              className="rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-500 hover:text-red-600"
            >
              Video Reset
            </button>
          </div>

          {(onToggleBootMode || onRebootBootMode) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-3.5 dark:border-zinc-700 dark:bg-zinc-800/60">
              <div className="flex min-w-0 items-center gap-2.5">
                <Tablet className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    100%-Tablet-Bootmodus &amp; Start-Übernahme
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {tabletBootSetup?.tabletStartEnabled || pwaInstall?.isInstalled
                      ? 'Als Tablet-Start verknüpft · Boot-Rechte & Vollbild bereit'
                      : 'Startet automatisch mit Boot-Check, Rechten & Tablet-Start-Einrichtung'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {pwaInstall && !pwaInstall.isInstalled && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await pwaInstall.install();
                      if (res === 'accepted' || res === 'native-android') {
                        setStatusNotice('Skoolz OS als Tablet-Startbildschirm verknüpft.');
                      } else if (res === 'ios-guide') {
                        setStatusNotice('Im iPad-Safari „Teilen → Zum Home-Bildschirm“ antippen.');
                      } else {
                        setStatusNotice(
                          'Im Tablet-Browser Menü „App installieren / Zum Startbildschirm“ nutzen oder Android APK als Start-Launcher setzen.'
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-teal-800"
                  >
                    <Home className="h-3 w-3" aria-hidden="true" />
                    <span>Als Start einfügen</span>
                  </button>
                )}
                {onToggleBootMode && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bootModeEnabled}
                    onClick={onToggleBootMode}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                      bootModeEnabled
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {bootModeEnabled ? 'Autostart AN' : 'Autostart AUS'}
                  </button>
                )}
                {onRebootBootMode && (
                  <button
                    type="button"
                    onClick={onRebootBootMode}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-800 dark:bg-zinc-700"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Boot &amp; Rechte</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSavePin}
            className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-700"
          >
            <KeyRound className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Neue 6-stellige PIN"
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold font-mono-tabular text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-zinc-700"
            >
              PIN ändern
            </button>
          </form>
          {pinSavedMsg && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {pinSavedMsg}
            </p>
          )}
        </section>

        {/* Backup & Android APK Builder Info */}
        <section className="liquid-glass space-y-4 rounded-3xl p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Android APK &amp; Backup-Verwaltung
              </h2>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
            <div className="flex items-start gap-3">
              <Smartphone
                className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Android APK-Status &amp; Multi-Modul Export (:app · :phoneApp · :wear)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Führe den Live-Buildcheck aus und lade das komplette, sauber sortierte Android-Gradle-Projekt als ZIP (inkl. bereinigter 0%-Dunkelblau-`Theme.kt`, Tablet-, Handy- &amp; Watch-Modulen) für die sofortige `.apk`-Erstellung herunter.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleRunAndroidCheck}
                    disabled={checkingAndroid}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${checkingAndroid ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{checkingAndroid ? 'Prüfe System …' : 'APK Build-Check ausführen'}</span>
                  </button>

                  <a
                    href="/api/android/export-bundle"
                    download="Skoolz-OS-Android-Projekt.zip"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-700/30 bg-teal-50/70 px-3.5 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-300"
                  >
                    <FolderArchive className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Android-Projekt (.zip) für APK laden</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleDownloadThemePatch}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Theme.kt</span>
                  </button>
                </div>
              </div>
            </div>

            {androidStatus && (
              <div className="mt-3 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-800">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-900">
                    <p className="text-[10px] text-zinc-500">Web dist/</p>
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">
                      {androidStatus.webDistBuilt ? 'Gebaut ✓' : 'Ausstehend'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-900">
                    <p className="text-[10px] text-zinc-500">Gradle-Dateien</p>
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">
                      {androidStatus.bundledFilesReady}/{androidStatus.bundledFilesTotal} bereit ✓
                    </p>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-900">
                    <p className="text-[10px] text-zinc-500">Java / JDK</p>
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">
                      {androidStatus.javaInstalled ? 'Installiert ✓' : 'Nicht im Container'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-900">
                    <p className="text-[10px] text-zinc-500">Android SDK</p>
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">
                      {androidStatus.androidSdkPath ? 'Verfügbar ✓' : 'Lokal / Studio nötig'}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {androidStatus.summary}
                </p>
              </div>
            )}

            {showApkGuide && (
              <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                <div className="flex items-center gap-1.5 font-bold">
                  <Terminal className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  <span>APK-Build ausführen (im entpackten Projekt-Ordner / Android Studio):</span>
                </div>
                <pre className="mt-1.5 overflow-x-auto rounded-lg bg-zinc-900 p-2.5 text-[11px] text-zinc-100 font-mono-tabular">
                  {`./gradlew :app:assembleDebug :phoneApp:assembleDebug :wear:assembleDebug\n# Tablet APK: app/build/outputs/apk/debug/app-debug.apk\n# Handy APK:  phoneApp/build/outputs/apk/debug/phoneApp-debug.apk\n# Watch APK:  wear/build/outputs/apk/debug/wear-debug.apk`}
                </pre>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-700">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <Download className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              <span>JSON-Backup sichern</span>
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    onImportBackup(reader.result);
                    setStatusNotice('Backup erfolgreich eingespielt.');
                  }
                };
                reader.readAsText(file);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <Upload className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              <span>Backup wiederherstellen</span>
            </button>
            {onResetAllData &&
              (resetConfirm ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setResetConfirm(false);
                      setStatusNotice('Demo-Daten wurden sauber zurückgesetzt.');
                    }}
                    className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                  >
                    Wirklich zurücksetzen?
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetConfirm(false)}
                    className="rounded-xl border border-zinc-200 px-2.5 py-2 text-xs font-semibold text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    Abbrechen
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setResetConfirm(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Demo zurücksetzen</span>
                </button>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
};
