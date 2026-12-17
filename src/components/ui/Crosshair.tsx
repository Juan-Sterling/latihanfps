'use client';

import React from 'react';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useGameStore } from '@/stores/useGameStore';
import { CrosshairRenderer } from './CrosshairRenderer';

export const Crosshair: React.FC = () => {
  const { crosshair, tacticalMode } = useSettingsStore();
  const { isStationary, isGrounded, playerSpeed } = useGameStore();

  const isMoving = !isStationary || !isGrounded || playerSpeed > 0.05;
  const spreadOffset = tacticalMode && crosshair.dynamic && isMoving
    ? Math.min(18, 5 + playerSpeed * 12)
    : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center select-none">
      <CrosshairRenderer config={crosshair} spreadOffset={spreadOffset} size={140} />
    </div>
  );
};
