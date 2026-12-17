'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Text } from '@react-three/drei';

export const CyberRoom: React.FC = () => {
  const { theme } = useSettingsStore();
  const isDark = theme === 'dark';

  // Range Dimensions
  const RANGE_W = 30;
  const RANGE_D = 40;
  const BARRIER_H = 5.5; // Open-air blast barrier height
  const TARGET_WALL_H = 10;

  const colors = useMemo(() => {
    if (isDark) {
      return {
        floor: '#64748b', // Tactical slate concrete
        floorJoint: '#475569',
        floorAccent: '#eab308', // Hazard yellow
        barrierWall: '#475569',
        barrierTrim: '#1e293b',
        targetWall: '#1e293b', // High-contrast ballistic slate wall
        targetFrame: '#22c55e', // Signal green target bay frame
        gantrySteel: '#64748b',
        gantryAccent: '#eab308',
        textPrimary: '#4ade80',
        textHazard: '#facc15',
        textMuted: '#cbd5e1',
      };
    } else {
      return {
        floor: '#cbd5e1', // Clean light concrete
        floorJoint: '#94a3b8',
        floorAccent: '#0284c7', // Tactical steel blue
        barrierWall: '#94a3b8',
        barrierTrim: '#475569',
        targetWall: '#334155', // Ballistic wall stays darker so bright targets remain visible
        targetFrame: '#047857',
        gantrySteel: '#64748b',
        gantryAccent: '#0284c7',
        textPrimary: '#38bdf8',
        textHazard: '#0369a1',
        textMuted: '#475569',
      };
    }
  }, [isDark]);

  // Procedural Tactical Concrete Texture for Firing Deck
  const concreteTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Base concrete tone
      ctx.fillStyle = colors.floor;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle concrete texture noise
      for (let i = 0; i < 4000; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const radius = Math.random() * 1.5;
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Concrete expansion slab joints
      ctx.strokeStyle = colors.floorJoint;
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, 512, 512);

      // Inner slab line
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(256, 0);
      ctx.lineTo(256, 512);
      ctx.moveTo(0, 256);
      ctx.lineTo(512, 256);
      ctx.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }, [colors.floor, colors.floorJoint]);

  // Ballistic absorption tile pattern for target wall
  const targetWallTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = colors.targetWall;
      ctx.fillRect(0, 0, 256, 256);

      // Acoustic/ballistic panel border
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, 256, 256);

      // Texture dots for acoustic rubber
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      for (let x = 32; x < 256; x += 32) {
        for (let y = 32; y < 256; y += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }, [colors.targetWall]);

  // Overhead gantry truss positions
  const gantryZPositions = [-12, 0, 12];
  // Support pillar positions along the side barriers
  const pillarZPositions = [-16, -8, 0, 8, 16];

  return (
    <group>
      {/* 1. Tactical Concrete Firing Deck (Floor) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[RANGE_W + 6, RANGE_D + 6]} />
        <meshLambertMaterial
          color={colors.floor}
          map={concreteTexture}
          map-repeat={[12, 16]}
        />
      </mesh>

      {/* Safety Boundary Perimeter Lines on Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-13.5, 0.015, 0]}>
        <planeGeometry args={[0.2, RANGE_D]} />
        <meshBasicMaterial color={colors.floorAccent} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[13.5, 0.015, 0]}>
        <planeGeometry args={[0.2, RANGE_D]} />
        <meshBasicMaterial color={colors.floorAccent} />
      </mesh>

      {/* Center Firing Lane Guide (Floor) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[0.08, RANGE_D - 4]} />
        <meshBasicMaterial color={colors.floorAccent} transparent opacity={0.5} />
      </mesh>

      {/* 2. Distance Markings & Firing Lines (10m, 20m, 30m) */}
      {[-10, 0, 10].map((zPos, idx) => {
        const meters = (idx + 1) * 10;
        return (
          <group key={meters} position={[0, 0.02, zPos]}>
            {/* Bold Tactical Distance Stripe */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[RANGE_W - 4, 0.15]} />
              <meshBasicMaterial color={colors.floorAccent} />
            </mesh>

            {/* Left Stencil Marker */}
            <Text
              position={[-9, 0.02, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.65}
              color={colors.textHazard}
              anchorX="center"
              anchorY="middle"
            >
              {`RANGE ${meters}M`}
            </Text>

            {/* Right Stencil Marker */}
            <Text
              position={[9, 0.02, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.65}
              color={colors.textHazard}
              anchorX="center"
              anchorY="middle"
            >
              {`RANGE ${meters}M`}
            </Text>
          </group>
        );
      })}

      {/* 3. Front Ballistic Target Wall (z = -RANGE_D / 2 = -20) */}
      <mesh position={[0, TARGET_WALL_H / 2, -RANGE_D / 2]}>
        <planeGeometry args={[RANGE_W + 4, TARGET_WALL_H]} />
        <meshLambertMaterial
          color={colors.targetWall}
          map={targetWallTexture}
          map-repeat={[8, 3]}
        />
      </mesh>

      {/* Ballistic Wall Top Overhang Lip / Canopy */}
      <mesh position={[0, TARGET_WALL_H, -RANGE_D / 2 + 0.6]}>
        <boxGeometry args={[RANGE_W + 4, 0.4, 1.2]} />
        <meshLambertMaterial color={colors.barrierTrim} />
      </mesh>

      {/* Active Target Bay Frame (High-Contrast Primary Zone) */}
      <lineSegments position={[0, 4.5, -RANGE_D / 2 + 0.05]}>
        <edgesGeometry args={[new THREE.PlaneGeometry(16, 8)]} />
        <lineBasicMaterial color={colors.targetFrame} linewidth={2} />
      </lineSegments>

      {/* Range Electronic Banner */}
      <Text
        position={[0, TARGET_WALL_H - 1.0, -RANGE_D / 2 + 0.1]}
        fontSize={0.75}
        color={colors.textPrimary}
        anchorX="center"
        anchorY="middle"
      >
        SECTOR-07: OPEN BALLISTIC PROVING GROUND
      </Text>

      {/* 4. Left Blast Barrier (x = -RANGE_W / 2) */}
      <mesh
        rotation={[0, Math.PI / 2, 0]}
        position={[-RANGE_W / 2, BARRIER_H / 2, 0]}
      >
        <planeGeometry args={[RANGE_D, BARRIER_H]} />
        <meshLambertMaterial color={colors.barrierWall} />
      </mesh>
      {/* Left Barrier Top Cap Trim */}
      <mesh position={[-RANGE_W / 2, BARRIER_H, 0]}>
        <boxGeometry args={[0.4, 0.2, RANGE_D]} />
        <meshLambertMaterial color={colors.floorAccent} />
      </mesh>

      {/* 5. Right Blast Barrier (x = RANGE_W / 2) */}
      <mesh
        rotation={[0, -Math.PI / 2, 0]}
        position={[RANGE_W / 2, BARRIER_H / 2, 0]}
      >
        <planeGeometry args={[RANGE_D, BARRIER_H]} />
        <meshLambertMaterial color={colors.barrierWall} />
      </mesh>
      {/* Right Barrier Top Cap Trim */}
      <mesh position={[RANGE_W / 2, BARRIER_H, 0]}>
        <boxGeometry args={[0.4, 0.2, RANGE_D]} />
        <meshLambertMaterial color={colors.floorAccent} />
      </mesh>

      {/* 6. Rear Perimeter Safety Fence (z = RANGE_D / 2) */}
      <mesh
        rotation={[0, Math.PI, 0]}
        position={[0, (BARRIER_H - 1.5) / 2, RANGE_D / 2]}
      >
        <planeGeometry args={[RANGE_W, BARRIER_H - 1.5]} />
        <meshLambertMaterial color={colors.barrierWall} />
      </mesh>
      <mesh position={[0, BARRIER_H - 1.5, RANGE_D / 2]}>
        <boxGeometry args={[RANGE_W, 0.2, 0.3]} />
        <meshLambertMaterial color={colors.barrierTrim} />
      </mesh>

      {/* 7. Industrial Steel Support Buttresses / Pillars along barriers */}
      {pillarZPositions.map((zPos) => (
        <group key={zPos}>
          {/* Left Buttress */}
          <mesh position={[-RANGE_W / 2 + 0.2, BARRIER_H / 2, zPos]}>
            <boxGeometry args={[0.3, BARRIER_H, 0.6]} />
            <meshLambertMaterial color={colors.gantrySteel} />
          </mesh>
          {/* Right Buttress */}
          <mesh position={[RANGE_W / 2 - 0.2, BARRIER_H / 2, zPos]}>
            <boxGeometry args={[0.3, BARRIER_H, 0.6]} />
            <meshLambertMaterial color={colors.gantrySteel} />
          </mesh>
        </group>
      ))}

      {/* 8. Open Overhead Gantry Trusses (Steel rafters spanning across open sky) */}
      {gantryZPositions.map((zPos) => (
        <group key={zPos} position={[0, 8.5, zPos]}>
          {/* Main Horizontal Steel Beam */}
          <mesh>
            <boxGeometry args={[RANGE_W + 1, 0.35, 0.4]} />
            <meshLambertMaterial color={colors.gantrySteel} />
          </mesh>
          {/* Upper Secondary Truss Chord */}
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[RANGE_W + 1, 0.2, 0.2]} />
            <meshLambertMaterial color={colors.gantrySteel} />
          </mesh>
          {/* Left Vertical Strut */}
          <mesh position={[-RANGE_W / 2, -1.5, 0]}>
            <boxGeometry args={[0.3, 3.5, 0.3]} />
            <meshLambertMaterial color={colors.gantrySteel} />
          </mesh>
          {/* Right Vertical Strut */}
          <mesh position={[RANGE_W / 2, -1.5, 0]}>
            <boxGeometry args={[0.3, 3.5, 0.3]} />
            <meshLambertMaterial color={colors.gantrySteel} />
          </mesh>
          {/* Gantry Warning Marker */}
          <mesh position={[0, 0, 0.22]}>
            <planeGeometry args={[2.5, 0.18]} />
            <meshBasicMaterial color={colors.gantryAccent} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
