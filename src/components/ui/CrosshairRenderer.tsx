'use client';

import React from 'react';
import { CrosshairConfig } from '@/stores/useSettingsStore';

export interface CrosshairRendererProps {
  config: CrosshairConfig;
  spreadOffset?: number; // extra gap added during movement/firing
  size?: number; // SVG dimension in px
  className?: string;
}

export const CrosshairRenderer: React.FC<CrosshairRendererProps> = ({
  config,
  spreadOffset = 0,
  size = 120,
  className = '',
}) => {
  const {
    length,
    thickness,
    centerGap,
    outlineOpacity,
    centerDot,
    centerDotSize,
    color,
  } = config;

  const halfSize = size / 2;
  const currentGap = Math.max(0, centerGap + spreadOffset);
  const showOutline = outlineOpacity > 0;

  // Arms dimensions
  const armLen = Math.max(0, length);
  const armThick = Math.max(1, thickness);
  const dotSize = Math.max(1, centerDotSize);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-halfSize} ${-halfSize} ${size} ${size}`}
      className={`pointer-events-none select-none ${className}`}
      style={{
        shapeRendering: 'crispEdges',
        overflow: 'visible',
      }}
    >
      {/* 1. OUTLINE LAYER (Rendered behind core lines) */}
      {showOutline && (
        <g fill="#000000" fillOpacity={outlineOpacity}>
          {/* Center Dot Outline */}
          {centerDot && (
            <rect
              x={-dotSize / 2 - 1}
              y={-dotSize / 2 - 1}
              width={dotSize + 2}
              height={dotSize + 2}
            />
          )}

          {armLen > 0 && (
            <>
              {/* Top Arm Outline */}
              <rect
                x={-armThick / 2 - 1}
                y={-currentGap - armLen - 1}
                width={armThick + 2}
                height={armLen + 2}
                style={{
                  transition: 'y 75ms ease-out',
                }}
              />

              {/* Bottom Arm Outline */}
              <rect
                x={-armThick / 2 - 1}
                y={currentGap - 1}
                width={armThick + 2}
                height={armLen + 2}
                style={{
                  transition: 'y 75ms ease-out',
                }}
              />

              {/* Left Arm Outline */}
              <rect
                x={-currentGap - armLen - 1}
                y={-armThick / 2 - 1}
                width={armLen + 2}
                height={armThick + 2}
                style={{
                  transition: 'x 75ms ease-out',
                }}
              />

              {/* Right Arm Outline */}
              <rect
                x={currentGap - 1}
                y={-armThick / 2 - 1}
                width={armLen + 2}
                height={armThick + 2}
                style={{
                  transition: 'x 75ms ease-out',
                }}
              />
            </>
          )}
        </g>
      )}

      {/* 2. CORE FOREGROUND LAYER */}
      <g fill={color}>
        {/* Center Dot */}
        {centerDot && (
          <rect
            x={-dotSize / 2}
            y={-dotSize / 2}
            width={dotSize}
            height={dotSize}
          />
        )}

        {armLen > 0 && (
          <>
            {/* Top Arm */}
            <rect
              x={-armThick / 2}
              y={-currentGap - armLen}
              width={armThick}
              height={armLen}
              style={{
                transition: 'y 75ms ease-out',
              }}
            />

            {/* Bottom Arm */}
            <rect
              x={-armThick / 2}
              y={currentGap}
              width={armThick}
              height={armLen}
              style={{
                transition: 'y 75ms ease-out',
              }}
            />

            {/* Left Arm */}
            <rect
              x={-currentGap - armLen}
              y={-armThick / 2}
              width={armLen}
              height={armThick}
              style={{
                transition: 'x 75ms ease-out',
              }}
            />

            {/* Right Arm */}
            <rect
              x={currentGap}
              y={-armThick / 2}
              width={armLen}
              height={armThick}
              style={{
                transition: 'x 75ms ease-out',
              }}
            />
          </>
        )}
      </g>
    </svg>
  );
};

