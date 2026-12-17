import { create } from 'zustand';

export type TrainingScenario =
  | 'classic_reflex'
  | 'gridshot'
  | 'micro_flick'
  | 'strafe_tracking'
  | 'burst_recoil';

export type GameStatus = 'idle' | 'countdown' | 'playing' | 'paused' | 'ended';

export interface ShotRecord {
  id: string;
  timeMs: number;
  hit: boolean;
  targetId: number | string;
  // Offset relative to target center normalized (-1 to 1 where 0 is center, >1 is miss)
  offsetX: number;
  offsetY: number;
  wasStationary: boolean;
  timeToHitMs?: number; // TTK for this target
}

export interface ScenarioInfo {
  id: TrainingScenario;
  name: string;
  description: string;
  badge: string;
}

export const SCENARIO_LIST: ScenarioInfo[] = [
  {
    id: 'classic_reflex',
    name: 'Classic Reflex',
    description: 'Single target appears on the wall and expires after 850 ms if missed.',
    badge: 'Flick / Reaction',
  },
  {
    id: 'gridshot',
    name: 'Gridshot (Multi-Target)',
    description: 'Four active targets on a 4x4 grid. Each hit spawns a replacement immediately.',
    badge: 'Speed / Rhythm',
  },
  {
    id: 'micro_flick',
    name: 'Micro-Flick',
    description: 'Small target spawns near center crosshair to drill fine pixel adjustments.',
    badge: 'Precision',
  },
  {
    id: 'strafe_tracking',
    name: 'Strafe Tracking',
    description: 'Two moving targets strafe horizontally with sudden direction reversals.',
    badge: 'Tracking',
  },
  {
    id: 'burst_recoil',
    name: 'Burst & Recoil Control',
    description: 'Targets require 3 hits to destroy while compensating for vertical recoil.',
    badge: 'Recoil Control',
  },
];

export interface GameState {
  status: GameStatus;
  scenario: TrainingScenario;
  sessionDuration: number; // 15, 30, 60, or 0 (endless)
  timeLeft: number;
  countdown: number; // 3, 2, 1

  score: number;
  hits: number;
  misses: number;
  streak: number;
  maxStreak: number;
  shots: ShotRecord[];

  // Realtime velocity tracking for HUD and counter-strafe
  playerSpeed: number;
  isStationary: boolean;
  isGrounded: boolean;
  runId: number;

  // Actions
  setScenario: (sc: TrainingScenario) => void;
  setSessionDuration: (dur: number) => void;
  startCountdown: () => void;
  tickCountdown: () => void;
  startGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  endGame: () => void;
  restartGame: () => void;
  decrementTime: () => void;

  registerHit: (
    targetId: number | string,
    offsetX: number,
    offsetY: number,
    ttkMs?: number
  ) => void;
  registerMiss: (offsetX: number, offsetY: number) => void;
  updatePlayerMovement: (speed: number, isStationary: boolean, isGrounded: boolean) => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  status: 'idle',
  scenario: 'gridshot',
  sessionDuration: 30,
  timeLeft: 30,
  countdown: 3,

  score: 0,
  hits: 0,
  misses: 0,
  streak: 0,
  maxStreak: 0,
  shots: [],

  playerSpeed: 0,
  isStationary: true,
  isGrounded: true,
  runId: 0,

  setScenario: (scenario) => {
    const { status, sessionDuration, runId } = get();
    set({
      scenario,
      status: status === 'idle' ? 'idle' : 'paused',
      timeLeft: sessionDuration,
      countdown: 3,
      score: 0,
      hits: 0,
      misses: 0,
      streak: 0,
      maxStreak: 0,
      shots: [],
      runId: runId + 1,
    });
  },

  setSessionDuration: (sessionDuration) => {
    set({ sessionDuration, timeLeft: sessionDuration });
  },

  startCountdown: () => {
    set({ status: 'countdown', countdown: 3 });
  },

  tickCountdown: () => {
    const next = get().countdown - 1;
    if (next <= 0) {
      get().startGame();
    } else {
      set({ countdown: next });
    }
  },

  startGame: () => {
    const { sessionDuration } = get();
    set({
      status: 'playing',
      timeLeft: sessionDuration,
      score: 0,
      hits: 0,
      misses: 0,
      streak: 0,
      maxStreak: 0,
      shots: [],
    });
  },

  pauseGame: () => {
    if (get().status === 'playing') {
      set({ status: 'paused' });
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock();
      }
    }
  },

  resumeGame: () => {
    if (get().status === 'paused') {
      set({ status: 'playing' });
    }
  },

  endGame: () => {
    set({ status: 'ended' });
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock();
    }
  },

  restartGame: () => {
    const { sessionDuration, runId } = get();
    set({
      status: 'idle',
      timeLeft: sessionDuration,
      countdown: 3,
      score: 0,
      hits: 0,
      misses: 0,
      streak: 0,
      maxStreak: 0,
      shots: [],
      runId: runId + 1,
    });
  },

  decrementTime: () => {
    const { timeLeft, sessionDuration, status } = get();
    if (status !== 'playing') return;

    if (sessionDuration === 0) {
      // Endless mode
      set({ timeLeft: timeLeft + 1 });
      return;
    }

    if (timeLeft <= 1) {
      set({ timeLeft: 0 });
      get().endGame();
    } else {
      set({ timeLeft: timeLeft - 1 });
    }
  },

  registerHit: (targetId, offsetX, offsetY, ttkMs) => {
    const { status, score, hits, streak, maxStreak, shots, isStationary } = get();
    if (status !== 'playing') return;

    const newStreak = streak + 1;
    const streakBonus = Math.floor(newStreak / 5) * 10;
    const points = 100 + streakBonus;

    const shot: ShotRecord = {
      id: Math.random().toString(36).substring(2, 9),
      timeMs: Date.now(),
      hit: true,
      targetId,
      offsetX,
      offsetY,
      wasStationary: isStationary,
      timeToHitMs: ttkMs,
    };

    set({
      score: score + points,
      hits: hits + 1,
      streak: newStreak,
      maxStreak: Math.max(maxStreak, newStreak),
      shots: [...shots, shot],
    });
  },

  registerMiss: (offsetX, offsetY) => {
    const { status, misses, score, shots, isStationary } = get();
    if (status !== 'playing') return;

    const shot: ShotRecord = {
      id: Math.random().toString(36).substring(2, 9),
      timeMs: Date.now(),
      hit: false,
      targetId: 'none',
      offsetX,
      offsetY,
      wasStationary: isStationary,
    };

    set({
      misses: misses + 1,
      streak: 0,
      score: Math.max(0, score - 20),
      shots: [...shots, shot],
    });
  },

  updatePlayerMovement: (playerSpeed, isStationary, isGrounded) => {
    set({ playerSpeed, isStationary, isGrounded });
  },
}));
