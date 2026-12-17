import * as THREE from 'three';
import { TargetColor } from '@/stores/useSettingsStore';

// Procedurally generate a high-tech glowing cyber matcap texture
const matcapCache = new Map<string, THREE.CanvasTexture>();

export function getProceduralMatcapTexture(colorType: TargetColor, isDarkTheme: boolean = true): THREE.CanvasTexture {
  const cacheKey = `${colorType}_${isDarkTheme ? 'dark' : 'light'}`;
  if (matcapCache.has(cacheKey)) {
    return matcapCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const size = 128;
    const center = size / 2;
    const radius = size / 2;

    // Base sphere gradient
    const grad = ctx.createRadialGradient(
      center - 20,
      center - 25,
      4,
      center,
      center,
      radius
    );

    let mainColor = '#00FF66';
    let rimColor = '#00441b';
    let highlight = '#ffffff';

    if (colorType === 'cyan') {
      mainColor = '#00f0ff';
      rimColor = '#00364d';
    } else if (colorType === 'violet') {
      mainColor = '#a855f7';
      rimColor = '#3b0764';
    } else if (colorType === 'crimson') {
      mainColor = '#ef4444';
      rimColor = '#450a0a';
    } else if (colorType === 'yellow') {
      mainColor = '#facc15';
      rimColor = '#713f12';
    }

    grad.addColorStop(0, highlight);
    grad.addColorStop(0.25, mainColor);
    grad.addColorStop(0.7, rimColor);
    grad.addColorStop(1, '#050a07');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner bio-ring highlight
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center, center, radius - 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  matcapCache.set(cacheKey, texture);
  return texture;
}

