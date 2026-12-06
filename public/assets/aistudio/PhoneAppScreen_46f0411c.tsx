import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Camera,
  CheckCircle2,
  Cloud,
  FileDown,
  Folder,
  FolderPlus,
  LogOut,
  RefreshCw,
  ScanLine,
  Smartphone,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { AuthUser, OsFileItem, PairedDeviceInfo, Subject } from '../types/os';

interface PhoneAppScreenProps {
  currentUser: AuthUser;
  schoolMode: boolean;
  phoneDevice: PairedDeviceInfo;
  subjects: Subject[];
  files: OsFileItem[];
  onSignOut: () => void;
  onAddFile: (file: OsFileItem) => void;
  onDeleteFile: (id: string) => void;
  onAddSubject: (name: string, color: string) => void;
  onOpenBluetooth: () => void;
}

export const PhoneAppScreen: React.FC<PhoneAppScreenProps> = ({
  currentUser,
  schoolMode,
  phoneDevice,
  subjects,
  files,
  onSignOut,
  onAddFile,
  onDeleteFile,
  onAddSubject,
  onOpenBluetooth,
}) => {
  const [phoneTab, setPhoneTab] = useState<'scan' | 'files' | 'sync'>('scan');
  const [scanTitle, setScanTitle] = useState('');
  const [scanSubject, setScanSubject] = useState(subjects[0]?.name ?? 'Pflegefachassistenz');
  const [scanText, setScanText] = useState('');
  const [scanImagePreview, setScanImagePreview] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'folder'>('newest');
  const [newFolderName, setNewFolderName] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState('Gerade eben · Cloud & Tablet verbunden');
  const [statusMsg, setStatusMsg] = useState('');

  const sortedFiles = useMemo(() => {
    const copy = [...files];
    if (sortBy === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name, 'de'));
    } else if (sortBy === 'folder') {
      copy.sort((a, b) => a.folder.localeCompare(b.folder, 'de'));
    }
    return copy;
  }, [files, sortBy]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!scanTitle) {
      setScanTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScanImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAsPdf = () => {
    const title = scanTitle.trim() || `Scan_${new Date().toLocaleDateString('de-DE')}`;
    const safeName = `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    const newItem: OsFileItem = {
      id: `scan_${Date.now()}`,
      name: safeName,
      folder: `SchulOrdner/${scanSubject}`,
      mimeType: 'application/pdf',
      sizeLabel: scanImagePreview ? '420 KB (PDF)' : '18 KB (PDF)',
      content:
        scanText.trim() ||
        `Gescanntes Dokument "${title}" im Fach ${scanSubject}. Bereit für Tablet & Cloud-Sync.`,
      updatedAt: 'Gerade eben',
    };
    onAddFile(newItem);

    // Also generate a real downloadable minimal PDF file for the user
    const pdfLines = [
      '%PDF-1.4',
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
      '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
      `4 0 obj << /Length ${65 + title.length + scanSubject.length} >> stream\nBT /F1 18 Tf 50 770 Td (SchulOrdnerAI Phone Scan: ${title.replace(/[()]/g, '')}) Tj 0 -30 Td /F1 12 Tf (Fach: ${scanSubject.replace(/[()]/g, '')}) Tj ET\nendstream endobj`,
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
      'xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000400 00000 n \ntrailer << /Size 6 /Root 1 0 R >>\nstartxref\n470\n%%EOF',
    ].join('\n');

    const blob = new Blob([pdfLines], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.click();
    URL.revokeObjectURL(url);

    setStatusMsg(`"${safeName}" gespeichert & an Tablet synchronisiert.`);
    setScanTitle('');
    setScanText('');
    setScanImagePreview(null);
  };

  const triggerSync = () => {
    setSyncing(true);
    window.setTimeout(() => {
      setSyncing(false);
      setLastSynced(
        `Synchronisiert um ${new Date().toLocaleTimeString('de-DE', {
          hour: '2-digit',
          minute: '2-digit',
        })} Uhr`
      );
      setStatusMsg('Alle Scans, Ordner und Schulstatus mit Tablet & Uhr abgeglichen.');
    }, 600);
  };

  return (
    <div className="flex h-full flex-col items-center justify-center overflow-y-auto bg-[#F6F9FC] p-4">
      <div className="mb-3 flex items-center gap-2 text-[#1565A0]">
        <Smartphone className="h-5 w-5" />
        <span className="text-xs font-bold tracking-wide">
          SchulOrdner AI Phone · Begleit-App
        </span>
      </div>

      {/* Realistic Phone Frame */}
      <div className="flex h-[620px] w-full max-w-[380px] flex-col overflow-hidden rounded-[38px] border-[8px] border-[#0F1E2E] bg-[#F6F9FC] shadow-2xl">
        {/* Phone Status Bar */}
        <div className="flex items-center justify-between bg-[#1565A0] px-5 py-3 text-white">
          <div>
            <div className="text-xs font-bold tracking-tight">SchulOrdner Phone</div>
            <div className="text-[10px] text-white/80">
              {currentUser.email ? `Konto: ${currentUser.email}` : 'Nicht angemeldet'}
            </div>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              schoolMode ? 'bg-[#16A34A] text-white' : 'bg-white/20 text-white'
            }`}
          >
            {schoolMode ? 'Schulmodus EIN' : 'Normal'}
          </span>
        </div>

        {/* Phone Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <button
            type="button"
            onClick={onOpenBluetooth}
            className={`mb-3 flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[11px] font-bold transition ${
              phoneDevice.connected
                ? 'border-[#16A34A]/35 bg-[#DCFCE7] text-[#166534]'
                : 'border-[#E4ECF5] bg-white text-[#1565A0] hover:bg-[#EDF5FC]'
            }`}
          >
            <span>
              {phoneDevice.connected
                ? `Bluetooth: ${phoneDevice.deviceName} · 1x installiert`
                : 'Per Bluetooth mit Tablet koppeln (1x App-Installation)'}
            </span>
            <span className="underline">{phoneDevice.connected ? 'Sync' : 'Verbinden'}</span>
          </button>

          {statusMsg && (
            <div className="mb-3 rounded-xl border border-[#16A34A]/30 bg-[#DCFCE7] px-3 py-2 text-[11px] font-semibold text-[#166534]">
              {statusMsg}
            </div>
          )}

          {phoneTab === 'scan' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#E4ECF5] bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-[#1565A0]">
                  <ScanLine className="h-5 w-5" />
                  <h3 className="text-sm font-bold text-[#0F1E2E]">Dokument scannen &amp; PDF</h3>
                </div>
                <p className="mb-3 text-[11px] text-[#64748B]">
                  Arbeitsblatt abfotografieren oder Text erfassen und direkt als PDF im Schulordner
                  speichern.
                </p>

                <label className="mb-3 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#1565A0]/35 bg-[#F6F9FC] p-4 text-center transition hover:bg-[#EDF5FC]">
                  <Camera className="h-6 w-6 text-[#1565A0]" />
                  <span className="text-xs font-bold text-[#1565A0]">
                    Foto / Scan auswählen
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                </label>

                {scanImagePreview && (
                  <img
                    src={scanImagePreview}
                    alt="Scan Vorschau"
                    className="mb-3 h-28 w-full rounded-xl object-cover ring-1 ring-[#E4ECF5]"
                  />
                )}

                <div className="space-y-2">
                  <input
                    value={scanTitle}
                    onChange={(e) => setScanTitle(e.target.value)}
                    placeholder="Dokumentname (z. B. Arbeitsblatt_Atmung)"
                    className="w-full rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3 py-2 text-xs text-[#0F1E2E] outline-none focus:border-[#1565A0]"
                  />
                  <select
                    value={scanSubject}
                    onChange={(e) => setScanSubject(e.target.value)}
                    className="w-full rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3 py-2 text-xs font-semibold text-[#0F1E2E] outline-none"
                  >
                    {subjects.map((s) => (
                      <option key={s.name} value={s.name}>
                        Ordner: {s.name}
                      </option>
                    ))}
                  </select>
                  <textarea
                    value={scanText}
                    onChange={(e) => setScanText(e.target.value)}
                    rows={3}
                    placeholder="Erkannter Text / Notiz zum Scan …"
                    className="w-full rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] p-2.5 text-xs text-[#0F1E2E] outline-none focus:border-[#1565A0]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAsPdf}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1565A0] py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#115385]"
                  >
                    <FileDown className="h-4 w-4" />
                    Als PDF speichern &amp; synchronisieren
                  </button>
                </div>
              </div>
            </div>
          )}

          {phoneTab === 'files' && (
            <div className="space-y-3">
              {/* Ordner anlegen */}
              <div className="rounded-2xl border border-[#E4ECF5] bg-white p-3.5 shadow-sm">
                <div className="mb-2 text-xs font-bold text-[#0F1E2E]">Schulordner verwalten</div>
                <div className="flex gap-2">
                  <input
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Neuer Ordner / Fach …"
                    className="flex-1 rounded-xl border border-[#E4ECF5] bg-[#F6F9FC] px-3 py-1.5 text-xs text-[#0F1E2E] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFolderName.trim()) return;
                      onAddSubject(newFolderName.trim(), '#1565A0');
                      setStatusMsg(`Ordner "${newFolderName.trim()}" erstellt.`);
                      setNewFolderName('');
                    }}
                    className="flex items-center gap-1 rounded-xl bg-[#1565A0] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    Neu
                  </button>
                </div>
              </div>

              {/* Dateien sortieren */}
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-[#0F1E2E]">
                  Dateien ({sortedFiles.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <ArrowUpDown className="h-3.5 w-3.5 text-[#1565A0]" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'newest' | 'name' | 'folder')}
                    className="rounded-lg border border-[#E4ECF5] bg-white px-2 py-1 text-[11px] font-semibold text-[#0F1E2E] outline-none"
                  >
                    <option value="newest">Neueste zuerst</option>
                    <option value="name">Name (A–Z)</option>
                    <option value="folder">Nach Ordner</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                {sortedFiles.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-xl border border-[#E4ECF5] bg-white p-3 shadow-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Folder className="h-4 w-4 shrink-0 text-[#1565A0]" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#0F1E2E]">{f.name}</div>
                        <div className="truncate text-[10px] text-[#64748B]">
                          {f.folder} · {f.sizeLabel}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteFile(f.id)}
                      className="rounded-lg p-1 text-[#64748B] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {phoneTab === 'sync' && (
            <div className="space-y-3">
              {/* Cloud & Geräte Sync */}
              <div className="rounded-2xl border border-[#E4ECF5] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-5 w-5 text-[#1565A0]" />
                    <div>
                      <div className="text-xs font-bold text-[#0F1E2E]">
                        Cloud &amp; Geräte-Sync
                      </div>
                      <div className="text-[10px] text-[#64748B]">{lastSynced}</div>
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                </div>
                <button
                  type="button"
                  onClick={triggerSync}
                  disabled={syncing}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#EDF5FC] py-2 text-xs font-bold text-[#0F1E2E] hover:bg-[#dcebfa]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Synchronisiere …' : 'Jetzt mit Tablet & Uhr abgleichen'}
                </button>
              </div>

              {/* Persönlicher Space / Konto */}
              <div className="rounded-2xl border border-[#E4ECF5] bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#1565A0]" />
                  <h4 className="text-xs font-bold text-[#0F1E2E]">Persönlicher Space</h4>
                </div>
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-[#DCFCE7] px-3 py-2 text-xs text-[#166534]">
                    <div className="font-bold">{currentUser.displayName}</div>
                    <div className="text-[11px]">{currentUser.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DC2626]/30 py-2 text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Abmelden / Space wechseln
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Phone Bottom Navigation */}
        <div className="grid grid-cols-3 border-t border-[#E4ECF5] bg-white py-2">
          {[
            { id: 'scan' as const, label: 'Scannen', icon: ScanLine },
            { id: 'files' as const, label: 'Ordner', icon: Folder },
            { id: 'sync' as const, label: 'Konto & Sync', icon: Cloud },
          ].map((item) => {
            const Icon = item.icon;
            const active = phoneTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPhoneTab(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold ${
                  active ? 'text-[#1565A0]' : 'text-[#64748B]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
