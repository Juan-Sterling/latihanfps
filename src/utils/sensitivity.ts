// Mouse Sensitivity Presets and Converter

export type GamePreset = 'valorant' | 'cs2' | 'overwatch' | 'apex' | 'fortnite';

export interface GamePresetInfo {
  name: string;
  yawDegrees: number; // degrees per mouse count at sensitivity 1.0
  defaultSens: number;
}

export const GAME_PRESETS: Record<GamePreset, GamePresetInfo> = {
  valorant: {
    name: 'Valorant',
    yawDegrees: 0.07,
    defaultSens: 0.4,
  },
  cs2: {
    name: 'Counter-Strike 2 / Source',
    yawDegrees: 0.022,
    defaultSens: 1.2,
  },
  apex: {
    name: 'Apex Legends',
    yawDegrees: 0.022,
    defaultSens: 1.2,
  },
  overwatch: {
    name: 'Overwatch 2',
    yawDegrees: 0.0066 * 10, // 0.066
    defaultSens: 4.0,
  },
  fortnite: {
    name: 'Fortnite (%)',
    yawDegrees: 0.005555 * 10,
    defaultSens: 8.0,
  },
};

/**
 * Converts user sensitivity in selected game scale to internal radians per mouse count.
 */
export function getRadiansPerCount(game: GamePreset, sensValue: number): number {
  const preset = GAME_PRESETS[game] || GAME_PRESETS.valorant;
  const degrees = preset.yawDegrees * sensValue;
  return (degrees * Math.PI) / 180;
}

/**
 * Convert value between game presets
 */
export function convertSensitivity(
  value: number,
  fromGame: GamePreset,
  toGame: GamePreset
): number {
  const fromPreset = GAME_PRESETS[fromGame];
  const toPreset = GAME_PRESETS[toGame];
  if (!fromPreset || !toPreset) return value;
  const effectiveDegrees = fromPreset.yawDegrees * value;
  return Number((effectiveDegrees / toPreset.yawDegrees).toFixed(3));
}

