'use client';

import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useSettingsStore, TARGET_SIZES } from '@/stores/useSettingsStore';
import { useGameStore } from '@/stores/useGameStore';
import { getProceduralMatcapTexture } from '@/utils/matcapGenerator';
import { soundEngine } from '@/utils/soundEngine';

export const POOL_SIZE = 5;

// Grid positions for Gridshot (4x4 grid in coordinates: x from -6 to 6, y from 2.5 to 6.5)
const GRID_COLS = 4;
const GRID_ROWS = 4;
const GRID_CELLS: Array<{ x: number; y: number }> = [];
for (let r = 0; r < GRID_ROWS; r++) {
  for (let c = 0; c < GRID_COLS; c++) {
    GRID_CELLS.push({
      x: -6 + (c * 12) / (GRID_COLS - 1),
      y: 2.2 + (r * 4.8) / (GRID_ROWS - 1),
    });
  }
}

export interface TargetData {
  id: number;
  active: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  scale: number;
  hp: number; // for burst_recoil (3 hits needed)
  maxHp: number;
  spawnTime: number;
  lifespanMs: number; // for classic_reflex
  occupiedGridIdx: number;
}

// Global reference for player raycaster to test against
export const targetMeshesRef: { current: THREE.Mesh[] } = { current: [] };

export const TargetPool: React.FC = () => {
  const { targetSize, targetColor, theme, hitSound } = useSettingsStore();
  const { status, scenario, registerHit, registerMiss } = useGameStore();

  const isDark = theme === 'dark';
  const radius = TARGET_SIZES[targetSize].radius;

  // Matcap texture
  const matcap = useMemo(
    () => getProceduralMatcapTexture(targetColor, isDark),
    [targetColor, isDark]
  );

  // Pool target state stored in mutable ref to avoid re-renders during high-FPS gameplay
  const targetsData = useRef<TargetData[]>(
    Array.from({ length: POOL_SIZE }, (_, i) => ({
      id: i,
      active: false,
      position: new THREE.Vector3(0, -100, -19),
      velocity: new THREE.Vector3(0, 0, 0),
      scale: 1,
      hp: 1,
      maxHp: 1,
      spawnTime: Date.now(),
      lifespanMs: 800,
      occupiedGridIdx: -1,
    }))
  );

  const meshRefs = useRef<THREE.Mesh[]>([]);

  // Setup refs
  useEffect(() => {
    targetMeshesRef.current = meshRefs.current;
  }, []);

  // Initialize targets according to scenario when game starts or scenario changes
  const initScenario = () => {
    const data = targetsData.current;
    const now = Date.now();

    // Reset all targets
    data.forEach((t) => {
      t.active = false;
      t.position.set(0, -100, -19);
      t.velocity.set(0, 0, 0);
      t.scale = 1;
      t.hp = 1;
      t.maxHp = 1;
      t.occupiedGridIdx = -1;
    });

    if (scenario === 'classic_reflex') {
      // 1 target active, random position on wall, 800ms lifespan
      const t = data[0];
      t.active = true;
      t.position.set(
        (Math.random() - 0.5) * 12,
        2.5 + Math.random() * 4,
        -19
      );
      t.spawnTime = now;
      t.lifespanMs = 850;
    } else if (scenario === 'gridshot') {
      // 4 active targets on distinct grid cells
      const availableIndices = Array.from({ length: GRID_CELLS.length }, (_, i) => i);
      // shuffle
      availableIndices.sort(() => Math.random() - 0.5);

      for (let i = 0; i < 4; i++) {
        const t = data[i];
        const gridIdx = availableIndices[i];
        t.active = true;
        t.occupiedGridIdx = gridIdx;
        t.position.set(GRID_CELLS[gridIdx].x, GRID_CELLS[gridIdx].y, -19);
        t.spawnTime = now;
      }
    } else if (scenario === 'micro_flick') {
      // 1 small target near center
      const t = data[0];
      t.active = true;
      // Close to crosshair center (eye height is 1.6, center wall is y ~ 1.6)
      const angle = Math.random() * Math.PI * 2;
      const dist = 0.8 + Math.random() * 1.6;
      t.position.set(Math.cos(angle) * dist, 1.6 + Math.sin(angle) * dist, -19);
      t.spawnTime = now;
    } else if (scenario === 'strafe_tracking') {
      // 2 moving targets
      for (let i = 0; i < 2; i++) {
        const t = data[i];
        t.active = true;
        t.position.set(i === 0 ? -4 : 4, 3.5 + i * 1.2, -19);
        const speed = 3.5 + Math.random() * 2.5;
        t.velocity.set(i === 0 ? speed : -speed, 0, 0);
        t.spawnTime = now;
      }
    } else if (scenario === 'burst_recoil') {
      // 1 target requiring 3 hits
      const t = data[0];
      t.active = true;
      t.position.set((Math.random() - 0.5) * 8, 3.0 + Math.random() * 3, -19);
      t.hp = 3;
      t.maxHp = 3;
      t.spawnTime = now;
    }
  };

  useEffect(() => {
    initScenario();
  }, [scenario]);

  useEffect(() => {
    if (status === 'playing' || status === 'idle' || status === 'countdown') {
      initScenario();
    } else if (status === 'ended') {
      // Move all targets away
      targetsData.current.forEach((t) => {
        t.active = false;
        t.position.set(0, -100, -19);
      });
    }
  }, [status]);

  // Frame tick: update movement, classic reflex expirations, etc.
  useFrame((_, delta) => {
    const now = Date.now();
    const data = targetsData.current;

    if (status !== 'playing' && status !== 'idle' && status !== 'countdown') {
      // Keep meshes hidden if ended
      meshRefs.current.forEach((mesh, i) => {
        if (mesh) {
          mesh.position.copy(data[i].position);
          mesh.visible = false;
        }
      });
      return;
    }

    // Scenario logic per frame
    if (scenario === 'classic_reflex') {
      const t = data[0];
      if (t.active && now - t.spawnTime > t.lifespanMs) {
        // Expired without hit! Register miss and respawn
        registerMiss(0, 0);
        soundEngine.playMiss();
        t.position.set(
          (Math.random() - 0.5) * 12,
          2.5 + Math.random() * 4,
          -19
        );
        t.spawnTime = now;
      }
    } else if (scenario === 'strafe_tracking') {
      // Move targets horizontally and bounce off boundaries
      data.forEach((t) => {
        if (!t.active) return;
        t.position.x += t.velocity.x * delta;

        // Bounce within wall boundaries [-7, 7]
        if (t.position.x > 7) {
          t.position.x = 7;
          t.velocity.x = -Math.abs(t.velocity.x);
        } else if (t.position.x < -7) {
          t.position.x = -7;
          t.velocity.x = Math.abs(t.velocity.x);
        }

        // Random jitter in direction occasionally
        if (Math.random() < 0.015) {
          t.velocity.x = -t.velocity.x;
        }
      });
    }

    // Synchronize mesh positions & scales
    meshRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const target = data[i];
      if (target.active) {
        mesh.position.copy(target.position);
        // Micro-flick target is half size for pixel precision
        const baseScale = scenario === 'micro_flick' ? 0.6 : 1.0;
        // Burst recoil visual feedback: scale down slightly with hp
        const hpScale = scenario === 'burst_recoil' ? 0.6 + (target.hp / target.maxHp) * 0.4 : 1.0;
        mesh.scale.setScalar(baseScale * hpScale);
        mesh.visible = true;
      } else {
        mesh.position.set(0, -100, -19);
        mesh.visible = false;
      }
    });
  });

  // Global hit dispatcher called from PlayerController
  useEffect(() => {
    const handleTargetHitEvent = (e: CustomEvent<{ targetMesh: THREE.Mesh; point: THREE.Vector3 }>) => {
      const currentStatus = useGameStore.getState().status;
      if (currentStatus === 'idle' || currentStatus === 'countdown') {
        useGameStore.getState().startGame();
      } else if (currentStatus !== 'playing') {
        return;
      }

      const { targetMesh, point } = e.detail;
      const index = meshRefs.current.indexOf(targetMesh);
      if (index === -1) return;

      const target = targetsData.current[index];
      if (!target.active) return;

      const now = Date.now();
      const ttkMs = now - target.spawnTime;

      // Normalized offset from target center for heatmap (-1 to 1)
      const currentRadius = radius * (scenario === 'micro_flick' ? 0.6 : 1.0);
      const offsetX = (point.x - target.position.x) / currentRadius;
      const offsetY = (point.y - target.position.y) / currentRadius;

      if (scenario === 'burst_recoil') {
        target.hp -= 1;
        soundEngine.playHit(hitSound);
        if (target.hp <= 0) {
          // Destroyed!
          registerHit(target.id, offsetX, offsetY, ttkMs);
          target.hp = 3;
          target.position.set((Math.random() - 0.5) * 8, 3.0 + Math.random() * 3, -19);
          target.spawnTime = now;
        }
      } else if (scenario === 'gridshot') {
        soundEngine.playHit(hitSound);
        registerHit(target.id, offsetX, offsetY, ttkMs);

        // Relocate to an unoccupied grid cell
        const occupied = new Set(
          targetsData.current.filter((t) => t.active).map((t) => t.occupiedGridIdx)
        );
        const freeIndices: number[] = [];
        for (let i = 0; i < GRID_CELLS.length; i++) {
          if (!occupied.has(i)) freeIndices.push(i);
        }

        if (freeIndices.length > 0) {
          const nextIdx = freeIndices[Math.floor(Math.random() * freeIndices.length)];
          target.occupiedGridIdx = nextIdx;
          target.position.set(GRID_CELLS[nextIdx].x, GRID_CELLS[nextIdx].y, -19);
          target.spawnTime = now;
        }
      } else if (scenario === 'classic_reflex') {
        soundEngine.playHit(hitSound);
        registerHit(target.id, offsetX, offsetY, ttkMs);

        // Respawn immediately
        target.position.set(
          (Math.random() - 0.5) * 12,
          2.5 + Math.random() * 4,
          -19
        );
        target.spawnTime = now;
      } else if (scenario === 'micro_flick') {
        soundEngine.playHit(hitSound);
        registerHit(target.id, offsetX, offsetY, ttkMs);

        // Respawn close to center
        const angle = Math.random() * Math.PI * 2;
        const dist = 0.8 + Math.random() * 1.6;
        target.position.set(Math.cos(angle) * dist, 1.6 + Math.sin(angle) * dist, -19);
        target.spawnTime = now;
      } else if (scenario === 'strafe_tracking') {
        soundEngine.playHit(hitSound);
        registerHit(target.id, offsetX, offsetY, ttkMs);
        // In strafe tracking, hit doesn't immediately kill it, it gives points and speeds up or changes direction!
        target.velocity.x = (Math.random() > 0.5 ? 1 : -1) * (4.0 + Math.random() * 3.0);
      }
    };

    window.addEventListener('AIMTRAIN_TARGET_HIT' as unknown as keyof WindowEventMap, handleTargetHitEvent as EventListener);
    return () => {
      window.removeEventListener('AIMTRAIN_TARGET_HIT' as unknown as keyof WindowEventMap, handleTargetHitEvent as EventListener);
    };
  }, [status, scenario, radius, hitSound, registerHit]);

  return (
    <group>
      {Array.from({ length: POOL_SIZE }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) meshRefs.current[i] = el;
          }}
          position={[0, -100, -19]}
          castShadow={false}
          receiveShadow={false}
        >
          {/* SphereGeometry simplified to 16, 16 (PRD 5.3) */}
          <sphereGeometry args={[radius, 16, 16]} />
          {/* MeshMatcapMaterial for low-spec performance (PRD 3 & 5.1) */}
          <meshMatcapMaterial matcap={matcap} />
        </mesh>
      ))}
    </group>
  );
};

