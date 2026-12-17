'use client';

import React, { useEffect } from 'react';
import { useGameStore } from '@/stores/useGameStore';
import { soundEngine } from '@/utils/soundEngine';

export const CountdownOverlay: React.FC = () => {
  const { status, countdown, tickCountdown } = useGameStore();

  useEffect(() => {
    if (status !== 'countdown') return;

    if (countdown > 0) {
      soundEngine.playCountdownTick();
    } else {
      soundEngine.playCountdownGo();
    }

    const timer = setTimeout(() => {
      tickCountdown();
    }, 1000);

    return () => clearTimeout(timer);
  }, [status, countdown, tickCountdown]);

  if (status !== 'countdown') return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/65 select-none text-center"
    >
      <span className="text-sm font-semibold text-[#4ADE80] mb-2">
        Session starting
      </span>
      <div className="font-mono tabular-nums text-8xl sm:text-9xl font-bold text-[#F8FAFC] leading-none">
        {countdown > 0 ? countdown : 'GO'}
      </div>
    </div>
  );
};
