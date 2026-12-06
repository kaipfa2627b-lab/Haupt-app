import React, { useMemo, useState } from 'react';
import { Check, Monitor, Palette, Smartphone, Watch } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CROSS_DEVICE_THEMES, type CrossDeviceTheme } from '../data/themes';
import type { CrossDeviceThemeId } from '../types/os';

interface DesignShowcaseViewProps {
  activeThemeId: CrossDeviceThemeId;
  onSelectTheme: (id: CrossDeviceThemeId) => void;
  onOpenCompanion: () => void;
}

const MiniTrioPreview: React.FC<{ theme: CrossDeviceTheme; compact?: boolean }> = ({
  theme,
  compact = false,
}) => {
  return (
    <div
      className={`relative flex items-end justify-center gap-3 overflow-hidden rounded-2xl border ${
        compact ? 'h-48 px-4 py-4' : 'h-64 px-6 py-6'
      }`}
      style={{
        backgroundColor: theme.canvasHex,
        borderColor: theme.borderHex,
      }}
    >
      {/* 1. Tablet Frame */}
      <div
        className={`flex flex-col overflow-hidden rounded-xl border-[3px] shadow-md ${
          compact ? 'h-36 w-[56%]' : 'h-48 w-[54%]'
        }`}
        style={{
          borderColor: theme.bezelHex,
          backgroundColor: theme.canvasHex,
          color: theme.textHex,
        }}
      >
        <div
          className="flex items-center justify-between border-b px-2.5 py-1.5"
          style={{
            backgroundColor: theme.surfaceHex,
            borderColor: theme.borderHex,
          }}
        >
          <span className="text-[9px] font-extrabold tracking-tight">Skoolz OS</span>
          <span
            className="h-2 w-7 rounded-sm"
            style={{ backgroundColor: theme.accentHex }}
          />
        </div>
        <div className="grid flex-1 grid-cols-3 gap-1.5 p-2">
          <div
            className="col-span-2 flex flex-col justify-between rounded-lg border p-2"
            style={{
              backgroundColor: theme.surfaceHex,
              borderColor: theme.borderHex,
            }}
          >
            <div>
              <div
                className="h-1.5 w-10 rounded-sm"
                style={{ backgroundColor: theme.accentHex }}
              />
              <div
                className="mt-1.5 h-2 w-3/4 rounded-sm opacity-80"
                style={{ backgroundColor: theme.textHex }}
              />
              <div
                className="mt-1 h-1.5 w-1/2 rounded-sm opacity-35"
                style={{ backgroundColor: theme.textMutedHex }}
              />
            </div>
            <div className="flex gap-1">
              <span
                className="h-3.5 w-11 rounded-md"
                style={{ backgroundColor: theme.accentHex }}
              />
              <span
                className="h-3.5 w-8 rounded-md border"
                style={{
                  backgroundColor: theme.surfaceMutedHex,
                  borderColor: theme.borderHex,
                }}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <div
              className="flex-1 rounded-lg border p-1.5"
              style={{
                backgroundColor: theme.surfaceHex,
                borderColor: theme.borderHex,
              }}
            >
              <div
                className="h-1.5 w-5 rounded-sm"
                style={{ backgroundColor: theme.accentHex }}
              />
              <div
                className="mt-1.5 h-1.5 w-full rounded-sm opacity-35"
                style={{ backgroundColor: theme.textMutedHex }}
              />
            </div>
            <div
              className="flex-1 rounded-lg border p-1.5"
              style={{
                backgroundColor: theme.surfaceHex,
                borderColor: theme.borderHex,
              }}
            >
              <div
                className="h-1.5 w-6 rounded-sm opacity-60"
                style={{ backgroundColor: theme.textHex }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Smartphone Companion Frame */}
      <div
        className={`flex flex-col overflow-hidden rounded-2xl border-[3px] shadow-lg ${
          compact ? 'h-32 w-16' : 'h-44 w-22'
        }`}
        style={{
          borderColor: theme.bezelHex,
          backgroundColor: theme.canvasHex,
          color: theme.textHex,
        }}
      >
        <div
          className="px-1.5 py-1.5 text-[7px] font-bold"
          style={{
            backgroundColor: theme.accentHex,
            color: theme.accentOnHex,
          }}
        >
          Phone
        </div>
        <div className="flex-1 space-y-1 p-1.5">
          <div
            className="h-8 rounded-md border p-1"
            style={{
              backgroundColor: theme.surfaceHex,
              borderColor: theme.borderHex,
            }}
          >
            <div
              className="h-1 w-6 rounded-sm"
              style={{ backgroundColor: theme.accentHex }}
            />
            <div
              className="mt-1 h-1 w-9 rounded-sm opacity-35"
              style={{ backgroundColor: theme.textMutedHex }}
            />
          </div>
          <div
            className="h-3.5 rounded-md"
            style={{ backgroundColor: theme.accentHex }}
          />
        </div>
      </div>

      {/* 3. Smartwatch Companion Frame */}
      <div
        className={`flex shrink-0 flex-col items-center justify-between rounded-full border-[4px] shadow-lg ${
          compact ? 'h-20 w-20 p-2' : 'h-28 w-28 p-3'
        }`}
        style={{
          borderColor: theme.bezelHex,
          backgroundColor: theme.watchFaceHex,
          color: '#F4F4F5',
        }}
      >
        <span className="text-[7px] opacity-75 font-mono-tabular">10:42</span>
        <div className="text-center">
          <div
            className="mx-auto h-1.5 w-7 rounded-sm"
            style={{ backgroundColor: theme.accentHex }}
          />
          <p className="mt-1 text-[8px] font-bold leading-none">CE 02</p>
        </div>
        <span
          className="h-2.5 w-9 rounded-full"
          style={{ backgroundColor: theme.accentHex }}
        />
      </div>
    </div>
  );
};

export const DesignShowcaseView: React.FC<DesignShowcaseViewProps> = ({
  activeThemeId,
  onSelectTheme,
  onOpenCompanion,
}) => {
  const [filter, setFilter] = useState<'all' | 'light' | 'dark'>('all');

  const activeTheme = useMemo(
    () => CROSS_DEVICE_THEMES.find((t) => t.id === activeThemeId) ?? CROSS_DEVICE_THEMES[0],
    [activeThemeId]
  );

  const visibleThemes = useMemo(() => {
    if (filter === 'all') return CROSS_DEVICE_THEMES;
    return CROSS_DEVICE_THEMES.filter((t) => t.mode === filter);
  }, [filter]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-6 sm:px-6">
      {/* Header + Filter Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Einheitliches System-Design · Tablet, Handy &amp; Smartwatch synchron · 0% Dunkelblau
          </p>
          <h1
            className="mt-1 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100"
            style={{ textWrap: 'balance' }}
          >
            10 Vorschläge für alle drei Geräte im selben Look
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
            Jedes Design färbt Tablet-Workspace, Handy-Begleiter und Galaxy Watch gleichzeitig um. Wähle ein Design aus, um es sofort live auf allen Geräten zu übernehmen.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-900">
          {(
            [
              { id: 'all', label: 'Alle (10)' },
              { id: 'light', label: 'Helle Tages-Designs (6)' },
              { id: 'dark', label: 'Neutral Dunkel (4)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-teal-700 text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active 3-Device Hero Showcase */}
      <section className="liquid-glass rounded-3xl p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTheme.id}
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.24 }}
            className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12"
          >
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Palette className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>Aktives Einheits-Design</span>
              <span aria-hidden="true">·</span>
              <span>{activeTheme.mode === 'light' ? 'Hellmodus' : 'Neutral Dunkelmodus'}</span>
            </div>

            <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl dark:text-zinc-100">
              {activeTheme.number}. {activeTheme.name}
            </h2>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {activeTheme.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-zinc-600 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Monitor className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Tablet OS</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Smartphone className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Handy-App</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Watch className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Smartwatch</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="flex items-center gap-2">
                {activeTheme.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="h-6 w-6 rounded-md border border-zinc-300 dark:border-zinc-600"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
              <span className="text-xs text-zinc-500 font-mono-tabular dark:text-zinc-400">
                {activeTheme.swatches.join(' · ')}
              </span>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenCompanion}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
              >
                <span>Live auf Handy &amp; Watch ansehen</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <MiniTrioPreview theme={activeTheme} />
          </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Grid of all 10 Unified Cross-Device Designs */}
      <section className="perspective-stage grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleThemes.map((theme) => {
          const isActive = theme.id === activeThemeId;
          return (
            <motion.article
              key={theme.id}
              whileHover={{ y: -4, scale: 1.01 }}
              transition={{ duration: 0.18 }}
              className={`liquid-glass flex flex-col justify-between rounded-3xl p-5 transition ${
                isActive ? 'ring-2 ring-teal-700 dark:ring-teal-400' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span>{theme.mode === 'light' ? 'Hell' : 'Neutral Dunkel'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Tablet + Handy + Uhr</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{theme.accentHex}</span>
                    </div>
                    <h3 className="mt-1 text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                      {theme.number}. {theme.name}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 pt-1">
                    {theme.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-4 w-4 rounded-sm border border-zinc-300 dark:border-zinc-600"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{theme.subtitle}</p>

                <div className="mt-4">
                  <MiniTrioPreview theme={theme} compact />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-200/80 pt-3.5 dark:border-zinc-800">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isActive ? 'Aktuell auf allen 3 Geräten aktiv' : 'Einheits-Look ohne Dunkelblau'}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-emerald-700 text-white'
                      : 'bg-teal-700 text-white hover:bg-teal-800'
                  }`}
                >
                  {isActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{isActive ? 'Aktiv' : 'Auf alle 3 Geräte anwenden'}</span>
                </button>
              </div>
            </motion.article>
          );
        })}
      </section>
    </div>
  );
};
