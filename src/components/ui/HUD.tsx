'use client';

import React, { useEffect } from 'react';
import { useGameStore, SCENARIO_LIST } from '@/stores/useGameStore';
import { Settings, RotateCcw } from 'lucide-react';

interface HUDProps {
  onOpenSettings: () => void;
}

export const HUD: React.FC<HUDProps> = ({ onOpenSettings }) => {
  const {
    status,
    scenario,
    score,
    hits,
    misses,
    streak,
    timeLeft,
    sessionDuration,
    resumeGame,
    restartGame,
    startCountdown,
    decrementTime,
  } = useGameStore();

  // Timer countdown ticker
  useEffect(() => {
    if (status !== 'playing') return;

    const interval = setInterval(() => {
      decrementTime();
    }, 1000);

    return () => clearInterval(interval);
  }, [status, decrementTime]);

  const totalShots = hits + misses;
  const accuracy = totalShots > 0 ? ((hits / totalShots) * 100).toFixed(1) : '100.0';
  const currentScenario = SCENARIO_LIST.find((s) => s.id === scenario);

  const formatTime = (seconds: number) => {
    if (sessionDuration === 0) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `${seconds}s`;
  };

  const restartSession = () => {
    const canvas = document.querySelector('canvas');
    canvas?.requestPointerLock();
    restartGame();
    startCountdown();
  };

  const resumeSession = () => {
    const canvas = document.querySelector('canvas');
    canvas?.requestPointerLock();
    resumeGame();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 md:p-6 select-none">
      {/* Top Bar: Responsive 3-zone layout with zero collision at any viewport width */}
      <header className="w-full grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-start gap-2.5 md:gap-4">
        {/* Left: Active Scenario */}
        <div className="flex flex-wrap items-center gap-2 justify-self-start order-2 md:order-1">
          <div className="px-3 py-1.5 rounded-md bg-[var(--surface-base)] border border-[var(--border-control)] flex items-center gap-2.5">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {currentScenario?.name || 'AimTrain 3D'}
            </span>
            <span className="text-xs text-[var(--text-muted)] border-l border-[var(--border-subtle)] pl-2.5">
              {currentScenario?.badge}
            </span>
          </div>
        </div>

        {/* Center: Primary Timer & Score Readout */}
        <div className="justify-self-center order-1 md:order-2 flex items-center rounded-lg bg-[var(--surface-base)] border border-[var(--border-control)] px-4 sm:px-6 py-2 gap-5 sm:gap-6">
          <div className="flex flex-col items-center min-w-[54px]">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {sessionDuration === 0 ? 'Elapsed' : 'Time'}
            </span>
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">
              {formatTime(timeLeft)}
            </span>
          </div>

          <div className="w-px h-8 bg-[var(--border-subtle)]" aria-hidden="true" />

          <div className="flex flex-col items-center min-w-[64px]">
            <span className="text-[11px] font-medium text-[var(--accent-text)]">Score</span>
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[var(--accent-text)] leading-tight">
              {score}
            </span>
          </div>
        </div>

        {/* Right: Accuracy, Streak & Settings Trigger */}
        <div className="flex items-center gap-2.5 justify-self-start md:justify-self-end order-3">
          <div className="px-3.5 py-1.5 rounded-md bg-[var(--surface-base)] border border-[var(--border-control)] flex items-center gap-3.5">
            <div className="flex flex-col items-end">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">Accuracy</span>
              <span className="font-mono tabular-nums text-base font-bold text-[var(--text-primary)] leading-tight">
                {accuracy}%
              </span>
            </div>

            {streak >= 3 && (
              <>
                <div className="w-px h-6 bg-[var(--border-subtle)]" aria-hidden="true" />
                <div className="flex flex-col items-end">
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">Streak</span>
                  <span className="font-mono tabular-nums text-base font-bold text-[var(--warning-text)] leading-tight">
                    {streak}x
                  </span>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={restartSession}
            aria-label="Restart run"
            title="Restart (R)"
            className="pointer-events-auto min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] active:bg-[var(--surface-inset)] border border-[var(--border-control)] text-[var(--text-primary)] transition-colors duration-100"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings (Esc)"
            className="pointer-events-auto min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] active:bg-[var(--surface-inset)] border border-[var(--border-control)] text-[var(--text-primary)] transition-colors duration-100"
          >
            <Settings className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Center Paused Prompt */}
      {status === 'paused' && (
        <div
          role="region"
          aria-label="Session paused"
          className="pointer-events-auto self-center flex flex-col items-center gap-4 mb-8 bg-[var(--surface-base)] border border-[var(--border-control)] p-6 rounded-xl max-w-xs w-full text-center"
        >
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">Session Paused</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Choose an action to continue your session.
            </p>
          </div>
          <div className="flex flex-col gap-2 w-full">
            <button
              type="button"
              onClick={resumeSession}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold transition-colors duration-100"
            >
              Resume Training
            </button>
            <button
              type="button"
              onClick={restartSession}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--surface-inset)] border border-[var(--border-control)] text-[var(--text-primary)] text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-100"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Restart (R)
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--surface-inset)] border border-[var(--border-control)] text-[var(--text-primary)] text-sm font-semibold transition-colors duration-100"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => restartGame()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--surface-inset)] border border-[var(--border-control)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm font-medium transition-colors duration-100"
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {/* Bottom Bar: Hotkey Reference (frameless) */}
      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--text-primary)] py-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="flex items-center gap-1.5">
            <kbd className="font-mono px-1.5 py-0.5 bg-[var(--surface-base)] text-[var(--text-primary)] rounded border border-[var(--border-control)] text-[11px]">
              W A S D
            </kbd>
            <span>Move</span>
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="font-mono px-1.5 py-0.5 bg-[var(--surface-base)] text-[var(--text-primary)] rounded border border-[var(--border-control)] text-[11px]">
              Space
            </kbd>
            <span>Jump</span>
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="font-mono px-1.5 py-0.5 bg-[var(--surface-base)] text-[var(--text-primary)] rounded border border-[var(--border-control)] text-[11px]">
              R
            </kbd>
            <span>Restart</span>
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="font-mono px-1.5 py-0.5 bg-[var(--surface-base)] text-[var(--text-primary)] rounded border border-[var(--border-control)] text-[11px]">
              Tab
            </kbd>
            <span>Next scenario</span>
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="font-mono px-1.5 py-0.5 bg-[var(--surface-base)] text-[var(--text-primary)] rounded border border-[var(--border-control)] text-[11px]">
              Esc
            </kbd>
            <span>Settings</span>
          </span>
        </div>

        <span className="text-xs font-medium text-[var(--text-primary)]">
          AimTrain 3D Tactical Range
        </span>
      </footer>
    </div>
  );
};
