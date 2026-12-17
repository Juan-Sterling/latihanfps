'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useThree, useFrame } from '@react-three/fiber';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useGameStore, SCENARIO_LIST } from '@/stores/useGameStore';
import { getRadiansPerCount } from '@/utils/sensitivity';
import { targetMeshesRef } from './TargetPool';
import { soundEngine } from '@/utils/soundEngine';

// Room Boundaries for Player Movement Clamping (Room is 30 wide x 40 deep)
const BOUND_MIN_X = -12.5;
const BOUND_MAX_X = 12.5;
const BOUND_MIN_Z = -14.0;
const BOUND_MAX_Z = 16.0;
const EYE_HEIGHT = 1.6;
const GRAVITY = 22.0;
const JUMP_FORCE = 6.2;
const MOVE_SPEED = 7.0;
const FRICTION = 35.0; // Instant friction for tactical shooter counter-strafing

export const PlayerController: React.FC = () => {
  const { camera, gl } = useThree();
  const { gamePreset, sensitivity, tacticalMode } = useSettingsStore();
  const {
    status,
    runId,
    scenario,
    setScenario,
    startCountdown,
    pauseGame,
    resumeGame,
    restartGame,
    registerMiss,
    updatePlayerMovement,
  } = useGameStore();

  // Mutable physics & camera states in refs for smooth 144+ FPS without React re-render overhead
  const isLockedRef = useRef(false);
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const recoilPitchRef = useRef(0);

  const posRef = useRef(new THREE.Vector3(0, EYE_HEIGHT, 10)); // start at 10m line
  const velRef = useRef(new THREE.Vector3(0, 0, 0));
  const isGroundedRef = useRef(true);

  // Key states
  const keysRef = useRef<{ [key: string]: boolean }>({});

  // Raycaster for shooting
  const raycasterRef = useRef(new THREE.Raycaster());

  // Reset player position, velocity, and camera orientation on restart or returning to menu
  useEffect(() => {
    posRef.current.set(0, EYE_HEIGHT, 10);
    velRef.current.set(0, 0, 0);
    yawRef.current = 0;
    pitchRef.current = 0;
    recoilPitchRef.current = 0;
    isGroundedRef.current = true;
    keysRef.current = {};
  }, [runId]);

  // Mouse Look & Pointer Lock setup
  useEffect(() => {
    const canvas = gl.domElement;

    const handlePointerLockChange = () => {
      const isLocked = document.pointerLockElement === canvas;
      isLockedRef.current = isLocked;

      if (!isLocked && useGameStore.getState().status === 'playing') {
        pauseGame();
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isLockedRef.current || useGameStore.getState().status !== 'playing') return;

      const radPerCount = getRadiansPerCount(gamePreset, sensitivity);
      yawRef.current -= e.movementX * radPerCount;
      pitchRef.current -= e.movementY * radPerCount;

      // Clamp vertical pitch (-89 to +89 degrees)
      const maxPitch = (89 * Math.PI) / 180;
      pitchRef.current = Math.max(-maxPitch, Math.min(maxPitch, pitchRef.current));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }

      // Never intercept keyboard or Tab navigation while a dialog or Welcome screen is active
      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      const currentStatus = useGameStore.getState().status;
      if (currentStatus === 'idle' || currentStatus === 'ended') {
        return;
      }

      keysRef.current[e.code] = true;

      // Quick hotkeys
      if (e.code === 'KeyR') {
        e.preventDefault();
        restartGame();
        startCountdown();
        canvas.requestPointerLock();
      } else if (e.code === 'Tab') {
        e.preventDefault();
        // Cycle scenario
        const currentIdx = SCENARIO_LIST.findIndex((s) => s.id === scenario);
        const nextIdx = (currentIdx + 1) % SCENARIO_LIST.length;
        setScenario(SCENARIO_LIST[nextIdx].id);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gl, gamePreset, sensitivity, scenario, pauseGame, restartGame, setScenario, startCountdown]);

  // Handle Shooting on Click
  useEffect(() => {
    const canvas = gl.domElement;

    const handleMouseDown = (e: MouseEvent) => {
      // Primary left click only
      if (e.button !== 0) return;

      const currentStatus = useGameStore.getState().status;

      // Ignore canvas clicks while on Welcome menu, Countdown, Summary, or when any dialog is open
      if (
        currentStatus === 'idle' ||
        currentStatus === 'countdown' ||
        currentStatus === 'ended' ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      // Check current pointer lock state
      const isLocked = document.pointerLockElement === canvas;
      isLockedRef.current = isLocked;

      // If pointer lock is not active, request it
      if (!isLocked) {
        canvas.requestPointerLock();
      }

      if (currentStatus === 'paused') {
        resumeGame();
      }

      // Firing mechanics
      const pos = posRef.current;
      const vel = velRef.current;
      const horizontalSpeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
      const isMoving = horizontalSpeed > 0.05 || !isGroundedRef.current;

      // Recoil vertical kick in burst_recoil mode
      if (scenario === 'burst_recoil') {
        recoilPitchRef.current += 0.035;
      }

      // Compute forward direction vector
      const totalPitch = pitchRef.current + recoilPitchRef.current;
      const shootDir = new THREE.Vector3(
        -Math.sin(yawRef.current) * Math.cos(totalPitch),
        Math.sin(totalPitch),
        -Math.cos(yawRef.current) * Math.cos(totalPitch)
      ).normalize();

      // Tactical Mode Movement Error Spread (PRD 4.2.3)
      if (tacticalMode && isMoving) {
        const spreadAmount = 0.04 + Math.min(0.08, horizontalSpeed * 0.06);
        shootDir.x += (Math.random() - 0.5) * spreadAmount;
        shootDir.y += (Math.random() - 0.5) * spreadAmount;
        shootDir.normalize();
      }

      // Raycast against target pool
      raycasterRef.current.set(pos, shootDir);
      const activeTargets = targetMeshesRef.current.filter((m) => m && m.visible);
      const intersects = raycasterRef.current.intersectObjects(activeTargets, false);

      if (intersects.length > 0) {
        const hit = intersects[0];
        window.dispatchEvent(
          new CustomEvent('AIMTRAIN_TARGET_HIT', {
            detail: {
              targetMesh: hit.object,
              point: hit.point,
            },
          })
        );
      } else {
        // Missed shot!
        soundEngine.playMiss();

        // Calculate miss offset relative to closest target on the target wall (z = -19)
        let closestDist = Infinity;
        let missOffsetX = 1.5;
        let missOffsetY = 1.5;

        // Plane intersection at target wall z = -19
        const targetPlaneZ = -19;
        const t = (targetPlaneZ - pos.z) / shootDir.z;
        if (t > 0) {
          const hitWallPoint = pos.clone().add(shootDir.clone().multiplyScalar(t));
          activeTargets.forEach((m) => {
            const dx = hitWallPoint.x - m.position.x;
            const dy = hitWallPoint.y - m.position.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < closestDist) {
              closestDist = dist;
              missOffsetX = dx;
              missOffsetY = dy;
            }
          });
        }

        registerMiss(missOffsetX, missOffsetY);
      }
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
    };
  }, [gl, scenario, tacticalMode, startCountdown, resumeGame, registerMiss]);

  // Frame Loop: WASD Physics, Counter-strafe, Boundary Clamping & Camera Orientation
  useFrame((_, delta) => {
    const pos = posRef.current;
    const vel = velRef.current;
    const currentStatus = useGameStore.getState().status;

    if (currentStatus !== 'playing') {
      vel.set(0, 0, 0);
      camera.position.copy(pos);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yawRef.current;
      camera.rotation.x = pitchRef.current;
      camera.rotation.z = 0;
      return;
    }

    // Smooth recoil recovery
    if (recoilPitchRef.current > 0) {
      recoilPitchRef.current = Math.max(0, recoilPitchRef.current - delta * 0.25);
    }

    const keys = keysRef.current;

    // Movement directions relative to camera yaw
    const forward = new THREE.Vector3(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
    const right = new THREE.Vector3(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));

    const wishDir = new THREE.Vector3(0, 0, 0);
    if (keys['KeyW']) wishDir.add(forward);
    if (keys['KeyS']) wishDir.sub(forward);
    if (keys['KeyD']) wishDir.add(right);
    if (keys['KeyA']) wishDir.sub(right);

    const hasInput = wishDir.lengthSq() > 0.001;
    if (hasInput) {
      wishDir.normalize();
      // Apply acceleration
      vel.x = wishDir.x * MOVE_SPEED;
      vel.z = wishDir.z * MOVE_SPEED;
    } else {
      // Instant friction & counter-strafe simulation (PRD 4.2.2)
      // Velocity rapidly drops to 0 when keys are released
      const decel = FRICTION * delta;
      if (Math.abs(vel.x) > decel) {
        vel.x -= Math.sign(vel.x) * decel;
      } else {
        vel.x = 0;
      }

      if (Math.abs(vel.z) > decel) {
        vel.z -= Math.sign(vel.z) * decel;
      } else {
        vel.z = 0;
      }
    }

    // Jump & Vertical Gravity (PRD 4.2.2)
    if (keys['Space'] && isGroundedRef.current) {
      vel.y = JUMP_FORCE;
      isGroundedRef.current = false;
    }

    if (!isGroundedRef.current) {
      vel.y -= GRAVITY * delta;
      pos.y += vel.y * delta;

      if (pos.y <= EYE_HEIGHT) {
        pos.y = EYE_HEIGHT;
        vel.y = 0;
        isGroundedRef.current = true;
      }
    }

    // Horizontal Position Integration
    pos.x += vel.x * delta;
    pos.z += vel.z * delta;

    // Boundary Clamping inside chamber
    pos.x = Math.max(BOUND_MIN_X, Math.min(BOUND_MAX_X, pos.x));
    pos.z = Math.max(BOUND_MIN_Z, Math.min(BOUND_MAX_Z, pos.z));

    // Update camera transform
    const totalPitch = pitchRef.current + recoilPitchRef.current;
    camera.position.copy(pos);

    // Apply Euler rotation with YXZ order for FPS mouse look
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yawRef.current;
    camera.rotation.x = totalPitch;
    camera.rotation.z = 0;

    // Report movement state to Zustand for HUD & Crosshair Spread
    const horizontalSpeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
    const isStationary = horizontalSpeed <= 0.05 && isGroundedRef.current;

    updatePlayerMovement(horizontalSpeed, isStationary, isGroundedRef.current);
  });

  return null;
};

