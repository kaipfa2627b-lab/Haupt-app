import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Plane,
  Plus,
  Shield,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import type { AppPermissions, OsApp, OsFunction } from '../types/os';

interface FreigabenScreenProps {
  initialTab?: 'apps' | 'functions';
  tabRequestKey?: number;
  schoolMode: boolean;
  apps: OsApp[];
  functions: OsFunction[];
  onRequestAdmin: (action: () => void) => void;
  onSetSchoolMode: (enabled: boolean) => void;
  onToggleAppAllowed: (appId: string) => void;
  onUpdateAppPermissions: (appId: string, permissions: AppPermissions) => void;
  onAddApp: (app: Omit<OsApp, 'id'>) => void;
  onDeleteCustomApp: (appId: string) => void;
  onToggleFunctionInSchoolMode: (fnId: string) => void;
  onAddFunction: (fn: Omit<OsFunction, 'id'>) => void;
  onDeleteCustomFunction: (fnId: string) => void;
}

export const FreigabenScreen: React.FC<FreigabenScreenProps> = ({
  initialTab = 'apps',
  tabRequestKey = 0,
  schoolMode,
  apps,
  functions,
  onRequestAdmin,
  onSetSchoolMode,
  onToggleAppAllowed,
  onUpdateAppPermissions,
  onAddApp,
  onDeleteCustomApp,
  onToggleFunctionInSchoolMode,
  onAddFunction,
  onDeleteCustomFunction,
}) => {
  const [activeTab, setActiveTab] = useState<'apps' | 'functions'>(initialTab);

  useEffect(() => {
    if (tabRequestKey > 0) {
      setActiveTab(initialTab);
    }
  }, [tabRequestKey, initialTab]);
  const [permAppId, setPermAppId] = useState<string | null>(null);
  const [showAddApp, setShowAddApp] = useState(false);
  const [showAddFn, setShowAddFn] = useState(false);

  // Add App form state
  const [newAppTitle, setNewAppTitle] = useState('');
  const [newAppPkg, setNewAppPkg] = useState('');
  const [newAppCategory, setNewAppCategory] = useState<OsApp['category']>('Lernen');
  const [newAppUrl, setNewAppUrl] = useState('');
  const [newAppAllowed, setNewAppAllowed] = useState(true);

  // Add Function form state
  const [newFnName, setNewFnName] = useState('');
  const [newFnDesc, setNewFnDesc] = useState('');
  const [newFnCat, setNewFnCat] = useState<OsFunction['category']>('System');
  const [newFnAllowed, setNewFnAllowed] = useState(true);

  const permApp = apps.find((a) => a.id === permAppId) ?? null;
  const allowedAppsCount = apps.filter((a) => a.allowedInSchoolMode).length;
  const activeFnsInSchool = functions.filter((f) => f.enabledInSchoolMode).length;

  const handleCreateApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppTitle.trim()) return;
    const title = newAppTitle.trim();
    const pkg =
      newAppPkg.trim() ||
      `com.schulordner.custom.${title.toLowerCase().replace(/[^a-z0-9]/g, '') || 'app'}`;
    onRequestAdmin(() => {
      onAddApp({
        title,
        packageName: pkg,
        category: newAppCategory,
        symbol: title.slice(0, 1).toUpperCase(),
        color: '#176FA8',
        kind: 'custom',
        allowedInSchoolMode: newAppAllowed,
        favorite: false,
        requiredFunctionIds: newAppUrl.trim() ? ['fn_wifi'] : [],
        permissions: {
          camera: false,
          microphone: false,
          internet: Boolean(newAppUrl.trim()),
          notifications: false,
          storage: true,
        },
        customUrl: newAppUrl.trim() || undefined,
        description: 'Benutzerdefiniert hinzugefügte App.',
        isCustom: true,
      });
      setNewAppTitle('');
      setNewAppPkg('');
      setNewAppUrl('');
      setShowAddApp(false);
    });
  };

  const handleCreateFunction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFnName.trim()) return;
    onRequestAdmin(() => {
      onAddFunction({
        name: newFnName.trim(),
        description:
          newFnDesc.trim() || 'Einzeln hinzugefügte OS-Funktion (im Schulmodus schaltbar).',
        category: newFnCat,
        enabledInNormalMode: true,
        enabledInSchoolMode: newFnAllowed,
        isCustom: true,
      });
      setNewFnName('');
      setNewFnDesc('');
      setShowAddFn(false);
    });
  };

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col gap-6 overflow-y-auto pr-1">
      <div>
        <h2 className="text-2xl font-bold text-[#0F1E2E]">Schulmodus &amp; Freigaben</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Einzeln festlegen, welche Apps und Funktionen bei Schulbeginn aktiv bleiben.
        </p>
      </div>

      {/* Schulbeginn & Schulfrei */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          disabled={schoolMode}
          onClick={() => onRequestAdmin(() => onSetSchoolMode(true))}
          className={`flex items-center justify-between rounded-2xl border p-5 text-left transition ${
            schoolMode
              ? 'border-[#16A34A]/45 bg-[#F0FDF4] text-[#0F1E2E]'
              : 'border-[#1565A0] bg-[#1565A0] text-white shadow-sm hover:bg-[#115385]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                schoolMode ? 'bg-[#16A34A] text-white' : 'bg-white/15 text-white'
              }`}
            >
              <Plane className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold">Schulbeginn</div>
              <div className={`text-xs ${schoolMode ? 'text-[#166534]' : 'text-white/80'}`}>
                {schoolMode ? 'Schulmodus ist aktiv' : 'Schulmodus aktivieren'}
              </div>
            </div>
          </div>
          <span className={`text-xs font-bold ${schoolMode ? 'text-[#16A34A]' : 'text-white'}`}>
            {schoolMode ? 'Aktiv' : 'Starten →'}
          </span>
        </button>

        <button
          type="button"
          disabled={!schoolMode}
          onClick={() => onRequestAdmin(() => onSetSchoolMode(false))}
          className={`flex items-center justify-between rounded-2xl border p-5 text-left transition ${
            !schoolMode
              ? 'border-[#E4ECF5] bg-white text-[#64748B]'
              : 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#0F1E2E] hover:bg-[#FEE2E2]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                !schoolMode ? 'bg-[#F6F9FC] text-[#1565A0]' : 'bg-[#DC2626] text-white'
              }`}
            >
              <Check className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-[#0F1E2E]">Schulfrei</div>
              <div className="text-xs text-[#64748B]">
                {!schoolMode ? 'Regulärer Betrieb aktiv' : 'Schulmodus beenden'}
              </div>
            </div>
          </div>
          <span className={`text-xs font-bold ${!schoolMode ? 'text-[#64748B]' : 'text-[#DC2626]'}`}>
            {!schoolMode ? 'Normal' : 'Beenden →'}
          </span>
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4ECF5] pb-3">
        <div className="flex items-center gap-1 rounded-xl bg-[#EDF3F9] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('apps')}
            className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === 'apps'
                ? 'bg-white text-[#0F1E2E] shadow-xs'
                : 'text-[#64748B] hover:text-[#0F1E2E]'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Apps ({allowedAppsCount}/{apps.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('functions')}
            className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === 'functions'
                ? 'bg-white text-[#0F1E2E] shadow-xs'
                : 'text-[#64748B] hover:text-[#0F1E2E]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            Funktionen ({activeFnsInSchool}/{functions.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => (activeTab === 'functions' ? setShowAddFn(true) : setShowAddApp(true))}
          className="flex items-center gap-1.5 rounded-xl border border-[#E4ECF5] bg-white px-4 py-2 text-xs font-semibold text-[#1565A0] transition hover:border-[#1565A0]/40 hover:bg-[#F6F9FC]"
        >
          <Plus className="h-3.5 w-3.5" />
          {activeTab === 'functions' ? 'Funktion hinzufügen' : 'App hinzufügen'}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'apps' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => {
            const allowed = app.allowedInSchoolMode;
            return (
              <div
                key={app.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4ECF5] bg-white p-4 shadow-[0_1px_2px_rgba(15,30,46,0.03)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                      style={{ backgroundColor: `${app.color}15`, color: app.color }}
                    >
                      {app.symbol}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#0F1E2E]">{app.title}</div>
                      <div className="truncate text-[11px] text-[#64748B]">{app.category}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRequestAdmin(() => onToggleAppAllowed(app.id))}
                    className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white transition ${
                      allowed
                        ? 'bg-[#16A34A] hover:bg-[#15803D]'
                        : 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    }`}
                  >
                    {allowed ? <Check className="h-3 w-3" /> : <Ban className="h-3 w-3" />}
                    {allowed ? 'Erlaubt' : 'Gesperrt'}
                  </button>
                </div>

                <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-2.5">
                  <button
                    type="button"
                    onClick={() => setPermAppId(app.id)}
                    className="text-[11px] font-semibold text-[#1565A0] hover:underline"
                  >
                    Berechtigungen verwalten
                  </button>
                  {app.isCustom && (
                    <button
                      type="button"
                      onClick={() => onRequestAdmin(() => onDeleteCustomApp(app.id))}
                      className="rounded-lg p-1 text-[#64748B] hover:text-[#DC2626]"
                      title="App entfernen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {functions.map((fn) => {
            const allowed = fn.enabledInSchoolMode;
            return (
              <div
                key={fn.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-[#E4ECF5] bg-white p-4 shadow-[0_1px_2px_rgba(15,30,46,0.03)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="text-sm font-bold text-[#0F1E2E]">{fn.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{fn.category}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{fn.description}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => onRequestAdmin(() => onToggleFunctionInSchoolMode(fn.id))}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold text-white transition ${
                      allowed
                        ? 'bg-[#16A34A] hover:bg-[#15803D]'
                        : 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    }`}
                  >
                    {allowed ? 'Erlaubt' : 'Gesperrt'}
                  </button>
                  {fn.isCustom && (
                    <button
                      type="button"
                      onClick={() => onRequestAdmin(() => onDeleteCustomFunction(fn.id))}
                      className="rounded-lg p-1 text-[#64748B] hover:text-[#DC2626]"
                      title="Eigene Funktion entfernen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Per-App Permissions Modal */}
      {permApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14263A]/45 p-4 backdrop-blur-sm"
          onClick={() => setPermAppId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#DCE7F1] bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#14263A]">
                  Berechtigungen · {permApp.title}
                </h3>
                <p className="text-[11px] text-[#71849A]">{permApp.packageName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPermAppId(null)}
                className="rounded-lg p-1 text-[#71849A] hover:bg-[#F3F7FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  ['camera', 'Kamera'],
                  ['microphone', 'Mikrofon'],
                  ['internet', 'Internet / Netzwerk'],
                  ['notifications', 'Benachrichtigungen'],
                  ['storage', 'Dateien & Speicher'],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl bg-[#F3F7FC] px-4 py-2.5"
                >
                  <span className="text-xs font-bold text-[#14263A]">{label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestAdmin(() =>
                        onUpdateAppPermissions(permApp.id, {
                          ...permApp.permissions,
                          [key]: !permApp.permissions[key],
                        })
                      )
                    }
                    className={`rounded-lg px-3 py-1 text-[11px] font-bold text-white transition ${
                      permApp.permissions[key] ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                    }`}
                  >
                    {permApp.permissions[key] ? 'Erlaubt' : 'Gesperrt'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add App Modal */}
      {showAddApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14263A]/45 p-4 backdrop-blur-sm"
          onClick={() => setShowAddApp(false)}
        >
          <form
            onSubmit={handleCreateApp}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#DCE7F1] bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#14263A]">Neue App hinzufügen</h3>
              <button
                type="button"
                onClick={() => setShowAddApp(false)}
                className="rounded-lg p-1 text-[#71849A] hover:bg-[#F3F7FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#71849A]">App-Name</label>
                <input
                  required
                  value={newAppTitle}
                  onChange={(e) => setNewAppTitle(e.target.value)}
                  placeholder="z. B. Anton, GeoGebra, Wikipedia"
                  className="w-full rounded-xl border border-[#DCE7F1] bg-[#F3F7FC] px-3.5 py-2 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#71849A]">
                  Paketname (optional)
                </label>
                <input
                  value={newAppPkg}
                  onChange={(e) => setNewAppPkg(e.target.value)}
                  placeholder="z. B. com.example.lernapp"
                  className="w-full rounded-xl border border-[#DCE7F1] bg-[#F3F7FC] px-3.5 py-2 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#71849A]">Kategorie</label>
                  <select
                    value={newAppCategory}
                    onChange={(e) => setNewAppCategory(e.target.value as OsApp['category'])}
                    className="w-full rounded-xl border border-[#DCE7F1] bg-[#F3F7FC] px-3 py-2 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
                  >
                    <option value="Lernen">Lernen</option>
                    <option value="Werkzeug">Werkzeug</option>
                    <option value="Kommunikation">Kommunikation</option>
                    <option value="Medien">Medien</option>
                    <option value="System">System</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#71849A]">
                    Web-URL (optional)
                  </label>
                  <input
                    value={newAppUrl}
                    onChange={(e) => setNewAppUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#DCE7F1] bg-[#F3F7FC] px-3 py-2 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2.5 pt-1 text-xs font-bold text-[#14263A]">
                <input
                  type="checkbox"
                  checked={newAppAllowed}
                  onChange={(e) => setNewAppAllowed(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#16A34A]"
                />
                Direkt im Schulmodus erlauben (Grün)
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddApp(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[#71849A] hover:bg-[#F3F7FC]"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#176FA8] px-4 py-2 text-xs font-bold text-white hover:bg-[#125B8C]"
              >
                App hinzufügen
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Function Modal */}
      {showAddFn && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14263A]/45 p-4 backdrop-blur-sm"
          onClick={() => setShowAddFn(false)}
        >
          <form
            onSubmit={handleCreateFunction}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#DCE7F1] bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#14263A]">Einzelne Funktion hinzufügen</h3>
              <button
                type="button"
                onClick={() => setShowAddFn(false)}
                className="rounded-lg p-1 text-[#71849A] hover:bg-[#F3F7FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#71849A]">
                  Funktionsname
                </label>
                <input
                  required
                  value={newFnName}
                  onChange={(e) => setNewFnName(e.target.value)}
                  placeholder="z. B. Bildschirm teilen, Drucken, GPS"
                  className="w-full rounded-xl border border-[#DCE7F1] bg-[#F3F7FC] px-3.5 py-2 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#71849A]">Beschreibung</label>
                <input
                  value={newFnDesc}
                  onChange={(e) => setNewFnDesc(e.target.value)}
                  placeholder="Was steuert diese Funktion?"
                  className="w-full rounded-xl border border-[#DCE7F1] bg-[#F3F7FC] px-3.5 py-2 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#71849A]">Bereich</label>
                <select
                  value={newFnCat}
                  onChange={(e) => setNewFnCat(e.target.value as OsFunction['category'])}
                  className="w-full rounded-xl border border-[#DCE7F1] bg-[#F3F7FC] px-3 py-2 text-sm text-[#14263A] outline-none focus:border-[#176FA8]"
                >
                  <option value="System">System</option>
                  <option value="Konnektivität">Konnektivität</option>
                  <option value="Sensoren">Sensoren</option>
                  <option value="Lernen">Lernen</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 pt-1 text-xs font-bold text-[#14263A]">
                <input
                  type="checkbox"
                  checked={newFnAllowed}
                  onChange={(e) => setNewFnAllowed(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#16A34A]"
                />
                Im Schulmodus direkt erlauben (Grün)
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddFn(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[#71849A] hover:bg-[#F3F7FC]"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#176FA8] px-4 py-2 text-xs font-bold text-white hover:bg-[#125B8C]"
              >
                Funktion hinzufügen
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
