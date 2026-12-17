'use client';

import React, { useEffect, useRef, useMemo } from 'react';
import { useGameStore, SCENARIO_LIST } from '@/stores/useGameStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { computeAnalytics } from '@/utils/analytics';
import { RotateCcw, Settings } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface SummaryModalProps {
  isOpen: boolean;
  onPlayAgain: () => void;
  onOpenSettings: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  isOpen,
  onPlayAgain,
  onOpenSettings,
}) => {
  const { shots, score, sessionDuration, maxStreak, scenario, restartGame } = useGameStore();
  const { theme } = useSettingsStore();
  const isDark = theme === 'dark';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playAgainBtnRef = useRef<HTMLButtonElement | null>(null);

  const analytics = useMemo(() => {
    return computeAnalytics(shots, score, sessionDuration, maxStreak);
  }, [shots, score, sessionDuration, maxStreak]);

  const currentScenario = SCENARIO_LIST.find((s) => s.id === scenario);

  // Move keyboard focus to Play Again action when summary opens, and handle R shortcut
  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(() => {
      playAgainBtnRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'KeyR') return;
      if (document.querySelector('[aria-labelledby="settings-modal-title"]')) return;
      e.preventDefault();
      document.querySelector('canvas')?.requestPointerLock();
      onPlayAgain();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onPlayAgain]);

  // Render 2D Shot Heatmap on Canvas
  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const targetRadius = width * 0.28;

    // Theme-matched crisp canvas background
    ctx.fillStyle = isDark ? '#090E1A' : '#E2E8F0';
    ctx.fillRect(0, 0, width, height);

    // Radar axes and outer miss boundary
    ctx.strokeStyle = isDark ? '#334155' : '#94A3B8';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, height);
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, targetRadius * 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Target sphere boundary
    ctx.strokeStyle = isDark ? '#4ADE80' : '#047857';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, targetRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = isDark ? 'rgba(74, 222, 128, 0.08)' : 'rgba(4, 120, 87, 0.08)';
    ctx.beginPath();
    ctx.arc(centerX, centerY, targetRadius, 0, Math.PI * 2);
    ctx.fill();

    // Inner bullseye ring
    ctx.strokeStyle = isDark ? '#4ADE80' : '#047857';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(centerX, centerY, targetRadius * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw shot points (no neon shadow blur)
    analytics.heatmapPoints.forEach((pt) => {
      const px = centerX + (pt.x / 1.5) * targetRadius;
      const py = centerY - (pt.y / 1.5) * targetRadius;

      if (pt.hit) {
        ctx.fillStyle = isDark ? '#4ADE80' : '#047857';
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = isDark ? '#F87171' : '#B91C1C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 3, py - 3);
        ctx.lineTo(px + 3, py + 3);
        ctx.moveTo(px + 3, py - 3);
        ctx.lineTo(px - 3, py + 3);
        ctx.stroke();
      }
    });
  }, [isOpen, analytics, isDark]);

  if (!isOpen) return null;

  const hasShots = analytics.totalShots > 0;
  const chartStroke = isDark ? '#4ADE80' : '#047857';
  const chartGrid = isDark ? '#334155' : '#CBD5E1';
  const chartAxis = isDark ? '#94A3B8' : '#475569';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 select-none pointer-events-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-modal-title"
        style={{ boxShadow: 'var(--modal-shadow)' }}
        className="relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-[var(--surface-base)] border border-[var(--border-control)] rounded-lg text-[var(--text-primary)] pointer-events-auto"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 sm:px-7 py-5 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] gap-4">
          <div>
            <p className="text-xs font-semibold text-[var(--accent-text)] mb-1">
              Session Summary: {currentScenario?.name} ({sessionDuration > 0 ? `${sessionDuration}s` : 'Endless'})
            </p>
            <h2 id="summary-modal-title" className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              Run Performance Report
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => restartGame()}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-inset)] border border-[var(--border-control)] text-xs font-semibold text-[var(--text-primary)] transition-colors duration-100"
            >
              Main Menu
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[var(--surface-base)] hover:bg-[var(--surface-inset)] border border-[var(--border-control)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-2 transition-colors duration-100"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              Settings
            </button>
            <button
              ref={playAgainBtnRef}
              type="button"
              onClick={() => {
                document.querySelector('canvas')?.requestPointerLock();
                onPlayAgain();
              }}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] font-bold text-xs flex items-center gap-2 transition-colors duration-100"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Play Again (R)
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 space-y-7">
          {!hasShots ? (
            /* Honest Empty State (R-27) */
            <div className="py-10 px-6 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-center space-y-3">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                No shots recorded during this run
              </h3>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                The timer finished before any shots were fired. Start a new run and click targets in the arena to record accuracy, time-to-kill, and shot spread.
              </p>
            </div>
          ) : (
            <>
              {/* Hero Metric Band: Deliberate size hierarchy, not 4 uniform icon cards */}
              <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-baseline gap-8">
                  <div>
                    <span className="text-xs font-medium text-[var(--text-muted)] block mb-1">
                      Final Score
                    </span>
                    <span className="font-mono tabular-nums text-4xl sm:text-5xl font-bold text-[var(--accent-text)] leading-none">
                      {analytics.totalScore}
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-medium text-[var(--text-muted)] block mb-1">
                      Accuracy
                    </span>
                    <span className="font-mono tabular-nums text-3xl sm:text-4xl font-bold text-[var(--text-primary)] leading-none">
                      {analytics.accuracy}%
                    </span>
                  </div>
                </div>

                {/* Secondary Telemetry Strip */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 text-left">
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Avg TTK</dt>
                    <dd className="font-mono tabular-nums text-lg font-bold text-[var(--text-primary)]">
                      {analytics.avgTtkMs > 0 ? `${analytics.avgTtkMs} ms` : 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Targets / Sec</dt>
                    <dd className="font-mono tabular-nums text-lg font-bold text-[var(--text-primary)]">
                      {analytics.targetsPerSecond}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Hits / Misses</dt>
                    <dd className="font-mono tabular-nums text-lg font-bold text-[var(--text-primary)]">
                      <span className="text-[var(--accent-text)]">{analytics.hits}</span>
                      {' / '}
                      <span className="text-[var(--danger-text)]">{analytics.misses}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Best Streak</dt>
                    <dd className="font-mono tabular-nums text-lg font-bold text-[var(--warning-text)]">
                      {analytics.longestStreak}x
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Analytical Split: Movement Discipline vs 2D Shot Heatmap */}
              <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-7 space-y-6">
                  {/* Counter-Strafe Efficiency */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <h3 className="font-bold text-[var(--text-primary)]">
                        Counter-Strafe Discipline
                      </h3>
                      <span className="font-mono tabular-nums font-bold text-[var(--accent-text)]">
                        {analytics.counterStrafeEfficiency}% stationary
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={analytics.counterStrafeEfficiency}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Counter-strafe stationary shot percentage"
                      className="w-full h-2.5 bg-[var(--surface-inset)] border border-[var(--border-subtle)] rounded-sm overflow-hidden"
                    >
                      <div
                        className="h-full bg-[var(--accent)]"
                        style={{ width: `${analytics.counterStrafeEfficiency}%` }}
                      />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {analytics.stationaryShots} stationary shots fired vs {analytics.movingShots} shots fired while moving.
                    </p>
                  </div>

                  {/* Miss Tendency */}
                  <div className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center justify-between text-xs">
                      <h3 className="font-bold text-[var(--text-primary)]">
                        Miss Tendency (Overshoot vs Undershoot)
                      </h3>
                      <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                        {analytics.misses > 0 ? `${analytics.overshootRatio}% overshoot` : 'No misses'}
                      </span>
                    </div>
                    {analytics.misses > 0 ? (
                      <>
                        <div className="w-full h-2.5 bg-[var(--surface-inset)] border border-[var(--border-subtle)] rounded-sm flex overflow-hidden">
                          <div
                            className="h-full bg-[var(--danger-indicator)]"
                            style={{ width: `${analytics.overshootRatio}%` }}
                          />
                          <div
                            className="h-full bg-[var(--border-control)]"
                            style={{ width: `${100 - analytics.overshootRatio}%` }}
                          />
                        </div>
                        <div className="flex justify-between font-mono tabular-nums text-xs text-[var(--text-secondary)]">
                          <span>Overshoot: {analytics.overshootCount} shots</span>
                          <span>Undershoot: {analytics.undershootCount} shots</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-[var(--text-secondary)]">
                        100% of shots landed inside the target boundary.
                      </p>
                    )}
                  </div>
                </div>

                {/* 2D Shot Heatmap */}
                <div className="md:col-span-5 flex flex-col items-center p-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between w-full mb-3">
                    <h3 className="text-xs font-bold text-[var(--text-primary)]">
                      Shot Dispersion Heatmap
                    </h3>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="flex items-center gap-1.5 text-[var(--accent-text)] font-medium">
                        <span className="w-2 h-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                        Hit
                      </span>
                      <span className="flex items-center gap-1.5 text-[var(--danger-text)] font-medium">
                        <span className="w-2 h-2 rounded-full bg-[var(--danger-indicator)]" aria-hidden="true" />
                        Miss
                      </span>
                    </div>
                  </div>

                  <canvas
                    ref={canvasRef}
                    width={240}
                    height={240}
                    aria-label="2D shot dispersion heatmap showing hits and misses relative to target center"
                    className="rounded-md border border-[var(--border-control)] max-w-full h-auto"
                  />
                  <span className="text-xs text-[var(--text-muted)] mt-2.5 text-center">
                    Inner ring: 50% bullseye radius. Outer ring: miss boundary.
                  </span>
                </div>
              </section>

              {/* Score Progression Chart */}
              {analytics.timelineData.length > 1 && (
                <section className="pt-5 border-t border-[var(--border-subtle)]">
                  <h3 className="text-xs font-bold text-[var(--text-primary)] mb-3">
                    How did score progress across 3-second intervals?
                  </h3>
                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.timelineData}>
                        <defs>
                          <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={chartStroke} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={chartStroke} stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
                        <XAxis dataKey="timeSec" unit="s" stroke={chartAxis} tick={{ fontSize: 11 }} />
                        <YAxis stroke={chartAxis} tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                            borderColor: isDark ? '#64748B' : '#475569',
                            color: isDark ? '#F8FAFC' : '#0F172A',
                            fontSize: '12px',
                            borderRadius: '6px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="score"
                          stroke={chartStroke}
                          fillOpacity={1}
                          fill="url(#scoreGrad)"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
