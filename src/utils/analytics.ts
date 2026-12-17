import { ShotRecord } from '@/stores/useGameStore';

export interface PostMatchAnalytics {
  totalScore: number;
  totalShots: number;
  hits: number;
  misses: number;
  accuracy: number;
  avgTtkMs: number;
  targetsPerSecond: number;
  longestStreak: number;
  counterStrafeEfficiency: number; // percentage of shots made while fully stationary
  stationaryShots: number;
  movingShots: number;
  overshootCount: number;
  undershootCount: number;
  overshootRatio: number; // overshoot / (overshoot + undershoot) in %
  heatmapPoints: Array<{ x: number; y: number; hit: boolean }>;
  timelineData: Array<{ timeSec: number; hits: number; misses: number; accuracy: number; score: number }>;
}

export function computeAnalytics(
  shots: ShotRecord[],
  totalScore: number,
  sessionDurationSec: number,
  maxStreak: number
): PostMatchAnalytics {
  const totalShots = shots.length;
  const hits = shots.filter((s) => s.hit).length;
  const misses = totalShots - hits;
  const accuracy = totalShots > 0 ? (hits / totalShots) * 100 : 0;

  // TTK (Time to Kill) - calculate average from hits with ttkMs
  const ttkList = shots.filter((s) => s.hit && s.timeToHitMs && s.timeToHitMs > 0).map((s) => s.timeToHitMs!);
  const avgTtkMs =
    ttkList.length > 0 ? Math.round(ttkList.reduce((a, b) => a + b, 0) / ttkList.length) : 0;

  // Targets per second
  const effectiveSec = Math.max(1, sessionDurationSec);
  const targetsPerSecond = Number((hits / effectiveSec).toFixed(2));

  // Counter-strafe efficiency
  const stationaryShots = shots.filter((s) => s.wasStationary).length;
  const movingShots = totalShots - stationaryShots;
  const counterStrafeEfficiency =
    totalShots > 0 ? Math.round((stationaryShots / totalShots) * 100) : 100;

  // Overshoot vs Undershoot analysis for misses
  // If offset magnitude is large (> 1.4 target radius), classified as overshoot flick.
  // If offset magnitude is between 1.0 and 1.4 (just barely missed border), classified as undershoot.
  let overshootCount = 0;
  let undershootCount = 0;

  shots.forEach((s) => {
    if (!s.hit) {
      const dist = Math.sqrt(s.offsetX * s.offsetX + s.offsetY * s.offsetY);
      if (dist >= 1.4) {
        overshootCount++;
      } else {
        undershootCount++;
      }
    }
  });

  const totalMissDirection = overshootCount + undershootCount;
  const overshootRatio =
    totalMissDirection > 0 ? Math.round((overshootCount / totalMissDirection) * 100) : 50;

  // Heatmap points (clamped between -2 and 2 for normalized visualization)
  const heatmapPoints = shots.map((s) => ({
    x: Math.max(-2, Math.min(2, s.offsetX)),
    y: Math.max(-2, Math.min(2, s.offsetY)),
    hit: s.hit,
  }));

  // Timeline buckets (every 3-5 seconds)
  const startTime = shots.length > 0 ? shots[0].timeMs : 0;
  const timelineBuckets: Record<number, { hits: number; misses: number; score: number }> = {};
  let runningScore = 0;

  shots.forEach((s) => {
    const elapsedSec = Math.floor((s.timeMs - startTime) / 3000) * 3;
    if (!timelineBuckets[elapsedSec]) {
      timelineBuckets[elapsedSec] = { hits: 0, misses: 0, score: 0 };
    }
    if (s.hit) {
      timelineBuckets[elapsedSec].hits++;
      runningScore += 100;
    } else {
      timelineBuckets[elapsedSec].misses++;
      runningScore = Math.max(0, runningScore - 20);
    }
    timelineBuckets[elapsedSec].score = runningScore;
  });

  const timelineData = Object.entries(timelineBuckets).map(([secStr, val]) => {
    const sec = parseInt(secStr, 10);
    const subTotal = val.hits + val.misses;
    return {
      timeSec: sec,
      hits: val.hits,
      misses: val.misses,
      accuracy: subTotal > 0 ? Math.round((val.hits / subTotal) * 100) : 0,
      score: val.score,
    };
  });

  return {
    totalScore,
    totalShots,
    hits,
    misses,
    accuracy: Math.round(accuracy * 10) / 10,
    avgTtkMs,
    targetsPerSecond,
    longestStreak: maxStreak,
    counterStrafeEfficiency,
    stationaryShots,
    movingShots,
    overshootCount,
    undershootCount,
    overshootRatio,
    heatmapPoints,
    timelineData,
  };
}

