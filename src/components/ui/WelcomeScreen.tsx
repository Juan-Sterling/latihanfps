'use client';

import React from 'react';
import { Play, Settings, Target, Clock, Sun, Moon } from 'lucide-react';
import { useGameStore, SCENARIO_LIST } from '@/stores/useGameStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

interface WelcomeScreenProps {
  onStart: () => void;
  onOpenSettings: () => void;
}

const DURATIONS = [
  { label: '15s', val: 15 },
  { label: '30s', val: 30 },
  { label: '60s', val: 60 },
  { label: 'Endless', val: 0 },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart, onOpenSettings }) => {
  const { scenario, setScenario, sessionDuration, setSessionDuration } = useGameStore();
  const { theme, setTheme } = useSettingsStore();
  const isDark = theme === 'dark';

  const currentScenarioIdx = SCENARIO_LIST.findIndex((s) => s.id === scenario);
  const currentScenario = SCENARIO_LIST[currentScenarioIdx] || SCENARIO_LIST[0];

  const currentDurationIdx = DURATIONS.findIndex((d) => d.val === sessionDuration);
  const currentDuration = DURATIONS[currentDurationIdx] || DURATIONS[1];

  const cycleScenario = () => {
    const nextIdx = (currentScenarioIdx + 1) % SCENARIO_LIST.length;
    setScenario(SCENARIO_LIST[nextIdx].id);
  };

  const cycleDuration = () => {
    const nextIdx = (currentDurationIdx + 1) % DURATIONS.length;
    setSessionDuration(DURATIONS[nextIdx].val);
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6 md:p-8 select-none pointer-events-auto transition-colors duration-150 ${
        isDark ? 'bg-[#020617]/70 text-[#F8FAFC]' : 'bg-[#020617]/55 text-[#F8FAFC]'
      }`}
    >
      {/* Top-Right Corner Theme Toggle */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          aria-label={`Switch to ${isDark ? 'Light Clean Range' : 'Dark Tactical Slate'} theme`}
          className="min-h-[44px] px-3 py-2 rounded-lg flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#F8FAFC] hover:opacity-80 transition-opacity duration-100"
        >
          <span>{isDark ? 'Dark Range' : 'Light Range'}</span>
          {isDark ? (
            <Moon className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Sun className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Center Game Title & Stacked Vertical Menu */}
      <section
        aria-labelledby="welcome-title"
        className="flex flex-col items-center justify-center text-center my-auto px-2"
      >
        <div className="mb-8 sm:mb-10">
          <h2
            id="welcome-title"
            className="font-sans font-black tracking-tight leading-none text-[#F8FAFC] text-[clamp(2.5rem,7vw,4.5rem)]"
          >
            AIMTRAIN 3D
          </h2>
          <p className="mt-2 text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase text-[#E2E8F0]">
            Tactical Proving Ground
          </p>
        </div>

        {/* Stacked Vertical Menu Buttons (centered labels) */}
        <nav aria-label="Main menu" className="w-full max-w-[260px] flex flex-col gap-2">
          <button
            type="button"
            onClick={onStart}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] font-bold text-sm flex items-center justify-center gap-2.5 text-center transition-colors duration-100"
          >
            <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>Play</span>
          </button>

          <button
            type="button"
            onClick={cycleScenario}
            aria-label={`Scenario: ${currentScenario.name}. Click to switch`}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-control)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-2 text-center transition-colors duration-100"
          >
            <Target className="w-4 h-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
            <span className="truncate">{currentScenario.name}</span>
          </button>

          <button
            type="button"
            onClick={cycleDuration}
            aria-label={`Session duration: ${currentDuration.label}. Click to switch`}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-control)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-2 text-center transition-colors duration-100"
          >
            <Clock className="w-4 h-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
            <span className="font-mono tabular-nums">Duration: {currentDuration.label}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-control)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-2 text-center transition-colors duration-100"
          >
            <Settings className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </nav>
      </section>

      {/* Bottom Frameless Control Line */}
      <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-medium text-[#E2E8F0]">
        <span>Mouse: Aim & Shoot</span>
        <span>WASD: Move</span>
        <span>R: Restart</span>
        <span>Esc: Pause</span>
      </footer>
    </div>
  );
};
