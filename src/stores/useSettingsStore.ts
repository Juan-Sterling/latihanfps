import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GamePreset } from '@/utils/sensitivity';
import { HitSoundType } from '@/utils/soundEngine';

export type TargetSize = 'small' | 'medium' | 'large';
export type TargetColor = 'acid' | 'cyan' | 'violet' | 'crimson' | 'yellow';
export type DprQuality = 'potato' | 'balanced' | 'ultra';
export type ThemeMode = 'dark' | 'light';

export interface CrosshairConfig {
  length: number;
  thickness: number;
  centerGap: number;
  outlineOpacity: number;
  centerDot: boolean;
  centerDotSize: number;
  color: string;
  dynamic: boolean;
}

export interface SettingsState {
  // Sensitivity
  gamePreset: GamePreset;
  sensitivity: number;
  setGamePreset: (preset: GamePreset) => void;
  setSensitivity: (sens: number) => void;

  // Crosshair
  crosshair: CrosshairConfig;
  setCrosshair: (config: Partial<CrosshairConfig>) => void;

  // Target
  targetSize: TargetSize;
  targetColor: TargetColor;
  setTargetSize: (size: TargetSize) => void;
  setTargetColor: (color: TargetColor) => void;

  // Audio
  hitSound: HitSoundType;
  masterVolume: number;
  setHitSound: (sound: HitSoundType) => void;
  setMasterVolume: (vol: number) => void;

  // Performance & Graphics
  dprQuality: DprQuality;
  setDprQuality: (quality: DprQuality) => void;

  // Gameplay
  tacticalMode: boolean;
  setTacticalMode: (enabled: boolean) => void;

  // Theme
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}

export const TARGET_COLORS: Record<TargetColor, { name: string; hex: string }> = {
  acid: { name: 'Signal Green', hex: '#22C55E' },
  cyan: { name: 'Electric Cyan', hex: '#00F0FF' },
  violet: { name: 'Violet', hex: '#A855F7' },
  crimson: { name: 'Crimson Red', hex: '#DC2626' },
  yellow: { name: 'Solar Yellow', hex: '#FACC15' },
};

export const TARGET_SIZES: Record<TargetSize, { name: string; radius: number }> = {
  small: { name: 'Small (Precision)', radius: 0.5 },
  medium: { name: 'Medium (Standard)', radius: 0.8 },
  large: { name: 'Large (Reflex)', radius: 1.1 },
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      gamePreset: 'valorant',
      sensitivity: 0.4,
      setGamePreset: (preset) => set({ gamePreset: preset }),
      setSensitivity: (sens) => set({ sensitivity: sens }),

      crosshair: {
        length: 8,
        thickness: 2,
        centerGap: 5,
        outlineOpacity: 0.5,
        centerDot: true,
        centerDotSize: 2,
        color: '#00FF66',
        dynamic: true,
      },
      setCrosshair: (cfg) =>
        set((state) => ({ crosshair: { ...state.crosshair, ...cfg } })),

      targetSize: 'medium',
      targetColor: 'acid',
      setTargetSize: (size) => set({ targetSize: size }),
      setTargetColor: (color) => set({ targetColor: color }),

      hitSound: 'crisp_pop',
      masterVolume: 0.6,
      setHitSound: (sound) => set({ hitSound: sound }),
      setMasterVolume: (vol) => set({ masterVolume: vol }),

      dprQuality: 'balanced',
      setDprQuality: (quality) => set({ dprQuality: quality }),

      tacticalMode: true,
      setTacticalMode: (enabled) => set({ tacticalMode: enabled }),

      theme: 'dark',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'aimtrain-3d-settings-v1',
    }
  )
);

