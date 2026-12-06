import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Bluetooth,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudUpload,
  Download,
  Fingerprint,
  FolderOpen,
  Globe,
  Lock,
  Music,
  Plane,
  Plus,
  RotateCcw,
  ScanFace,
  Smartphone,
  Sparkles,
  Trash2,
  Watch,
  WifiOff,
} from 'lucide-react';
import type {
  OsApp,
  OsFileItem,
  OsFunction,
  OsNotification,
  PairedDeviceInfo,
  SchoolTask,
  StudyCard,
} from '../types/os';

interface MiniAppProps {
  app: OsApp;
  schoolMode: boolean;
  functions: OsFunction[];
  files: OsFileItem[];
  onAddFile: (file: OsFileItem) => void;
  onDeleteFile: (id: string) => void;
  notifications: OsNotification[];
  onClearNotifications: () => void;
  onRequestAdmin: (action: () => void) => void;
  onOpenFreigaben: () => void;
  onResetPin: () => void;
  onResetIntro: () => void;
  onReplayTutorial?: () => void;
  onOpenWorkspace?: () => void;
  biometricCount?: number;
  onSetupBiometric?: () => void;
}

export const MiniAppRenderer: React.FC<MiniAppProps> = ({
  app,
  schoolMode,
  functions,
  files,
  onAddFile,
  onDeleteFile,
  notifications,
  onClearNotifications,
  onRequestAdmin,
  onOpenFreigaben,
  onResetPin,
  onResetIntro,
  onReplayTutorial,
  onOpenWorkspace,
  biometricCount,
  onSetupBiometric,
}) => {
  const isFnEnabled = (id: string) => {
    const fn = functions.find((f) => f.id === id);
    if (!fn) return true;
    return schoolMode ? fn.enabledInSchoolMode : fn.enabledInNormalMode;
  };

  const blockedFn = app.requiredFunctionIds
    .map((id) => functions.find((f) => f.id === id))
    .find((fn) => fn && (schoolMode ? !fn.enabledInSchoolMode : !fn.enabledInNormalMode));

  if (blockedFn) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#DC2626]">
          <Plane className="h-7 w-7" />
        </div>
        <h3 className="text-base font-bold text-[#14263A]">
          {app.title} im Schulmodus gesperrt
        </h3>
        <p className="max-w-sm text-xs leading-relaxed text-[#71849A]">
          Die Funktion <strong className="text-[#14263A]">{blockedFn.name}</strong> ist im
          Schulmodus deaktiviert. Der Administrator kann sie bei Bedarf unter Freigaben aktivieren.
        </p>
        <button
          type="button"
          onClick={() => onRequestAdmin(onOpenFreigaben)}
          className="mt-2 flex items-center gap-2 rounded-xl bg-[#176FA8] px-4 py-2 text-xs font-bold text-white hover:bg-[#125B8C]"
        >
          <Lock className="h-3.5 w-3.5" />
          In Freigaben aktivieren
        </button>
      </div>
    );
  }

  switch (app.kind) {
    case 'calculator':
      return <CalculatorWidget />;
    case 'notes':
      return <QuickNotesWidget />;
    case 'calendar':
      return <CalendarWidget />;
    case 'files':
      return <FileManagerWidget files={files} onAddFile={onAddFile} onDeleteFile={onDeleteFile} />;
    case 'notifications':
      return (
        <NotificationsWidget
          schoolMode={schoolMode}
          notifications={notifications}
          notificationsEnabled={isFnEnabled('fn_notifications')}
          onClear={onClearNotifications}
        />
      );
    case 'browser':
      return <BrowserWidget wifiEnabled={isFnEnabled('fn_wifi')} />;
    case 'camera':
      return <CameraWidget cameraPerm={app.permissions.camera} />;
    case 'music':
      return <MusicWidget />;
    case 'settings':
      return (
        <SettingsWidget
          schoolMode={schoolMode}
          onRequestAdmin={onRequestAdmin}
          onResetPin={onResetPin}
          onResetIntro={onResetIntro}
          onOpenFreigaben={onOpenFreigaben}
          onReplayTutorial={onReplayTutorial}
          onOpenWorkspace={onOpenWorkspace}
          biometricCount={biometricCount}
          onSetupBiometric={onSetupBiometric}
        />
      );
    default:
      return (
        <div className="flex h-full flex-col justify-between p-6">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-bold"
                style={{ backgroundColor: `${app.color}20`, color: app.color }}
              >
                {app.symbol}
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#14263A]">{app.title}</h3>
                <p className="text-xs text-[#71849A]">{app.packageName}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#71849A]">
              {app.description || 'Integrierte OS-Anwendung im SchulOrdner OS.'}
            </p>
            {app.customUrl && (
              <div className="mt-4 rounded-xl border border-[#DCE7F1] bg-white p-3 text-xs text-[#176FA8]">
                Verknüpfte Web-Adresse: <span className="underline">{app.customUrl}</span>
              </div>
            )}
          </div>
          <div className="rounded-xl border border-[#DCE7F1] bg-white p-3 text-[11px] text-[#71849A]">
            Kategorie: <strong className="text-[#14263A]">{app.category}</strong> · Schulmodus:{' '}
            <strong className={app.allowedInSchoolMode ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
              {app.allowedInSchoolMode ? 'Erlaubt' : 'Gesperrt'}
            </strong>
          </div>
        </div>
      );
  }
};

const CalculatorWidget: React.FC = () => {
  const [expr, setExpr] = useState('0');
  const keys = ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+'];

  const handlePress = (key: string) => {
    if (key === 'C') {
      setExpr('0');
      return;
    }
    setExpr((prev) => (prev === '0' && key !== '.' ? key : prev + key));
  };

  const evaluate = () => {
    try {
      const sanitized = expr.replace(/[^0-9+\-*/.()]/g, '');
      if (!sanitized) return;
      const result = Function(`"use strict"; return (${sanitized})`)() as number;
      setExpr(Number.isFinite(result) ? String(Number(result.toFixed(6))) : 'Fehler');
    } catch {
      setExpr('Fehler');
    }
  };

  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="rounded-2xl border border-[#DCE7F1] bg-white p-4 text-right text-2xl font-bold text-[#14263A]">
        {expr}
      </div>
      <div className="grid flex-1 grid-cols-4 gap-2">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => handlePress(k)}
            className="rounded-xl border border-[#DCE7F1] bg-white text-base font-bold text-[#14263A] transition hover:bg-[#DCEEFF]"
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          onClick={evaluate}
          className="col-span-4 rounded-xl bg-[#176FA8] py-3 text-base font-black text-white hover:bg-[#125B8C]"
        >
          =
        </button>
      </div>
    </div>
  );
};

const QuickNotesWidget: React.FC = () => {
  const [text, setText] = useState(() => localStorage.getItem('schulordner_quick_note') || '');
  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#1565A0]">Schnellnotiz</span>
        <span className="text-[11px] text-[#64748B]">Lokal gespeichert</span>
      </div>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          localStorage.setItem('schulordner_quick_note', e.target.value);
        }}
        placeholder="Notizen für den Unterricht festhalten …"
        className="min-h-[220px] flex-1 resize-none rounded-2xl border border-[#DCE7F1] bg-white p-4 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
      />
    </div>
  );
};

const CalendarWidget: React.FC = () => {
  const now = new Date();
  const monthLabel = now.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: startOffset + totalDays }, (_, i) =>
    i < startOffset ? null : i - startOffset + 1
  );

  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold capitalize text-[#14263A]">{monthLabel}</h3>
        <span className="rounded-lg bg-[#DCEEFF] px-2.5 py-1 text-[11px] font-bold text-[#176FA8]">
          Schulkalender
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#71849A]">
        {days.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
        {cells.map((day, idx) => (
          <div
            key={idx}
            className={`flex h-9 items-center justify-center rounded-xl ${
              day === now.getDate()
                ? 'bg-[#176FA8] font-black text-white'
                : day
                  ? 'border border-[#DCE7F1] bg-white text-[#14263A]'
                  : 'bg-transparent'
            }`}
          >
            {day ?? ''}
          </div>
        ))}
      </div>
    </div>
  );
};

export const FileManagerWidget: React.FC<{
  files: OsFileItem[];
  onAddFile: (file: OsFileItem) => void;
  onDeleteFile: (id: string) => void;
}> = ({ files, onAddFile, onDeleteFile }) => {
  const [selectedId, setSelectedId] = useState<string | null>(files[0]?.id ?? null);
  const selected = files.find((f) => f.id === selectedId) ?? files[0] ?? null;

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content =
        typeof reader.result === 'string'
          ? reader.result.slice(0, 8000)
          : `Binärdatei (${file.type || 'unbekannt'})`;
      const item: OsFileItem = {
        id: `f_${Date.now()}`,
        name: file.name,
        folder: 'SchulOrdner/Importiert',
        mimeType: file.type || 'application/octet-stream',
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        content,
        updatedAt: 'Gerade eben',
      };
      onAddFile(item);
      setSelectedId(item.id);
    };
    if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
      reader.readAsText(file);
    } else {
      const item: OsFileItem = {
        id: `f_${Date.now()}`,
        name: file.name,
        folder: 'SchulOrdner/Importiert',
        mimeType: file.type || 'application/pdf',
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        content: `Dokument "${file.name}" lokal im SchulOrdner OS Dateimanager verknüpft.`,
        updatedAt: 'Gerade eben',
      };
      onAddFile(item);
      setSelectedId(item.id);
    }
  };

  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#0F1E2E]">Dateien</h3>
          <p className="text-[11px] text-[#64748B]">Dokumente, Scans &amp; Lernmaterial</p>
        </div>
        <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#176FA8] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#125B8C]">
          <Plus className="h-3.5 w-3.5" />
          Datei hinzufügen
          <input type="file" className="hidden" onChange={handleUpload} />
        </label>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 overflow-y-auto pr-1">
          {files.map((f) => (
            <div
              key={f.id}
              onClick={() => setSelectedId(f.id)}
              className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                selected?.id === f.id
                  ? 'border-[#176FA8] bg-[#DCEEFF]'
                  : 'border-[#DCE7F1] bg-white hover:border-[#176FA8]/50'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FolderOpen className="h-4 w-4 shrink-0 text-[#176FA8]" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#14263A]">{f.name}</div>
                  <div className="truncate text-[10px] text-[#71849A]">
                    {f.folder} · {f.sizeLabel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteFile(f.id);
                }}
                className="rounded-lg p-1 text-[#71849A] hover:text-[#DC2626]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#DCE7F1] bg-white p-4">
          {selected ? (
            <>
              <div className="text-xs font-bold text-[#176FA8]">{selected.name}</div>
              <div className="mb-3 text-[10px] text-[#71849A]">
                {selected.folder} · {selected.updatedAt}
              </div>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#14263A]">
                {selected.content}
              </p>
            </>
          ) : (
            <p className="text-xs text-[#71849A]">Keine Datei ausgewählt.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export const NotificationsWidget: React.FC<{
  schoolMode: boolean;
  notifications: OsNotification[];
  notificationsEnabled: boolean;
  onClear: () => void;
}> = ({ schoolMode, notifications, notificationsEnabled, onClear }) => {
  const shown = schoolMode
    ? notifications.filter((n) => !n.suppressedInSchoolMode)
    : notifications;

  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-[#0F1E2E]">Meldungen</h3>
          <p className="text-[11px] text-[#64748B]">
            {schoolMode && !notificationsEnabled
              ? 'Freizeit-Meldungen im Schulmodus stummgeschaltet.'
              : 'Letzte Meldungen deiner Apps.'}
          </p>
        </div>
        {shown.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-xl border border-[#DCE7F1] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#71849A] hover:text-[#14263A]"
          >
            Alle leeren
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <BellOff className="h-8 w-8 text-[#176FA8]" />
          <p className="text-xs text-[#71849A]">Keine aktiven Benachrichtigungen.</p>
        </div>
      ) : (
        <div className="space-y-2 overflow-y-auto">
          {shown.map((n) => (
            <div key={n.id} className="rounded-2xl border border-[#DCE7F1] bg-white p-3.5">
              <div className="flex items-center justify-between text-[10px] text-[#176FA8]">
                <span className="font-bold">
                  {n.appTitle} · {n.packageName}
                </span>
                <span>{n.timestamp}</span>
              </div>
              <div className="mt-1 text-xs font-bold text-[#14263A]">{n.title}</div>
              <p className="mt-0.5 text-xs text-[#71849A]">{n.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const BrowserWidget: React.FC<{ wifiEnabled: boolean }> = ({ wifiEnabled }) => {
  const [url, setUrl] = useState('https://de.wikipedia.org/wiki/Pflegeprozess');
  if (!wifiEnabled) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <WifiOff className="h-10 w-10 text-[#DC2626]" />
        <h3 className="text-sm font-bold text-[#0F1E2E]">Kein Internet im Schulmodus</h3>
        <p className="text-xs text-[#64748B]">WLAN &amp; Internetzugang ist gesperrt.</p>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="flex items-center gap-2 rounded-xl border border-[#E4ECF5] bg-white px-3 py-2">
        <Globe className="h-4 w-4 text-[#1565A0]" />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="flex-1 bg-transparent text-xs text-[#0F1E2E] outline-none"
        />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-[#E4ECF5] bg-white p-6 text-center">
        <Globe className="h-9 w-9 text-[#1565A0]" />
        <p className="text-sm font-bold text-[#0F1E2E]">Browser bereit</p>
        <p className="max-w-sm text-xs text-[#64748B]">
          Adresse: <span className="text-[#1565A0]">{url}</span>
        </p>
      </div>
    </div>
  );
};

const CameraWidget: React.FC<{ cameraPerm: boolean }> = ({ cameraPerm }) => (
  <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
    <Camera className="h-10 w-10 text-[#1565A0]" />
    <h3 className="text-sm font-bold text-[#0F1E2E]">
      {cameraPerm ? 'Dokumentenscanner bereit' : 'Kamera-Berechtigung gesperrt'}
    </h3>
    <p className="max-w-xs text-xs text-[#64748B]">
      {cameraPerm
        ? 'Arbeitsblätter und Buchseiten können über die Handy-App oder SchulOrdner AI direkt als PDF gespeichert werden.'
        : 'Aktiviere die Kamera-Berechtigung unter Freigaben → Berechtigungen.'}
    </p>
  </div>
);

const MusicWidget: React.FC = () => (
  <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
    <Music className="h-10 w-10 text-[#16A34A]" />
    <h3 className="text-sm font-bold text-[#0F1E2E]">Musik &amp; Fokus-Audio</h3>
    <p className="text-xs text-[#64748B]">Freigegeben außerhalb des gesperrten Schulmodus.</p>
  </div>
);

const SettingsWidget: React.FC<{
  schoolMode: boolean;
  onRequestAdmin: (action: () => void) => void;
  onResetPin: () => void;
  onResetIntro: () => void;
  onOpenFreigaben: () => void;
  onReplayTutorial?: () => void;
  onOpenWorkspace?: () => void;
  biometricCount?: number;
  onSetupBiometric?: () => void;
}> = ({
  schoolMode,
  onRequestAdmin,
  onResetPin,
  onResetIntro,
  onOpenFreigaben,
  onReplayTutorial,
  onOpenWorkspace,
  biometricCount = 0,
  onSetupBiometric,
}) => (
  <div className="space-y-6 p-6">
    <div>
      <h3 className="text-xl font-bold text-[#0F1E2E]">Systemeinstellungen</h3>
      <p className="mt-1 text-xs text-[#64748B]">
        Schulmodus, Biometrie-Login, Administrator-PIN, Tutorial und Projekt-Export.
      </p>
    </div>

    <div className="flex items-center justify-between rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-4 py-3 text-xs">
      <span className="font-medium text-[#64748B]">Aktiver Betriebsmodus</span>
      <span className={`font-bold ${schoolMode ? 'text-[#16A34A]' : 'text-[#1565A0]'}`}>
        {schoolMode ? 'Schulmodus aktiv' : 'Schulfrei (Normalbetrieb)'}
      </span>
    </div>

    <div className="flex flex-wrap gap-2.5">
      <button
        type="button"
        onClick={() => onRequestAdmin(onOpenFreigaben)}
        className="rounded-xl bg-[#1565A0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#115385]"
      >
        Freigaben verwalten
      </button>
      {onSetupBiometric && (
        <button
          type="button"
          onClick={onSetupBiometric}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
            biometricCount > 0
              ? 'border border-[#16A34A]/35 bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7]'
              : 'bg-[#0F1E2E] text-white hover:bg-[#1565A0]'
          }`}
        >
          <ScanFace className="h-3.5 w-3.5" />
          <Fingerprint className="h-3.5 w-3.5" />
          <span>
            {biometricCount > 0
              ? `Biometrie aktiv (${biometricCount}) · Gerät hinzufügen`
              : 'Gesichtserkennung / Fingerabdruck aktivieren'}
          </span>
        </button>
      )}
      <button
        type="button"
        onClick={() => onRequestAdmin(onResetPin)}
        className="flex items-center gap-1.5 rounded-xl border border-[#E4ECF5] bg-white px-4 py-2 text-xs font-semibold text-[#0F1E2E] transition hover:bg-[#F6F9FC]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Admin-PIN ändern
      </button>
      <button
        type="button"
        onClick={onResetIntro}
        className="rounded-xl border border-[#E4ECF5] bg-white px-4 py-2 text-xs font-semibold text-[#64748B] transition hover:text-[#0F1E2E]"
      >
        Intro-Film abspielen
      </button>
      {onReplayTutorial && (
        <button
          type="button"
          onClick={onReplayTutorial}
          className="flex items-center gap-1.5 rounded-xl border border-[#E4ECF5] bg-white px-4 py-2 text-xs font-semibold text-[#1565A0] transition hover:bg-[#EDF5FC]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Tutorial neu starten
        </button>
      )}
      {onOpenWorkspace && (
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="flex items-center gap-1.5 rounded-xl bg-[#1565A0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#115385]"
        >
          <CloudUpload className="h-3.5 w-3.5" />
          Auf Google Drive hochladen
        </button>
      )}
      <a
        href="/SchulOrdnerOS_fertig.zip"
        download="SchulOrdnerOS_fertig.zip"
        className="flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#15803D]"
      >
        <Download className="h-3.5 w-3.5" />
        Web-OS ZIP laden
      </a>
      <a
        href="/SchulOrdnerAI.zip"
        download="SchulOrdnerAI.zip"
        className="flex items-center gap-1.5 rounded-xl border border-[#E4ECF5] bg-white px-4 py-2 text-xs font-semibold text-[#0F1E2E] transition hover:bg-[#F6F9FC]"
      >
        <Download className="h-3.5 w-3.5" />
        Android-Quellpaket ZIP
      </a>
    </div>

    <div className="rounded-xl border border-[#E4ECF5] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#64748B]">
      <div className="mb-1 font-bold text-[#0F1E2E]">Projekt-Pakete &amp; Export</div>
      Das vollständige Web-OS (<code>SchulOrdnerOS_fertig.zip</code>) sowie das
      Android-Studio-Quellpaket (<code>SchulOrdnerAI.zip</code>) lassen sich hier herunterladen
      oder im Bereich <strong>Gmail &amp; Drive</strong> direkt in dein Google Drive sichern. Für
      eine installierbare APK-Datei einfach das Android-Studio-Quellpaket dort kompilieren.
    </div>
  </div>
);

export const WearWatchScreen: React.FC<{
  schoolMode: boolean;
  bluetoothEnabled: boolean;
  watchDevice: PairedDeviceInfo;
  cards: StudyCard[];
  tasks: SchoolTask[];
  notifications: OsNotification[];
  onToggleSchoolMode: () => void;
  onOpenBluetooth: () => void;
}> = ({
  schoolMode,
  bluetoothEnabled,
  watchDevice,
  cards,
  tasks,
  notifications,
  onToggleSchoolMode,
  onOpenBluetooth,
}) => {
  const [watchView, setWatchView] = useState<'status' | 'reminders' | 'cards'>('status');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const safeIdx = cards.length > 0 ? Math.min(index, cards.length - 1) : 0;
  const card = cards[safeIdx];
  const openTasks = tasks.filter((t) => !t.done);
  const visibleNotifs = schoolMode
    ? notifications.filter((n) => !n.suppressedInSchoolMode)
    : notifications;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 overflow-y-auto bg-[#F6F9FC] p-6">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 text-[#1565A0]">
          <Watch className="h-5 w-5" />
          <span className="text-xs font-bold tracking-wide">
            SchulOrdner AI · Wear OS
          </span>
        </div>
        <p className="mt-1 text-xs text-[#64748B]">
          Bluetooth-Kopplung mit 1x Auto-Installation, Schulstatus, Erinnerungen &amp; Lernkarten
        </p>
      </div>

      {/* Bluetooth 1x Auto-Install Status Pill */}
      <button
        type="button"
        onClick={onOpenBluetooth}
        className={`flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold shadow-xs transition ${
          watchDevice.connected
            ? 'border-[#16A34A]/40 bg-[#DCFCE7] text-[#166534]'
            : 'border-[#E4ECF5] bg-white text-[#1565A0] hover:bg-[#EDF5FC]'
        }`}
      >
        <Bluetooth className="h-4 w-4" />
        <span>
          {watchDevice.connected
            ? `${watchDevice.deviceName} verbunden · App 1x installiert`
            : 'Uhr per Bluetooth verbinden (App 1x automatisch installieren)'}
        </span>
      </button>

      {/* Watch View Tabs */}
      <div className="flex gap-2">
        {[
          { id: 'status' as const, label: 'Status & Meldungen' },
          { id: 'reminders' as const, label: `Erinnerungen (${openTasks.length})` },
          { id: 'cards' as const, label: `Lernkarten (${cards.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setWatchView(t.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              watchView === t.id
                ? 'bg-[#1565A0] text-white'
                : 'border border-[#E4ECF5] bg-white text-[#64748B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Round Galaxy Watch Bezel */}
      <div className="flex h-[340px] w-[340px] flex-col items-center justify-between rounded-full border-[10px] border-[#0F1E2E] bg-[#0B1B2E] p-7 text-white shadow-2xl ring-4 ring-[#1565A0]/20">
        <div className="text-center">
          <div className="text-[11px] font-bold tracking-wide text-[#8AD8FF]">
            SchulOrdner OS
          </div>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] text-[#A9B9CC]">
            <Smartphone className="h-3 w-3 text-[#8AD8FF]" />
            <span>
              {!bluetoothEnabled
                ? 'Sync pausiert'
                : watchDevice.connected
                  ? 'Bluetooth aktiv'
                  : 'Nicht gekoppelt'}
            </span>
          </div>
        </div>

        {watchView === 'status' && (
          <div className="flex w-full flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleSchoolMode}
              className={`w-full rounded-full px-4 py-2 text-xs font-bold transition ${
                schoolMode
                  ? 'bg-[#16A34A] text-white'
                  : 'bg-[#1565A0] text-white hover:bg-[#115385]'
              }`}
            >
              {schoolMode ? 'Schulmodus aktiv' : 'Schulfrei · Normal'}
            </button>

            <div className="w-full rounded-2xl bg-white/10 p-3 text-left">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-[#8AD8FF]">
                <Bell className="h-3 w-3" />
                Meldungen ({visibleNotifs.length})
              </div>
              {visibleNotifs.length === 0 ? (
                <p className="text-[11px] text-white/70">Keine Mitteilungen im Schulmodus.</p>
              ) : (
                <p className="line-clamp-2 text-[11px] text-white">
                  <strong>{visibleNotifs[0].appTitle}:</strong> {visibleNotifs[0].title}
                </p>
              )}
            </div>
          </div>
        )}

        {watchView === 'reminders' && (
          <div className="w-full space-y-2 overflow-y-auto px-1">
            {openTasks.length === 0 ? (
              <div className="text-center text-xs text-white/75">Alle Aufgaben erledigt!</div>
            ) : (
              openTasks.slice(0, 2).map((t) => (
                <div key={t.id} className="rounded-2xl bg-white/10 p-2.5 text-left">
                  <div className="flex items-center gap-1 text-[9px] font-bold text-[#8AD8FF]">
                    <Clock className="h-3 w-3" />
                    {t.subject} · {t.dueDate}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-[11px] font-semibold text-white">
                    {t.title}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {watchView === 'cards' && card && (
          <div className="flex w-full flex-col items-center gap-2">
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#8AD8FF]">
              {card.subject} · {safeIdx + 1}/{cards.length}
            </div>
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              className="w-full rounded-2xl bg-white/10 p-3 text-center transition hover:bg-white/15"
            >
              <div className="mb-1 text-[9px] font-extrabold tracking-widest text-[#8AD8FF]">
                {revealed ? 'ANTWORT' : 'FRAGE'}
              </div>
              <p className="line-clamp-3 text-xs font-semibold leading-snug text-white">
                {revealed ? card.back : card.front}
              </p>
            </button>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={safeIdx <= 0}
                onClick={() => {
                  setIndex((i) => Math.max(0, i - 1));
                  setRevealed(false);
                }}
                className="rounded-full bg-white/10 p-1.5 text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={safeIdx >= cards.length - 1}
                onClick={() => {
                  setIndex((i) => Math.min(cards.length - 1, i + 1));
                  setRevealed(false);
                }}
                className="rounded-full bg-white/10 p-1.5 text-white disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="text-[9px] font-semibold text-[#8AD8FF]">
          Wear OS Data Layer · Sync aktiv
        </div>
      </div>
    </div>
  );
};
