'use client';

import React from 'react';
import { useGameStore } from '@/stores/useGameStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

export const VelocityMeter: React.FC = () => {
  const { playerSpeed, isStationary, isGrounded } = useGameStore();
  const { tacticalMode } = useSettingsStore();

  const isAccurate = isStationary && isGrounded && playerSpeed <= 0.05;
  const speedDisplay = (playerSpeed * 10).toFixed(1);
  const barPercent = Math.min(100, (playerSpeed / 0.8) * 100);

  const stateLabel = isAccurate ? 'Accurate' : !isGrounded ? 'Airborne' : 'Moving';

  return (
    <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 top-[58%] z-30 flex flex-col items-center select-none">
      <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--surface-base)] border border-[var(--border-control)] text-xs">
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full ${
            isAccurate ? 'bg-[var(--accent)]' : 'bg-[var(--danger-indicator)]'
          }`}
        />
        <span
          className={`font-mono tabular-nums font-semibold ${
            isAccurate ? 'text-[var(--accent-text)]' : 'text-[var(--danger-text)]'
          }`}
        >
          {speedDisplay} u/s
        </span>
        {tacticalMode && (
          <span className="text-[var(--text-secondary)] border-l border-[var(--border-subtle)] pl-2 font-medium">
            {stateLabel}
          </span>
        )}
      </div>

      {/* Velocity bar */}
      <div
        aria-hidden="true"
        className="w-24 h-1 bg-[var(--surface-inset)] border border-[var(--border-subtle)] mt-1 rounded-sm overflow-hidden"
      >
        <div
          className={`h-full transition-all duration-75 ${
            isAccurate ? 'bg-[var(--accent)]' : 'bg-[var(--danger-indicator)]'
          }`}
          style={{ width: `${barPercent}%` }}
        />
      </div>
    </div>
  );
};
