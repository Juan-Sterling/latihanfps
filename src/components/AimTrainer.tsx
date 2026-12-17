'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useGameStore } from '@/stores/useGameStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { DesktopGuard } from './ui/DesktopGuard';
import { WelcomeScreen } from './ui/WelcomeScreen';
import { HUD } from './ui/HUD';
import { Crosshair } from './ui/Crosshair';
import { CountdownOverlay } from './ui/CountdownOverlay';
import { SettingsModal } from './ui/SettingsModal';
import { SummaryModal } from './ui/SummaryModal';

const CyberLabScene = dynamic(
  () => import('./canvas/CyberLabScene').then((mod) => mod.CyberLabScene),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="w-full h-full flex items-center justify-center bg-[var(--surface-base)] text-[var(--text-primary)]"
      >
        <div className="px-5 py-3 rounded-lg border border-[var(--border-control)] bg-[var(--surface-elevated)] text-sm font-medium">
          Loading 3D proving ground...
        </div>
      </div>
    ),
  }
);

export const AimTrainer: React.FC = () => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { status, pauseGame, startCountdown, restartGame } = useGameStore();
  const { theme } = useSettingsStore();

  const isDark = theme === 'dark';

  // Sync theme class on document root so both CSS tokens and Tailwind dark: utilities match
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Exit pointer lock whenever the game finishes, pauses, or settings modal is active
  useEffect(() => {
    if (status === 'ended' || status === 'paused' || settingsOpen) {
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock();
      }
    }
  }, [status, settingsOpen]);

  // Listen for Escape key to toggle pause or settings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      if (settingsOpen) {
        setSettingsOpen(false);
      } else if (status === 'playing' || status === 'countdown') {
        pauseGame();
      } else if (status === 'paused') {
        setSettingsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, status, pauseGame]);

  const isModalActive = status === 'idle' || status === 'ended' || settingsOpen;

  return (
    <DesktopGuard>
      <main
        id="main-content"
        className="w-screen h-[100dvh] overflow-hidden relative select-none font-sans bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      >
        <h1 className="sr-only">AimTrain 3D Tactical Proving Ground</h1>

        {/* 3D Canvas Viewport */}
        <div
          className={`absolute inset-0 z-0 ${
            isModalActive ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <CyberLabScene />
        </div>

        {/* Dynamic Crosshair (Centered, visible only during active play) */}
        {status === 'playing' && !settingsOpen && <Crosshair />}

        {/* Welcome Menu before starting */}
        {status === 'idle' && !settingsOpen && (
          <WelcomeScreen
            onStart={() => {
              document.querySelector('canvas')?.requestPointerLock();
              restartGame();
              startCountdown();
            }}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {/* In-Game HUD (shown once session starts) */}
        {status !== 'idle' && <HUD onOpenSettings={() => setSettingsOpen(true)} />}

        {/* 3-Second Countdown Overlay */}
        <CountdownOverlay />

        {/* Post-Match Analytics Summary Screen */}
        <SummaryModal
          isOpen={status === 'ended'}
          onPlayAgain={() => {
            restartGame();
            startCountdown();
          }}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Settings & Configuration Modal */}
        <SettingsModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      </main>
    </DesktopGuard>
  );
};
