'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  useSettingsStore,
  TARGET_COLORS,
  TARGET_SIZES,
  TargetSize,
  TargetColor,
  DprQuality,
} from '@/stores/useSettingsStore';
import { useGameStore, SCENARIO_LIST } from '@/stores/useGameStore';
import { GAME_PRESETS, GamePreset, convertSensitivity } from '@/utils/sensitivity';
import { HitSoundType, soundEngine } from '@/utils/soundEngine';
import { X, RotateCcw } from 'lucide-react';
import { CrosshairRenderer } from './CrosshairRenderer';

const CROSSHAIR_PRESETS = [
  {
    name: 'Proving Green',
    config: {
      length: 8,
      thickness: 2,
      centerGap: 5,
      outlineOpacity: 0.6,
      centerDot: true,
      centerDotSize: 2,
      color: '#00FF66',
      dynamic: true,
    },
  },
  {
    name: 'Pro Dot',
    config: {
      length: 0,
      thickness: 2,
      centerGap: 0,
      outlineOpacity: 0.8,
      centerDot: true,
      centerDotSize: 3,
      color: '#00F0FF',
      dynamic: false,
    },
  },
  {
    name: 'Valorant Clean',
    config: {
      length: 6,
      thickness: 2,
      centerGap: 3,
      outlineOpacity: 0.5,
      centerDot: false,
      centerDotSize: 2,
      color: '#00FF66',
      dynamic: true,
    },
  },
  {
    name: 'CS2 Precision',
    config: {
      length: 5,
      thickness: 1,
      centerGap: 2,
      outlineOpacity: 0.7,
      centerDot: false,
      centerDotSize: 2,
      color: '#00FF66',
      dynamic: false,
    },
  },
  {
    name: 'Micro White',
    config: {
      length: 4,
      thickness: 1,
      centerGap: 1,
      outlineOpacity: 0.8,
      centerDot: true,
      centerDotSize: 1,
      color: '#FFFFFF',
      dynamic: false,
    },
  },
];

const CROSSHAIR_COLORS = [
  { hex: '#00FF66', label: 'Green' },
  { hex: '#00F0FF', label: 'Cyan' },
  { hex: '#A855F7', label: 'Violet' },
  { hex: '#EF4444', label: 'Red' },
  { hex: '#FACC15', label: 'Yellow' },
  { hex: '#FFFFFF', label: 'White' },
];

type TabId = 'gameplay' | 'crosshair' | 'target' | 'audio' | 'graphics';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'gameplay', label: 'Gameplay' },
  { id: 'crosshair', label: 'Crosshair' },
  { id: 'target', label: 'Targets & Theme' },
  { id: 'audio', label: 'Audio' },
  { id: 'graphics', label: 'Graphics' },
];

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabId>('gameplay');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    gameplay: null,
    crosshair: null,
    target: null,
    audio: null,
    graphics: null,
  });

  const {
    gamePreset,
    sensitivity,
    setGamePreset,
    setSensitivity,
    crosshair,
    setCrosshair,
    targetSize,
    targetColor,
    setTargetSize,
    setTargetColor,
    hitSound,
    masterVolume,
    setHitSound,
    setMasterVolume,
    dprQuality,
    setDprQuality,
    tacticalMode,
    setTacticalMode,
    theme,
    setTheme,
  } = useSettingsStore();

  const { status, scenario, setScenario, sessionDuration, setSessionDuration, restartGame, startCountdown } = useGameStore();

  // Manage modal focus restoration & simple focus trap on open/close
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusFirst = () => {
      const firstBtn = tabRefs.current[activeTab] || dialog.querySelector<HTMLElement>('button, input, select');
      firstBtn?.focus();
    };
    const raf = requestAnimationFrame(focusFirst);

    const handleTabTrap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const focusable = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    dialog.addEventListener('keydown', handleTabTrap);

    return () => {
      cancelAnimationFrame(raf);
      dialog.removeEventListener('keydown', handleTabTrap);
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight' ? (idx + 1) % TABS.length : (idx - 1 + TABS.length) % TABS.length;
    const nextTab = TABS[nextIdx].id;
    setActiveTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 select-none pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        style={{ boxShadow: 'var(--modal-shadow)' }}
        className="relative w-full max-w-3xl bg-[var(--surface-base)] border border-[var(--border-control)] rounded-lg flex flex-col max-h-[92dvh] overflow-hidden text-[var(--text-primary)] pointer-events-auto"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Range Settings
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Configure scenario, sensitivity, crosshair, and display quality
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md border border-transparent hover:border-[var(--border-control)] hover:bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Accessible Tab Navigation */}
        <div
          role="tablist"
          aria-label="Settings categories"
          className="shrink-0 flex overflow-x-auto overflow-y-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 sm:px-5 gap-1"
        >
          {TABS.map((tab, idx) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={active}
                aria-controls={`panel-${tab.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`min-h-[44px] px-3.5 sm:px-4 py-2.5 border-b-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-100 ${
                  active
                    ? 'border-[var(--accent-text)] text-[var(--accent-text)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Contents */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          {/* TAB 1: GAMEPLAY */}
          {activeTab === 'gameplay' && (
            <div
              role="tabpanel"
              id="panel-gameplay"
              aria-labelledby="tab-gameplay"
              className="space-y-6 divide-y divide-[var(--border-subtle)]"
            >
              {/* Scenario Selection */}
              <section>
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
                  Training Scenario
                </h3>
                <p className="text-xs text-[var(--text-muted)] mb-3">
                  Choose the drill you want to practice. Switching resets the current run.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SCENARIO_LIST.map((sc) => {
                    const isSelected = scenario === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setScenario(sc.id)}
                        className={`min-h-[44px] p-3.5 rounded-md border text-left transition-colors duration-100 ${
                          isSelected
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--text-primary)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:bg-[var(--surface-inset)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-sm text-[var(--text-primary)]">
                            {sc.name}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              isSelected ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {sc.badge}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {sc.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Session Duration */}
              <section className="pt-5">
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">
                  Session Duration
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: '15s Sprint', val: 15 },
                    { label: '30s Standard', val: 30 },
                    { label: '60s Endurance', val: 60 },
                    { label: 'Endless', val: 0 },
                  ].map((dur) => {
                    const active = sessionDuration === dur.val;
                    return (
                      <button
                        key={dur.val}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSessionDuration(dur.val)}
                        className={`min-h-[44px] py-2 px-3 rounded-md border text-xs font-semibold transition-colors duration-100 ${
                          active
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--accent-text)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {dur.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Sensitivity Preset & Converter */}
              <section className="pt-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Sensitivity & Game Scale
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Converts yaw degrees per mouse count when switching games
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[var(--accent-text)]">
                    {(GAME_PRESETS[gamePreset].yawDegrees * sensitivity).toFixed(4)} deg/count
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(Object.keys(GAME_PRESETS) as GamePreset[]).map((key) => {
                    const isSelected = gamePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          const converted = convertSensitivity(sensitivity, gamePreset, key);
                          setGamePreset(key);
                          setSensitivity(converted);
                        }}
                        className={`min-h-[44px] py-2 px-2.5 rounded-md border text-xs font-semibold transition-colors duration-100 ${
                          isSelected
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--accent-text)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {GAME_PRESETS[key].name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-4">
                  <label htmlFor="sensitivity-range" className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
                    Sensitivity
                  </label>
                  <input
                    id="sensitivity-range"
                    type="range"
                    min="0.05"
                    max="10.0"
                    step="0.01"
                    value={sensitivity}
                    onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                    className="flex-1 accent-[var(--accent)]"
                  />
                  <label htmlFor="sensitivity-input" className="sr-only">
                    Exact sensitivity value
                  </label>
                  <input
                    id="sensitivity-input"
                    type="number"
                    min="0.01"
                    max="20.0"
                    step="0.01"
                    value={sensitivity}
                    onChange={(e) => setSensitivity(parseFloat(e.target.value) || 0.1)}
                    className="w-24 min-h-[44px] px-2.5 py-1.5 bg-[var(--surface-inset)] border border-[var(--border-control)] rounded-md text-right font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]"
                  />
                </div>
              </section>

              {/* Tactical Mode Toggle */}
              <section className="pt-5 flex items-center justify-between gap-4">
                <div>
                  <h3 id="tactical-mode-label" className="font-bold text-[var(--text-primary)] text-sm">
                    Tactical Mode (Movement Inaccuracy)
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Adds random spread while moving or jumping. Stop or counter-strafe for 100% accuracy.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={tacticalMode}
                  aria-labelledby="tactical-mode-label"
                  onClick={() => setTacticalMode(!tacticalMode)}
                  className={`min-w-[64px] min-h-[44px] px-3 rounded-md border font-semibold text-xs transition-colors duration-100 ${
                    tacticalMode
                      ? 'bg-[var(--accent)] border-transparent text-[var(--accent-contrast)]'
                      : 'bg-[var(--surface-elevated)] border-[var(--border-control)] text-[var(--text-secondary)]'
                  }`}
                >
                  {tacticalMode ? 'On' : 'Off'}
                </button>
              </section>
            </div>
          )}

          {/* TAB 2: CROSSHAIR */}
          {activeTab === 'crosshair' && (
            <div
              role="tabpanel"
              id="panel-crosshair"
              aria-labelledby="tab-crosshair"
              className="space-y-6"
            >
              {/* Presets */}
              <section>
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-2.5">
                  Presets
                </h3>
                <div className="flex flex-wrap gap-2">
                  {CROSSHAIR_PRESETS.map((preset) => {
                    const isSelected =
                      crosshair.length === preset.config.length &&
                      crosshair.thickness === preset.config.thickness &&
                      crosshair.centerGap === preset.config.centerGap &&
                      crosshair.centerDot === preset.config.centerDot;
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setCrosshair(preset.config)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-md border text-xs font-semibold transition-colors duration-100 ${
                          isSelected
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--accent-text)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Live Preview Box */}
              <section className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                <div
                  aria-label="Crosshair live preview"
                  className="w-36 h-36 flex-shrink-0 relative flex items-center justify-center bg-slate-800 rounded-md border border-[var(--border-control)]"
                >
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-25" aria-hidden="true">
                    <div className="w-full h-px bg-slate-300" />
                    <div className="h-full w-px bg-slate-300 absolute" />
                    <div className="w-16 h-16 rounded-full border border-slate-300 absolute" />
                  </div>
                  <CrosshairRenderer config={crosshair} size={110} />
                </div>

                {/* Color & Checkboxes beside preview */}
                <div className="flex-1 w-full space-y-4">
                  <div>
                    <span className="text-xs font-bold text-[var(--text-primary)] block mb-2">
                      Crosshair Color
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {CROSSHAIR_COLORS.map((c) => {
                        const selected = crosshair.color === c.hex;
                        return (
                          <button
                            key={c.hex}
                            type="button"
                            aria-label={`Select ${c.label} crosshair color`}
                            aria-pressed={selected}
                            onClick={() => setCrosshair({ color: c.hex })}
                            className={`min-w-[44px] min-h-[44px] rounded-md border flex items-center justify-center transition-colors duration-100 ${
                              selected
                                ? 'border-[var(--accent-text)] bg-[var(--accent-tint)]'
                                : 'border-[var(--border-control)] bg-[var(--surface-base)] hover:bg-[var(--surface-inset)]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="w-5 h-5 rounded-full border border-slate-900/40"
                              style={{ backgroundColor: c.hex }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <label className="min-h-[44px] flex items-center gap-2.5 text-xs font-medium text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={crosshair.dynamic}
                        onChange={(e) => setCrosshair({ dynamic: e.target.checked })}
                        className="accent-[var(--accent)] w-4 h-4"
                      />
                      <span>Dynamic spread when moving</span>
                    </label>

                    <label className="min-h-[44px] flex items-center gap-2.5 text-xs font-medium text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={crosshair.centerDot}
                        onChange={(e) => setCrosshair({ centerDot: e.target.checked })}
                        className="accent-[var(--accent)] w-4 h-4"
                      />
                      <span>Center dot</span>
                    </label>
                  </div>
                </div>
              </section>

              {/* Crosshair Dimension Sliders */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    <label htmlFor="ch-length">Arm Length</label>
                    <span className="font-mono tabular-nums text-[var(--text-primary)]">{crosshair.length}px</span>
                  </div>
                  <input
                    id="ch-length"
                    type="range"
                    min="0"
                    max="24"
                    value={crosshair.length}
                    onChange={(e) => setCrosshair({ length: parseInt(e.target.value, 10) })}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    <label htmlFor="ch-thickness">Line Thickness</label>
                    <span className="font-mono tabular-nums text-[var(--text-primary)]">{crosshair.thickness}px</span>
                  </div>
                  <input
                    id="ch-thickness"
                    type="range"
                    min="1"
                    max="8"
                    value={crosshair.thickness}
                    onChange={(e) => setCrosshair({ thickness: parseInt(e.target.value, 10) })}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    <label htmlFor="ch-gap">Center Gap</label>
                    <span className="font-mono tabular-nums text-[var(--text-primary)]">{crosshair.centerGap}px</span>
                  </div>
                  <input
                    id="ch-gap"
                    type="range"
                    min="0"
                    max="20"
                    value={crosshair.centerGap}
                    onChange={(e) => setCrosshair({ centerGap: parseInt(e.target.value, 10) })}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    <label htmlFor="ch-outline">Outline Opacity</label>
                    <span className="font-mono tabular-nums text-[var(--text-primary)]">
                      {Math.round(crosshair.outlineOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    id="ch-outline"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={crosshair.outlineOpacity}
                    onChange={(e) => setCrosshair({ outlineOpacity: parseFloat(e.target.value) })}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>

                {crosshair.centerDot && (
                  <div>
                    <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      <label htmlFor="ch-dot-size">Center Dot Size</label>
                      <span className="font-mono tabular-nums text-[var(--text-primary)]">{crosshair.centerDotSize}px</span>
                    </div>
                    <input
                      id="ch-dot-size"
                      type="range"
                      min="1"
                      max="6"
                      value={crosshair.centerDotSize}
                      onChange={(e) => setCrosshair({ centerDotSize: parseInt(e.target.value, 10) })}
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: TARGET & THEME */}
          {activeTab === 'target' && (
            <div
              role="tabpanel"
              id="panel-target"
              aria-labelledby="tab-target"
              className="space-y-6 divide-y divide-[var(--border-subtle)]"
            >
              {/* Target Size */}
              <section>
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">
                  Target Sphere Size
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(Object.keys(TARGET_SIZES) as TargetSize[]).map((sz) => {
                    const isSelected = targetSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setTargetSize(sz)}
                        className={`min-h-[44px] p-3 rounded-md border text-left transition-colors duration-100 ${
                          isSelected
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--text-primary)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="font-bold text-xs block text-[var(--text-primary)]">
                          {TARGET_SIZES[sz].name}
                        </span>
                        <span className="font-mono tabular-nums text-xs text-[var(--text-muted)]">
                          Radius: {TARGET_SIZES[sz].radius}u
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Target Color */}
              <section className="pt-5">
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">
                  Target Core Color
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {(Object.keys(TARGET_COLORS) as TargetColor[]).map((col) => {
                    const isSelected = targetColor === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setTargetColor(col)}
                        className={`min-h-[44px] p-3 rounded-md border flex flex-col items-center gap-2 transition-colors duration-100 ${
                          isSelected
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--text-primary)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-6 h-6 rounded-full border border-slate-900/40"
                          style={{ backgroundColor: TARGET_COLORS[col].hex }}
                        />
                        <span className="text-xs font-semibold">{TARGET_COLORS[col].name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Theme Selector */}
              <section className="pt-5">
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
                  Interface & Range Theme
                </h3>
                <p className="text-xs text-[var(--text-muted)] mb-3">
                  Applies to both the 3D proving ground materials and all HUD and modal panels.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={theme === 'dark'}
                    onClick={() => setTheme('dark')}
                    className={`min-h-[44px] p-3.5 rounded-md border text-left transition-colors duration-100 ${
                      theme === 'dark'
                        ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--text-primary)]'
                        : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-bold text-sm block text-[var(--text-primary)]">
                      Dark Tactical Slate
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      Dark slate panels with high-contrast ballistic target wall
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={theme === 'light'}
                    onClick={() => setTheme('light')}
                    className={`min-h-[44px] p-3.5 rounded-md border text-left transition-colors duration-100 ${
                      theme === 'light'
                        ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--text-primary)]'
                        : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-bold text-sm block text-[var(--text-primary)]">
                      Light Clean Range
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      Bright neutral concrete and light high-contrast UI panels
                    </span>
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: AUDIO */}
          {activeTab === 'audio' && (
            <div
              role="tabpanel"
              id="panel-audio"
              aria-labelledby="tab-audio"
              className="space-y-6 divide-y divide-[var(--border-subtle)]"
            >
              <section>
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">
                  Hitmarker Sound Profile
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'crisp_pop', label: 'Crisp Pop', desc: 'Punchy short acoustic click' },
                    { id: 'metallic_headshot', label: 'Metallic Ping', desc: 'Sharp tactical ring' },
                    { id: 'bio_beep', label: 'Digital Beep', desc: 'Clean resonant tone' },
                  ].map((s) => {
                    const isSelected = hitSound === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setHitSound(s.id as HitSoundType);
                          soundEngine.playHit(s.id as HitSoundType);
                        }}
                        className={`min-h-[44px] p-3.5 rounded-md border text-left transition-colors duration-100 ${
                          isSelected
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--text-primary)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="font-bold text-xs block text-[var(--text-primary)]">{s.label}</span>
                        <span className="text-xs text-[var(--text-muted)]">{s.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="pt-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                  <label htmlFor="master-volume">Master Effects Volume</label>
                  <span className="font-mono tabular-nums">{Math.round(masterVolume * 100)}%</span>
                </div>

                <div className="flex items-center gap-4">
                  <input
                    id="master-volume"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={masterVolume}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setMasterVolume(v);
                      soundEngine.setVolume(v);
                    }}
                    className="flex-1 accent-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => soundEngine.playHit(hitSound)}
                    className="min-h-[44px] px-4 py-2 rounded-md bg-[var(--surface-elevated)] hover:bg-[var(--surface-inset)] border border-[var(--border-control)] text-xs font-semibold text-[var(--text-primary)] transition-colors duration-100"
                  >
                    Test Hit Sound
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: GRAPHICS */}
          {activeTab === 'graphics' && (
            <div
              role="tabpanel"
              id="panel-graphics"
              aria-labelledby="tab-graphics"
              className="space-y-6"
            >
              <section>
                <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
                  Render Resolution Scale (DPR)
                </h3>
                <p className="text-xs text-[var(--text-muted)] mb-3">
                  Lower resolution improves frame pacing on integrated graphics.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'potato', title: 'Performance', desc: '0.75x scale for integrated GPUs' },
                    { id: 'balanced', title: 'Balanced', desc: '1.0x native 1:1 pixel ratio' },
                    { id: 'ultra', title: 'High Density', desc: 'Device pixel ratio up to 2.0x' },
                  ].map((res) => {
                    const isSelected = dprQuality === res.id;
                    return (
                      <button
                        key={res.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setDprQuality(res.id as DprQuality)}
                        className={`min-h-[44px] p-3.5 rounded-md border text-left transition-colors duration-100 ${
                          isSelected
                            ? 'border-[var(--accent-text)] bg-[var(--accent-tint)] text-[var(--text-primary)]'
                            : 'border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="font-bold text-xs block text-[var(--text-primary)]">{res.title}</span>
                        <span className="text-xs text-[var(--text-muted)] leading-snug">{res.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="p-4 rounded-md bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1.5">
                <h4 className="text-[var(--text-primary)] font-bold">Rendering Architecture</h4>
                <p>
                  Dynamic shadow maps and post-processing bloom are disabled. Targets reuse a 5-mesh object pool with procedural matcap textures and synthesized Web Audio feedback.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex flex-wrap items-center justify-between gap-2.5">
          {status !== 'idle' ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                restartGame();
                startCountdown();
                document.querySelector('canvas')?.requestPointerLock();
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-inset)] border border-[var(--border-control)] text-[var(--text-primary)] font-semibold text-xs flex items-center gap-2 transition-colors duration-100"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Restart Run (R)
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] font-bold text-xs tracking-wide transition-colors duration-100"
          >
            Save & Return (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
