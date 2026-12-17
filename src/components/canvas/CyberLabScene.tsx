'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { CyberRoom } from './CyberRoom';
import { TargetPool } from './TargetPool';
import { PlayerController } from './PlayerController';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useGameStore } from '@/stores/useGameStore';

export const CyberLabScene: React.FC = () => {
  const { dprQuality, theme } = useSettingsStore();
  const status = useGameStore((state) => state.status);
  const isDark = theme === 'dark';

  const skyColor = isDark ? '#38bdf8' : '#7dd3fc';
  const fogColor = isDark ? '#bae6fd' : '#e0f2fe';

  const dpr = useMemo(() => {
    if (dprQuality === 'potato') return 0.75;
    if (dprQuality === 'balanced') return 1.0;
    if (typeof window !== 'undefined') {
      return Math.min(2.0, window.devicePixelRatio || 1.0);
    }
    return 1.0;
  }, [dprQuality]);

  return (
    <div
      className={`w-full h-full relative select-none ${
        status === 'playing' ? 'cursor-crosshair' : 'cursor-default'
      }`}
    >
      <Canvas
        camera={{
          fov: 80,
          near: 0.1,
          far: 1000,
          position: [0, 1.6, 10],
        }}
        dpr={dpr}
        shadows={false}
        gl={{
          antialias: dprQuality !== 'potato',
          powerPreference: 'high-performance',
          depth: true,
          stencil: false,
        }}
      >
        {/* Bright Daylight Sky Background */}
        <color attach="background" args={[skyColor]} />

        {/* Sky Dome */}
        <mesh scale={[-1, 1, 1]}>
          <sphereGeometry args={[700, 32, 16]} />
          <meshBasicMaterial color={skyColor} side={THREE.BackSide} />
        </mesh>

        {/* Sun Disk in Sky */}
        <mesh position={[250, 400, 200]}>
          <sphereGeometry args={[24, 16, 16]} />
          <meshBasicMaterial color="#fffef0" />
        </mesh>

        {/* Soft Horizon Atmosphere Fog */}
        <fog attach="fog" args={[fogColor, 60, 350]} />

        {/* Natural Tactical Daylight System */}
        <ambientLight intensity={1.0} color="#ffffff" />
        <hemisphereLight
          args={['#bae6fd', '#cbd5e1', 1.5]}
        />
        {/* Key Sunlight */}
        <directionalLight
          position={[25, 40, 25]}
          intensity={1.8}
          color="#fffdf0"
          castShadow={false}
        />
        {/* Target Wall Fill Light */}
        <directionalLight
          position={[0, 10, -10]}
          intensity={1.0}
          color="#f0f9ff"
          castShadow={false}
        />

        <CyberRoom />
        <TargetPool />
        <PlayerController />
      </Canvas>
    </div>
  );
};

