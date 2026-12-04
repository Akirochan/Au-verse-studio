import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PROFILE_EFFECT,
  ProfileEffectIntensity,
  ProfileEffectSettings,
  ProfileEffectSize,
  ProfileEffectType,
} from '../types/moderation';
import { useStudioStore } from '../store/useStudioStore';

type DepthLayer = 0 | 1 | 2;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  flipPhase: number;
  flipSpeed: number;
  rot: number;
  vRot: number;
  color: string;
  color2: string;
  twinkleSpeed: number;
  layer: DepthLayer;
  variant: number; // shape variant (snow design, leaf species, confetti shape, etc.)
  swayAmp: number;
  popTimer?: number;
  splashY?: number;
}

interface SplashRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
  droplets: { dx: number; dy: number; vx: number; vy: number }[];
}

interface PopBurst {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ShootingMeteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AuroraBand {
  yRatio: number;
  amp: number;
  freq: number;
  phase: number;
  speed: number;
  height: number;
  colorTop: string;
  colorMid: string;
  colorBottom: string;
}

const INTENSITY_COUNTS: Record<ProfileEffectIntensity, number> = {
  low: 16,
  medium: 30,
  high: 50,
};

const SIZE_MULTIPLIERS: Record<ProfileEffectSize, number> = {
  small: 0.7,
  medium: 1.0,
  large: 1.45,
  huge: 2.0,
};

const LAYER_SCALE: Record<DepthLayer, number> = {
  0: 0.58,
  1: 0.96,
  2: 1.38,
};

const LAYER_ALPHA: Record<DepthLayer, number> = {
  0: 0.42,
  1: 0.76,
  2: 1.0,
};

const LAYER_SPEED: Record<DepthLayer, number> = {
  0: 0.62,
  1: 1.0,
  2: 1.32,
};

const SAKURA_PALETTE = [
  ['#fbcfe8', '#fdf2f8'],
  ['#f9a8d4', '#fce7f3'],
  ['#fda4af', '#fff1f2'],
  ['#f472b6', '#fbcfe8'],
];
const LEAF_PALETTE = [
  ['#f59e0b', '#fbbf24'],
  ['#ea580c', '#fb923c'],
  ['#dc2626', '#f87171'],
  ['#d97706', '#fcd34d'],
  ['#b45309', '#f59e0b'],
  ['#e11d48', '#fb7185'],
];
const CONFETTI_COLORS = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb7185'];
const HEART_PALETTE = [
  ['#fb7185', '#fecdd3'],
  ['#f43f5e', '#fda4af'],
  ['#f472b6', '#fbcfe8'],
  ['#ec4899', '#f9a8d4'],
];
const FIREFLY_COLORS = ['#fde047', '#bef264', '#6ee7b7', '#fcd34d'];
const BUTTERFLY_PALETTE = [
  ['#38bdf8', '#bae6fd'],
  ['#c084fc', '#e9d5ff'],
  ['#f472b6', '#fbcfe8'],
  ['#fbbf24', '#fef08a'],
  ['#34d399', '#a7f3d0'],
];
const LANTERN_PALETTE = [
  ['#fb923c', '#fef08a'],
  ['#f59e0b', '#fde047'],
  ['#f97316', '#fed7aa'],
  ['#fb7185', '#fde68a'],
];
const GALAXY_PALETTE = [
  ['#818cf8', '#c084fc'],
  ['#38bdf8', '#a855f7'],
  ['#f472b6', '#6366f1'],
  ['#2dd4bf', '#818cf8'],
];
const DIAMOND_PALETTE = [
  ['#e0f2fe', '#7dd3fc'],
  ['#f0abfc', '#bae6fd'],
  ['#ffffff', '#a5f3fc'],
  ['#c7d2fe', '#f5d0fe'],
];
const GOLDEN_PALETTE = [
  ['#fbbf24', '#fef08a'],
  ['#f59e0b', '#fde68a'],
  ['#d97706', '#fef9c3'],
  ['#fcd34d', '#ffffff'],
];
const FLAME_PALETTE = [
  ['#f97316', '#fde047'],
  ['#ef4444', '#fb923c'],
  ['#ea580c', '#fef08a'],
  ['#f59e0b', '#fca5a5'],
];

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickLayer(): DepthLayer {
  const r = Math.random();
  if (r < 0.3) return 0;
  if (r < 0.72) return 1;
  return 2;
}

function createParticle(
  effect: ProfileEffectType,
  w: number,
  h: number,
  sizeMul: number,
  isCompactViewport: boolean,
  accentColor?: string,
  fromEdge = false,
  fixedLayer?: DepthLayer,
  isDark = true
): Particle {
  const layer = fixedLayer ?? pickLayer();
  const baseScale = (isCompactViewport ? 0.85 : 1.0) * sizeMul * LAYER_SCALE[layer];

  switch (effect) {
    case 'snow':
      return {
        x: rand(-20, w + 20),
        y: fromEdge ? rand(-55, -12) : rand(0, h),
        vx: rand(-0.22, 0.28),
        vy: rand(0.55, 1.35) * LAYER_SPEED[layer],
        size: rand(8.5, 14.5) * baseScale,
        alpha: rand(0.65, 0.96) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.01, 0.025),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.022, 0.022),
        color: isDark ? '#ffffff' : '#0284c7',
        color2: isDark ? '#bae6fd' : '#38bdf8',
        twinkleSpeed: rand(0.012, 0.028),
        layer,
        variant: Math.floor(Math.random() * 3),
        swayAmp: rand(0.35, 0.9),
      };

    case 'sakura': {
      const pair = pick(SAKURA_PALETTE);
      return {
        x: fromEdge ? rand(-50, w * 0.95) : rand(0, w),
        y: fromEdge ? rand(-50, -12) : rand(0, h),
        vx: rand(0.28, 0.85) * LAYER_SPEED[layer],
        vy: rand(0.6, 1.35) * LAYER_SPEED[layer],
        size: rand(11, 18.5) * baseScale,
        alpha: rand(0.7, 0.95) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.022, 0.05),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.032, 0.032),
        color: pair[0],
        color2: pair[1],
        twinkleSpeed: rand(0.015, 0.03),
        layer,
        variant: Math.floor(Math.random() * 2),
        swayAmp: rand(0.45, 1.1),
      };
    }

    case 'stars':
      return {
        x: rand(12, Math.max(24, w - 12)),
        y: rand(12, Math.max(24, h - 12)),
        vx: rand(-0.08, 0.08) * LAYER_SPEED[layer],
        vy: rand(-0.08, 0.08) * LAYER_SPEED[layer],
        size: rand(7.5, 15.5) * baseScale,
        alpha: rand(0.55, 1.0) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: 0,
        flipSpeed: 0,
        rot: rand(0, Math.PI),
        vRot: rand(-0.008, 0.008),
        color: isDark
          ? Math.random() > 0.35
            ? '#fef08a'
            : accentColor || '#7dd3fc'
          : Math.random() > 0.35
            ? '#d97706'
            : accentColor || '#0284c7',
        color2: isDark ? '#ffffff' : '#6366f1',
        twinkleSpeed: rand(0.022, 0.06),
        layer,
        variant: Math.random() > 0.65 ? 1 : 0, // 0 = 4-point, 1 = 8-point
        swayAmp: 0,
      };

    case 'hearts': {
      const pair = pick(HEART_PALETTE);
      return {
        x: rand(16, Math.max(32, w - 16)),
        y: fromEdge ? h + rand(16, 48) : rand(0, h),
        vx: rand(-0.2, 0.2),
        vy: -rand(0.55, 1.25) * LAYER_SPEED[layer],
        size: rand(13, 22) * baseScale,
        alpha: rand(0.6, 0.92) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.03, 0.055),
        rot: rand(-0.25, 0.25),
        vRot: rand(-0.01, 0.01),
        color: pair[0],
        color2: pair[1],
        twinkleSpeed: rand(0.02, 0.042),
        layer,
        variant: 0,
        swayAmp: rand(0.35, 0.85),
      };
    }

    case 'leaves': {
      const pair = pick(LEAF_PALETTE);
      return {
        x: fromEdge ? rand(-45, w) : rand(0, w),
        y: fromEdge ? rand(-55, -14) : rand(0, h),
        vx: rand(-0.25, 0.78) * LAYER_SPEED[layer],
        vy: rand(0.7, 1.55) * LAYER_SPEED[layer],
        size: rand(14, 24) * baseScale,
        alpha: rand(0.7, 0.95) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.02, 0.045),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.036, 0.036),
        color: pair[0],
        color2: pair[1],
        twinkleSpeed: rand(0.015, 0.03),
        layer,
        variant: Math.floor(Math.random() * 3), // 0 maple, 1 oak, 2 birch
        swayAmp: rand(0.5, 1.2),
      };
    }

    case 'rain':
      return {
        x: rand(-20, w + 60),
        y: fromEdge ? rand(-70, -15) : rand(0, h),
        vx: -rand(1.3, 2.2) * LAYER_SPEED[layer],
        vy: rand(7.5, 12.2) * LAYER_SPEED[layer],
        size: rand(24, 46) * baseScale,
        alpha: rand(0.35, 0.75) * LAYER_ALPHA[layer],
        phase: 0,
        flipPhase: 0,
        flipSpeed: 0,
        rot: 0,
        vRot: 0,
        color: accentColor || '#7dd3fc',
        color2: '#e0f2fe',
        twinkleSpeed: 0,
        layer,
        variant: 0,
        swayAmp: 0,
        splashY: h - rand(6, Math.max(14, h * 0.14)),
      };

    case 'bubbles':
      return {
        x: rand(18, Math.max(36, w - 18)),
        y: fromEdge ? h + rand(20, 60) : rand(0, h),
        vx: rand(-0.18, 0.18),
        vy: -rand(0.5, 1.15) * LAYER_SPEED[layer],
        size: rand(11, 26) * baseScale,
        alpha: rand(0.5, 0.88) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.035, 0.065),
        rot: 0,
        vRot: 0,
        color: Math.random() > 0.4 ? '#bae6fd' : '#c7d2fe',
        color2: '#f0abfc',
        twinkleSpeed: rand(0.018, 0.036),
        layer,
        variant: 0,
        swayAmp: rand(0.3, 0.75),
        popTimer: rand(180, 480),
      };

    case 'fireflies':
      return {
        x: rand(18, Math.max(36, w - 18)),
        y: rand(18, Math.max(36, h - 18)),
        vx: rand(-0.42, 0.42) * LAYER_SPEED[layer],
        vy: rand(-0.38, 0.38) * LAYER_SPEED[layer],
        size: rand(4.5, 9.2) * baseScale,
        alpha: rand(0.55, 1.0) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.02, 0.045),
        rot: 0,
        vRot: 0,
        color: pick(FIREFLY_COLORS),
        color2: '#ffffff',
        twinkleSpeed: rand(0.025, 0.055),
        layer,
        variant: 0,
        swayAmp: rand(0.25, 0.65),
      };

    case 'shooting_stars':
      return {
        x: rand(8, Math.max(16, w - 8)),
        y: rand(8, Math.max(16, h * 0.88)),
        vx: rand(-0.03, 0.03),
        vy: rand(-0.02, 0.02),
        size: rand(3.5, 8.5) * baseScale,
        alpha: rand(0.45, 0.95) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: 0,
        flipSpeed: 0,
        rot: rand(0, Math.PI),
        vRot: rand(-0.004, 0.004),
        color: Math.random() > 0.3 ? '#e0f2fe' : '#fef08a',
        color2: '#ffffff',
        twinkleSpeed: rand(0.02, 0.05),
        layer,
        variant: Math.random() > 0.65 ? 1 : 0,
        swayAmp: 0,
      };

    case 'confetti':
      return {
        x: rand(0, w),
        y: fromEdge ? rand(-45, -10) : rand(0, h),
        vx: rand(-0.55, 0.55),
        vy: rand(1.0, 2.2) * LAYER_SPEED[layer],
        size: rand(10.5, 17.5) * baseScale,
        alpha: rand(0.75, 0.98) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.05, 0.1),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.075, 0.075),
        color: pick(CONFETTI_COLORS),
        color2: '#ffffff',
        twinkleSpeed: rand(0.035, 0.07),
        layer,
        variant: Math.floor(Math.random() * 4), // 0 rect, 1 ribbon, 2 triangle, 3 circle
        swayAmp: rand(0.45, 1.05),
      };

    case 'aurora':
      // Ambient stars behind the sweeping aurora ribbons
      return {
        x: rand(8, Math.max(16, w - 8)),
        y: rand(8, Math.max(16, h * 0.78)),
        vx: 0,
        vy: 0,
        size: rand(3.0, 7.2) * baseScale,
        alpha: rand(0.35, 0.85) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: 0,
        flipSpeed: 0,
        rot: rand(0, Math.PI),
        vRot: 0,
        color: Math.random() > 0.5 ? '#a7f3d0' : '#bae6fd',
        color2: '#ffffff',
        twinkleSpeed: rand(0.015, 0.042),
        layer,
        variant: 0,
        swayAmp: 0,
      };

    case 'butterflies': {
      const pair = pick(BUTTERFLY_PALETTE);
      const fromLeft = Math.random() > 0.45;
      return {
        x: fromEdge ? (fromLeft ? -36 : w + 36) : rand(20, Math.max(40, w - 20)),
        y: rand(h * 0.1, h * 0.9),
        vx: (fromLeft ? rand(0.65, 1.35) : -rand(0.65, 1.35)) * LAYER_SPEED[layer],
        vy: rand(-0.35, 0.28),
        size: rand(13, 21) * baseScale,
        alpha: rand(0.72, 0.98) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.14, 0.24),
        rot: 0,
        vRot: 0,
        color: pair[0],
        color2: pair[1],
        twinkleSpeed: rand(0.03, 0.055),
        layer,
        variant: Math.floor(Math.random() * 2),
        swayAmp: rand(0.45, 0.95),
      };
    }

    case 'lanterns': {
      const pair = pick(LANTERN_PALETTE);
      return {
        x: rand(24, Math.max(48, w - 24)),
        y: fromEdge ? h + rand(30, 80) : rand(0, h),
        vx: rand(-0.16, 0.16),
        vy: -rand(0.45, 0.95) * LAYER_SPEED[layer],
        size: rand(14, 24) * baseScale,
        alpha: rand(0.72, 0.96) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.06, 0.12),
        rot: rand(-0.08, 0.08),
        vRot: rand(-0.002, 0.002),
        color: pair[0],
        color2: pair[1],
        twinkleSpeed: rand(0.025, 0.05),
        layer,
        variant: 0,
        swayAmp: rand(0.25, 0.55),
      };
    }

    case 'galaxy': {
      const pair = pick(GALAXY_PALETTE);
      return {
        x: rand(12, Math.max(24, w - 12)),
        y: rand(12, Math.max(24, h - 12)),
        vx: rand(-0.18, 0.18) * LAYER_SPEED[layer],
        vy: rand(-0.14, 0.14) * LAYER_SPEED[layer],
        size: rand(4.5, 11.5) * baseScale,
        alpha: rand(0.55, 0.98) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.015, 0.032),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.012, 0.012),
        color: isDark ? pair[0] : '#6366f1',
        color2: isDark ? pair[1] : '#ec4899',
        twinkleSpeed: rand(0.022, 0.05),
        layer,
        variant: Math.floor(Math.random() * 3), // 0 glow star, 1 spiral mote, 2 mini nebula cloud
        swayAmp: rand(0.25, 0.7),
      };
    }

    case 'diamond_sparkles': {
      const pair = pick(DIAMOND_PALETTE);
      return {
        x: rand(14, Math.max(28, w - 14)),
        y: rand(14, Math.max(28, h - 14)),
        vx: rand(-0.1, 0.1) * LAYER_SPEED[layer],
        vy: rand(-0.12, 0.08) * LAYER_SPEED[layer],
        size: rand(8.5, 17.5) * baseScale,
        alpha: rand(0.65, 1.0) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.028, 0.055),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.015, 0.015),
        color: isDark ? pair[0] : '#0284c7',
        color2: isDark ? pair[1] : '#7c3aed',
        twinkleSpeed: rand(0.032, 0.068),
        layer,
        variant: Math.floor(Math.random() * 2),
        swayAmp: rand(0.15, 0.4),
      };
    }

    case 'golden_aura': {
      const pair = pick(GOLDEN_PALETTE);
      return {
        x: rand(14, Math.max(28, w - 14)),
        y: fromEdge ? h + rand(12, 42) : rand(0, h),
        vx: rand(-0.22, 0.22),
        vy: -rand(0.42, 1.05) * LAYER_SPEED[layer],
        size: rand(6.5, 14) * baseScale,
        alpha: rand(0.62, 0.98) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.025, 0.05),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.018, 0.018),
        color: isDark ? pair[0] : '#d97706',
        color2: isDark ? pair[1] : '#f59e0b',
        twinkleSpeed: rand(0.024, 0.052),
        layer,
        variant: Math.floor(Math.random() * 2), // 0 golden orb+halo, 1 crown spark
        swayAmp: rand(0.3, 0.75),
      };
    }

    case 'flame_aura': {
      const pair = pick(FLAME_PALETTE);
      return {
        x: rand(12, Math.max(24, w - 12)),
        y: fromEdge ? h + rand(10, 44) : rand(h * 0.2, h),
        vx: rand(-0.32, 0.32),
        vy: -rand(1.05, 2.35) * LAYER_SPEED[layer],
        size: rand(8, 17.5) * baseScale,
        alpha: rand(0.68, 0.98) * LAYER_ALPHA[layer],
        phase: rand(0, Math.PI * 2),
        flipPhase: rand(0, Math.PI * 2),
        flipSpeed: rand(0.05, 0.1),
        rot: rand(-0.18, 0.18),
        vRot: rand(-0.014, 0.014),
        color: pair[0],
        color2: pair[1],
        twinkleSpeed: rand(0.04, 0.085),
        layer,
        variant: Math.floor(Math.random() * 2), // 0 heat wisp flame, 1 rising ember spark
        swayAmp: rand(0.45, 1.1),
      };
    }

    default:
      return {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 0,
        alpha: 0,
        phase: 0,
        flipPhase: 0,
        flipSpeed: 0,
        rot: 0,
        vRot: 0,
        color: '#fff',
        color2: '#fff',
        twinkleSpeed: 0,
        layer: 1,
        variant: 0,
        swayAmp: 0,
      };
  }
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  variant: number,
  color: string,
  haloColor: string,
  alpha: number,
  isBackLayer: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  // Soft bokeh frost aura (also creates realistic depth blur for back layer without ctx.filter)
  const glowR = isBackLayer ? r * 1.9 : r * 1.35;
  const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, glowR);
  grad.addColorStop(0, isBackLayer ? 'rgba(255,255,255,0.45)' : 'rgba(224,242,254,0.28)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rot);
  ctx.strokeStyle = isBackLayer ? haloColor : color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.1, r * (isBackLayer ? 0.14 : 0.11));

  if (variant === 0) {
    // Classic 6-arm branched crystal
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      // Outer chevron
      ctx.moveTo(-r * 0.26, -r * 0.56);
      ctx.lineTo(0, -r * 0.76);
      ctx.lineTo(r * 0.26, -r * 0.56);
      // Inner chevron
      ctx.moveTo(-r * 0.2, -r * 0.32);
      ctx.lineTo(0, -r * 0.46);
      ctx.lineTo(r * 0.2, -r * 0.32);
      ctx.stroke();
      ctx.restore();
    }
  } else if (variant === 1) {
    // Hexagonal starplate crystal
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.38;
      const py = Math.sin(a) * r * 0.38;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.38);
      ctx.lineTo(0, -r);
      ctx.moveTo(-r * 0.2, -r * 0.72);
      ctx.lineTo(0, -r * 0.9);
      ctx.lineTo(r * 0.2, -r * 0.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.96, Math.max(1, r * 0.08), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Intricate fern dendrite
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      for (const f of [0.32, 0.56, 0.78]) {
        const span = r * (1 - f * 0.55) * 0.35;
        ctx.moveTo(-span, -r * f + span * 0.6);
        ctx.lineTo(0, -r * f);
        ctx.lineTo(span, -r * f + span * 0.6);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawShadedSakuraPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  flipPhase: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const flipScale = 0.35 + 0.65 * Math.abs(Math.cos(flipPhase));
  ctx.scale(1, flipScale);

  const grad = ctx.createLinearGradient(0, -size * 0.65, 0, size * 0.65);
  grad.addColorStop(0, color2);
  grad.addColorStop(0.55, color1);
  grad.addColorStop(1, '#f43f5e44');

  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  // Notched sakura petal silhouette
  ctx.moveTo(0, size * 0.65);
  ctx.bezierCurveTo(size * 0.68, size * 0.32, size * 0.62, -size * 0.45, size * 0.18, -size * 0.64);
  ctx.lineTo(0, -size * 0.42);
  ctx.lineTo(-size * 0.18, -size * 0.64);
  ctx.bezierCurveTo(-size * 0.62, -size * 0.45, -size * 0.68, size * 0.32, 0, size * 0.65);
  ctx.closePath();
  ctx.fill();

  // Delicate center vein highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(0.8, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.quadraticCurveTo(size * 0.05, 0, 0, -size * 0.34);
  ctx.stroke();

  ctx.restore();
}

function drawGlowingStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  variant: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Soft outer starlight glow
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.9);
  grad.addColorStop(0, 'rgba(255,255,255,0.65)');
  grad.addColorStop(0.35, color + '55');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = alpha * 0.85;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;

  const points = variant === 1 ? 8 : 4;
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const a = (i * Math.PI * 2) / points;
    const isMajor = variant === 0 || i % 2 === 0;
    const outerR = isMajor ? r : r * 0.65;
    const innerR = r * 0.22;
    const nextA = a + Math.PI / points;
    if (i === 0) ctx.moveTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
    else ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
    ctx.lineTo(Math.cos(nextA) * innerR, Math.sin(nextA) * innerR);
  }
  ctx.closePath();
  ctx.fill();

  // White hot center core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, r * 0.18), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDetailedHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  pulse: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = size * 0.56 * pulse;

  // Soft warm glow behind heart
  const glow = ctx.createRadialGradient(0, s * 0.2, s * 0.1, 0, s * 0.2, s * 1.9);
  glow.addColorStop(0, color1 + '55');
  glow.addColorStop(1, 'rgba(244,63,94,0)');
  ctx.globalAlpha = alpha * 0.6;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, s * 0.2, s * 1.9, 0, Math.PI * 2);
  ctx.fill();

  const fillGrad = ctx.createLinearGradient(-s, -s, s, s * 1.3);
  fillGrad.addColorStop(0, color2);
  fillGrad.addColorStop(0.5, color1);
  fillGrad.addColorStop(1, '#e11d48');

  ctx.globalAlpha = alpha;
  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.36);
  ctx.bezierCurveTo(-s * 0.18, -s * 0.28, -s * 1.15, -s * 0.25, -s * 1.12, s * 0.42);
  ctx.bezierCurveTo(-s * 1.08, s * 0.92, -s * 0.35, s * 1.25, 0, s * 1.55);
  ctx.bezierCurveTo(s * 0.35, s * 1.25, s * 1.08, s * 0.92, s * 1.12, s * 0.42);
  ctx.bezierCurveTo(s * 1.15, -s * 0.25, s * 0.18, -s * 0.28, 0, s * 0.36);
  ctx.closePath();
  ctx.fill();

  // Inner specular highlight
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-s * 0.48, s * 0.18, s * 0.2, s * 0.1, -0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDetailedLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  flipPhase: number,
  variant: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(flipPhase)));

  const grad = ctx.createLinearGradient(0, -size * 0.8, 0, size * 0.8);
  grad.addColorStop(0, color2);
  grad.addColorStop(1, color1);

  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;

  if (variant === 0) {
    // 5-lobe maple leaf silhouette
    const s = size * 0.72;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.22, -s * 0.45);
    ctx.lineTo(s * 0.85, -s * 0.52);
    ctx.lineTo(s * 0.48, -s * 0.05);
    ctx.lineTo(s * 0.76, s * 0.28);
    ctx.lineTo(s * 0.18, s * 0.34);
    ctx.lineTo(0, s * 0.78);
    ctx.lineTo(-s * 0.18, s * 0.34);
    ctx.lineTo(-s * 0.76, s * 0.28);
    ctx.lineTo(-s * 0.48, -s * 0.05);
    ctx.lineTo(-s * 0.85, -s * 0.52);
    ctx.lineTo(-s * 0.22, -s * 0.45);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 1) {
    // Scalloped oak leaf
    const s = size * 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.45, -s * 0.7, s * 0.35, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.7, -s * 0.22, s * 0.42, s * 0.05);
    ctx.quadraticCurveTo(s * 0.62, s * 0.35, s * 0.2, s * 0.52);
    ctx.lineTo(0, s * 0.82);
    ctx.lineTo(-s * 0.2, s * 0.52);
    ctx.quadraticCurveTo(-s * 0.62, s * 0.35, -s * 0.42, s * 0.05);
    ctx.quadraticCurveTo(-s * 0.7, -s * 0.22, -s * 0.35, -s * 0.42);
    ctx.quadraticCurveTo(-s * 0.45, -s * 0.7, 0, -s);
    ctx.closePath();
    ctx.fill();
  } else {
    // Classic pointed birch/elm leaf
    const s = size * 0.76;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.35, s * 0.65, s * 0.45, 0, s * 0.75);
    ctx.bezierCurveTo(-s * 0.65, s * 0.45, -s * 0.75, -s * 0.35, 0, -s);
    ctx.closePath();
    ctx.fill();
  }

  // Stem & central midrib vein
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = Math.max(0.9, size * 0.055);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.92);
  ctx.lineTo(0, -size * 0.55);
  ctx.stroke();

  ctx.restore();
}

function drawArticulatedButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  headingAngle: number,
  flap: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(headingAngle + Math.PI / 2);

  // Soft fairy glow
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.45);
  glow.addColorStop(0, color2 + '44');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.45, 0, Math.PI * 2);
  ctx.fill();

  const wingSpanX = Math.max(0.24, flap);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir * wingSpanX, 1);

    const wGrad = ctx.createLinearGradient(0, -size * 0.75, size * 0.95, size * 0.75);
    wGrad.addColorStop(0, color2);
    wGrad.addColorStop(0.55, color1);
    wGrad.addColorStop(1, '#1e293b99');

    ctx.globalAlpha = alpha * 0.92;
    ctx.fillStyle = wGrad;

    // Upper forewing
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.15);
    ctx.bezierCurveTo(size * 0.55, -size * 1.05, size * 1.25, -size * 0.65, size * 0.98, 0.05 * size);
    ctx.bezierCurveTo(size * 0.65, size * 0.25, size * 0.25, size * 0.1, 0, size * 0.05);
    ctx.closePath();
    ctx.fill();

    // Lower hindwing
    ctx.beginPath();
    ctx.moveTo(0, size * 0.02);
    ctx.bezierCurveTo(size * 0.82, size * 0.05, size * 0.85, size * 0.85, size * 0.25, size * 0.88);
    ctx.bezierCurveTo(size * 0.08, size * 0.72, 0, size * 0.35, 0, size * 0.02);
    ctx.closePath();
    ctx.fill();

    // Iridescent wing dot highlights
    ctx.globalAlpha = alpha * 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(size * 0.62, -size * 0.36, size * 0.09, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Slender thorax & antennae
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#f8fafc';
  ctx.fillStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1, size * 0.08);
  ctx.beginPath();
  ctx.ellipse(0, size * 0.06, size * 0.075, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = Math.max(0.8, size * 0.045);
  ctx.beginPath();
  ctx.moveTo(-size * 0.03, -size * 0.32);
  ctx.quadraticCurveTo(-size * 0.18, -size * 0.62, -size * 0.28, -size * 0.58);
  ctx.moveTo(size * 0.03, -size * 0.32);
  ctx.quadraticCurveTo(size * 0.18, -size * 0.62, size * 0.28, -size * 0.58);
  ctx.stroke();

  ctx.restore();
}

function drawFloatingLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  flickerPhase: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const w = size * 0.78;
  const h = size * 1.12;
  const flicker = 0.88 + 0.16 * Math.sin(flickerPhase);

  // Wide warm ambient halo
  const halo = ctx.createRadialGradient(0, h * 0.15, w * 0.1, 0, h * 0.05, size * 2.1 * flicker);
  halo.addColorStop(0, color2 + '66');
  halo.addColorStop(0.45, color1 + '28');
  halo.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.globalAlpha = alpha * 0.85;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, h * 0.05, size * 2.1 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Paper lantern tapered body
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.5);
  bodyGrad.addColorStop(0, color1);
  bodyGrad.addColorStop(0.65, color2);
  bodyGrad.addColorStop(1, '#fffbeb');

  ctx.globalAlpha = alpha;
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.38, -h * 0.52);
  ctx.quadraticCurveTo(0, -h * 0.64, w * 0.38, -h * 0.52);
  ctx.quadraticCurveTo(w * 0.56, -h * 0.1, w * 0.3, h * 0.48);
  ctx.lineTo(-w * 0.3, h * 0.48);
  ctx.quadraticCurveTo(-w * 0.56, -h * 0.1, -w * 0.38, -h * 0.52);
  ctx.closePath();
  ctx.fill();

  // Subtle bamboo ribs
  ctx.strokeStyle = 'rgba(180,83,9,0.45)';
  ctx.lineWidth = Math.max(0.8, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.57);
  ctx.lineTo(0, h * 0.48);
  ctx.moveTo(-w * 0.42, -h * 0.05);
  ctx.quadraticCurveTo(0, h * 0.02, w * 0.42, -h * 0.05);
  ctx.stroke();

  // Bottom rim + flickering flame core
  ctx.strokeStyle = 'rgba(120,53,15,0.7)';
  ctx.lineWidth = Math.max(1.1, size * 0.075);
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, h * 0.48);
  ctx.lineTo(w * 0.3, h * 0.48);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = alpha * flicker;
  ctx.beginPath();
  ctx.ellipse(0, h * 0.36, w * 0.14 * flicker, h * 0.12 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDiamondSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  twinkle: number,
  variant: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Soft prismatic outer halo
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.45);
  halo.addColorStop(0, color1 + 'aa');
  halo.addColorStop(0.45, color2 + '40');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = alpha * (0.45 + 0.55 * twinkle);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.45, 0, Math.PI * 2);
  ctx.fill();

  const w = size * 0.58;
  const h = size * 0.86;
  ctx.globalAlpha = alpha * (0.65 + 0.35 * twinkle);

  if (variant === 0) {
    // Faceted lozenge diamond
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(w, 0);
    ctx.lineTo(0, h);
    ctx.lineTo(-w, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-w, -h, w, h);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, color1);
    grad.addColorStop(1, color2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(0.8, size * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(0, h);
    ctx.moveTo(-w, 0);
    ctx.lineTo(w, 0);
    ctx.stroke();
  } else {
    // 4-point prismatic glint crystal
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? size * 0.92 : size * 0.22;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color2;
    ctx.lineWidth = Math.max(0.7, size * 0.05);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGoldenAuraMote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  pulse: number,
  variant: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Warm radiant halo
  const haloR = size * (2.2 + pulse * 0.7);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.22, color2);
  halo.addColorStop(0.55, color1 + '55');
  halo.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 1) {
    // Tiny gilded 4-point star core
    ctx.rotate(rot);
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? size * 0.72 : size * 0.18;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // Rising gold aura ring
    ctx.strokeStyle = color2;
    ctx.lineWidth = Math.max(0.9, size * 0.08);
    ctx.globalAlpha = alpha * 0.65;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.85, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFlameAuraParticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  flicker: number,
  variant: number,
  color1: string,
  color2: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const glowR = size * (1.8 + flicker * 0.5);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
  glow.addColorStop(0, color2 + 'dd');
  glow.addColorStop(0.45, color1 + '66');
  glow.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.globalAlpha = alpha * 0.85;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 0) {
    // Buoyant teardrop heat wisp
    const h = size * (1.1 + flicker * 0.28);
    const w = size * 0.52;
    const grad = ctx.createLinearGradient(0, -h, 0, h * 0.55);
    grad.addColorStop(0, color1);
    grad.addColorStop(0.55, color2);
    grad.addColorStop(1, '#fffbeb');

    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(w, -h * 0.08, 0, h * 0.58);
    ctx.quadraticCurveTo(-w, -h * 0.08, 0, -h);
    ctx.closePath();
    ctx.fill();
  } else {
    // Hot glowing ember spark
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.4, size * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function ProfileEffectsOverlay({
  settings,
  accentColor,
  variant = 'scoped',
  burstTrigger = 0,
  bypassGlobalHide = false,
  className = '',
}: {
  settings?: ProfileEffectSettings | null;
  accentColor?: string;
  variant?: 'scoped' | 'fullscreen';
  burstTrigger?: number;
  bypassGlobalHide?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hideAllProfileEffects = useStudioStore((s) => s.hideAllProfileEffects);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return true;
    return document.documentElement.classList.contains('dark');
  });
  const [burstActive, setBurstActive] = useState(false);

  const normalizedSettings: ProfileEffectSettings = useMemo(
    () => ({
      ...DEFAULT_PROFILE_EFFECT,
      ...(settings || {}),
    }),
    [settings]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const syncTheme = () => setIsDark(document.documentElement.classList.contains('dark'));
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!burstTrigger || !normalizedSettings.confettiOnAchievement) return;
    setBurstActive(true);
    const t = window.setTimeout(() => setBurstActive(false), 3800);
    return () => window.clearTimeout(t);
  }, [burstTrigger, normalizedSettings.confettiOnAchievement]);

  const effectiveEffect: ProfileEffectType =
    hideAllProfileEffects && !bypassGlobalHide
      ? 'none'
      : burstActive
        ? 'confetti'
        : normalizedSettings.enabled
          ? normalizedSettings.effect
          : 'none';

  useEffect(() => {
    if (effectiveEffect === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let isCompactViewport = false;
    let isWeakDevice = false;
    let particles: Particle[] = [];
    let splashes: SplashRipple[] = [];
    let popBursts: PopBurst[] = [];
    let meteors: ShootingMeteor[] = [];
    let auroraBands: AuroraBand[] = [];
    let nextMeteorAt = Date.now() + rand(900, 2200);
    let lastTime = performance.now();
    let elapsedSec = 0;

    const reducedMode = normalizedSettings.respectReducedMotion && prefersReducedMotion;
    const sizeMul = SIZE_MULTIPLIERS[normalizedSettings.size] || 1.0;
    const intensityBase = burstActive
      ? 48
      : INTENSITY_COUNTS[normalizedSettings.intensity] || 30;

    const rebuildSizeAndParticles = () => {
      const parent = canvas.parentElement;
      const rect =
        variant === 'fullscreen'
          ? { width: window.innerWidth, height: window.innerHeight }
          : parent
            ? parent.getBoundingClientRect()
            : { width: 640, height: 480 };

      width = Math.max(120, Math.floor(rect.width));
      height = Math.max(120, Math.floor(rect.height));
      isCompactViewport = window.innerWidth < 768 || width < 480;

      const hwThreads =
        typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
      const devMem =
        typeof navigator !== 'undefined'
          ? (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
          : 8;
      isWeakDevice = isCompactViewport || hwThreads <= 4 || devMem <= 4;

      const dpr = Math.min(window.devicePixelRatio || 1, isWeakDevice ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let targetCount = isWeakDevice ? Math.ceil(intensityBase * 0.58) : intensityBase;
      if (effectiveEffect === 'lanterns' || effectiveEffect === 'butterflies') {
        targetCount = Math.max(6, Math.round(targetCount * 0.55));
      } else if (effectiveEffect === 'aurora' || effectiveEffect === 'galaxy') {
        targetCount = Math.max(12, Math.round(targetCount * 0.85));
      } else if (effectiveEffect === 'rain') {
        targetCount = Math.round(targetCount * 1.25);
      }

      if (variant === 'scoped' && width * height < 150_000) {
        targetCount = Math.min(targetCount, 24);
      }
      if (reducedMode) {
        targetCount = Math.min(targetCount, 8);
      }

      // Create particles sorted by depth layer (0 -> 1 -> 2)
      particles = Array.from({ length: targetCount }, () =>
        createParticle(effectiveEffect, width, height, sizeMul, isCompactViewport, accentColor, false, undefined, isDark)
      ).sort((a, b) => a.layer - b.layer);

      splashes = [];
      popBursts = [];

      if (effectiveEffect === 'aurora') {
        const desiredBands =
          normalizedSettings.intensity === 'low'
            ? 1
            : normalizedSettings.intensity === 'medium'
              ? 2
              : 3;
        const bandCount = isWeakDevice ? Math.min(2, desiredBands) : desiredBands;
        const allBands: AuroraBand[] = [
          {
            yRatio: 0.2,
            amp: Math.max(18, height * 0.075),
            freq: 0.0045,
            phase: 0,
            speed: 0.45,
            height: Math.max(70, height * 0.34) * Math.min(1.4, sizeMul * 0.9),
            colorTop: 'rgba(16, 185, 129, 0)',
            colorMid: 'rgba(52, 211, 153, 0.42)',
            colorBottom: 'rgba(56, 189, 248, 0.14)',
          },
          {
            yRatio: 0.3,
            amp: Math.max(22, height * 0.085),
            freq: 0.0036,
            phase: 2.1,
            speed: -0.35,
            height: Math.max(80, height * 0.38) * Math.min(1.4, sizeMul * 0.9),
            colorTop: 'rgba(167, 139, 250, 0)',
            colorMid: 'rgba(139, 92, 246, 0.34)',
            colorBottom: 'rgba(45, 212, 191, 0.12)',
          },
          {
            yRatio: 0.16,
            amp: Math.max(14, height * 0.06),
            freq: 0.0062,
            phase: 4.2,
            speed: 0.62,
            height: Math.max(60, height * 0.28) * Math.min(1.4, sizeMul * 0.9),
            colorTop: 'rgba(56, 189, 248, 0)',
            colorMid: 'rgba(34, 211, 238, 0.36)',
            colorBottom: 'rgba(16, 185, 129, 0.08)',
          },
        ];
        auroraBands = allBands.slice(0, bandCount);
      } else {
        auroraBands = [];
      }
    };

    rebuildSizeAndParticles();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && variant === 'scoped' && canvas.parentElement) {
      resizeObserver = new ResizeObserver(() => rebuildSizeAndParticles());
      resizeObserver.observe(canvas.parentElement);
    }
    window.addEventListener('resize', rebuildSizeAndParticles);

    const speedMul =
      Math.max(0.35, Math.min(2.2, normalizedSettings.speed || 1)) * (reducedMode ? 0.32 : 1);
    const masterOpacity = Math.max(0.15, Math.min(1, normalizedSettings.opacity ?? 0.78));

    const tick = (now: number) => {
      if (document.visibilityState !== 'visible') {
        rafId = 0;
        return;
      }

      const dt = Math.min(2.4, Math.max(0.2, (now - lastTime) / 16.667));
      lastTime = now;
      elapsedSec += (dt / 60) * speedMul;

      ctx.clearRect(0, 0, width, height);

      // Gentle ambient wind gust
      const wind =
        (Math.sin(elapsedSec * 0.45) * 0.6 + Math.cos(elapsedSec * 0.92) * 0.4) * 0.55;

      // 1. Aurora Curtains Background (when aurora active)
      if (effectiveEffect === 'aurora') {
        for (const band of auroraBands) {
          const baseY = height * band.yRatio;
          const stepX = isWeakDevice ? 28 : 18;
          const topPts: { x: number; y: number }[] = [];
          const botPts: { x: number; y: number }[] = [];

          for (let x = 0; x <= width + stepX; x += stepX) {
            const wave =
              Math.sin(x * band.freq + elapsedSec * band.speed + band.phase) * band.amp +
              Math.cos(x * band.freq * 1.9 - elapsedSec * band.speed * 0.7) * (band.amp * 0.42);
            const curtainShift = Math.sin(x * 0.015 + elapsedSec * 1.1) * 12;
            topPts.push({ x, y: baseY + wave });
            botPts.push({ x, y: baseY + wave + band.height + curtainShift });
          }

          const g = ctx.createLinearGradient(0, baseY - band.amp, 0, baseY + band.height + band.amp);
          g.addColorStop(0, band.colorTop);
          g.addColorStop(0.45, band.colorMid);
          g.addColorStop(0.85, band.colorBottom);
          g.addColorStop(1, 'rgba(0,0,0,0)');

          ctx.save();
          ctx.globalAlpha = masterOpacity * (reducedMode ? 0.65 : 0.95);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(topPts[0].x, topPts[0].y);
          for (let k = 1; k < topPts.length; k++) ctx.lineTo(topPts[k].x, topPts[k].y);
          for (let k = botPts.length - 1; k >= 0; k--) ctx.lineTo(botPts[k].x, botPts[k].y);
          ctx.closePath();
          ctx.fill();

          // Subtle shimmering vertical rays
          const rayStep = isWeakDevice ? 4 : 3;
          ctx.strokeStyle = band.colorMid;
          ctx.lineWidth = 1.6;
          for (let k = 0; k < topPts.length; k += rayStep) {
            const shimmer = 0.25 + 0.75 * Math.abs(Math.sin(elapsedSec * 1.2 + k * 0.7));
            ctx.globalAlpha = masterOpacity * 0.22 * shimmer;
            ctx.beginPath();
            ctx.moveTo(topPts[k].x, topPts[k].y + 8);
            ctx.lineTo(botPts[k].x, botPts[k].y - 12);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 1b. Galaxy Cosmic Nebula Backdrop (when galaxy active)
      if (effectiveEffect === 'galaxy') {
        const nebulaPoints = [
          { rx: 0.28, ry: 0.34, r: Math.max(width, height) * 0.38, c1: isDark ? 'rgba(99,102,241,0.22)' : 'rgba(99,102,241,0.14)', c2: 'rgba(168,85,247,0)' },
          { rx: 0.72, ry: 0.55, r: Math.max(width, height) * 0.42, c1: isDark ? 'rgba(236,72,153,0.16)' : 'rgba(236,72,153,0.1)', c2: 'rgba(56,189,248,0)' },
          { rx: 0.5, ry: 0.25, r: Math.max(width, height) * 0.32, c1: isDark ? 'rgba(45,212,191,0.14)' : 'rgba(14,165,233,0.1)', c2: 'rgba(0,0,0,0)' },
        ];
        for (let n = 0; n < nebulaPoints.length; n++) {
          const nb = nebulaPoints[n];
          const nx = width * nb.rx + Math.sin(elapsedSec * 0.35 + n * 2.1) * 18;
          const ny = height * nb.ry + Math.cos(elapsedSec * 0.28 + n * 1.7) * 14;
          const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nb.r);
          ng.addColorStop(0, nb.c1);
          ng.addColorStop(1, nb.c2);
          ctx.save();
          ctx.globalAlpha = masterOpacity;
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(nx, ny, nb.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 1c. Warm Golden Aura / Flame Aura Ambient Rim Glow
      if (effectiveEffect === 'golden_aura' || effectiveEffect === 'flame_aura') {
        const edgeGrad = ctx.createLinearGradient(0, height, 0, height * 0.45);
        if (effectiveEffect === 'golden_aura') {
          edgeGrad.addColorStop(0, isDark ? 'rgba(251,191,36,0.16)' : 'rgba(217,119,6,0.12)');
          edgeGrad.addColorStop(1, 'rgba(251,191,36,0)');
        } else {
          edgeGrad.addColorStop(0, isDark ? 'rgba(249,115,22,0.18)' : 'rgba(234,88,12,0.12)');
          edgeGrad.addColorStop(1, 'rgba(239,68,68,0)');
        }
        ctx.save();
        ctx.globalAlpha = masterOpacity * (0.7 + 0.3 * Math.sin(elapsedSec * 2));
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(0, height * 0.4, width, height * 0.6);
        ctx.restore();
      }

      // 2. Depth-Sorted Particle Loop
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += p.twinkleSpeed * speedMul * dt;
        p.flipPhase += p.flipSpeed * speedMul * dt;
        p.rot += p.vRot * speedMul * dt;

        if (effectiveEffect === 'snow') {
          p.x += (p.vx + wind * 0.65 * LAYER_SPEED[p.layer] + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y > height + p.size * 2) {
            Object.assign(
              p,
              createParticle('snow', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer, isDark)
            );
          }
          if (p.x > width + p.size * 2) p.x = -p.size * 2;
          if (p.x < -p.size * 2) p.x = width + p.size * 2;

          drawSnowflake(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot,
            p.variant,
            p.color,
            p.color2,
            p.alpha * masterOpacity,
            p.layer === 0
          );
        } else if (effectiveEffect === 'sakura') {
          p.x += (p.vx + wind * 0.9 * LAYER_SPEED[p.layer] + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y > height + p.size * 2 || p.x > width + p.size * 3 || p.x < -p.size * 3) {
            Object.assign(
              p,
              createParticle('sakura', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }
          drawShadedSakuraPetal(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot,
            p.flipPhase,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        } else if (effectiveEffect === 'stars' || effectiveEffect === 'aurora') {
          p.x += p.vx * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(p.phase));
          drawGlowingStar(
            ctx,
            p.x,
            p.y,
            p.size * (0.75 + twinkle * 0.4),
            p.rot,
            p.variant,
            p.color,
            p.alpha * twinkle * masterOpacity
          );
        } else if (effectiveEffect === 'hearts') {
          p.x += (p.vx + wind * 0.3 + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y < -p.size * 2.5) {
            Object.assign(
              p,
              createParticle('hearts', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }
          const pulse = 0.88 + 0.16 * Math.sin(p.flipPhase);
          drawDetailedHeart(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot + Math.sin(p.phase) * 0.16,
            pulse,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        } else if (effectiveEffect === 'leaves') {
          p.x += (p.vx + wind * 1.15 * LAYER_SPEED[p.layer] + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y > height + p.size * 2.5 || p.x > width + p.size * 3 || p.x < -p.size * 3) {
            Object.assign(
              p,
              createParticle('leaves', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }
          drawDetailedLeaf(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot,
            p.flipPhase,
            p.variant,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        } else if (effectiveEffect === 'rain') {
          p.x += (p.vx + wind * 0.4) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          const targetSplashY = p.splashY ?? height - 10;

          if (p.y + p.size >= targetSplashY) {
            // Spawn rain splash ripple + micro droplets
            if (!reducedMode && splashes.length < (isWeakDevice ? 14 : 28) && p.layer >= 1) {
              splashes.push({
                x: p.x + p.vx * 1.3,
                y: targetSplashY,
                r: 2 * sizeMul,
                maxR: rand(10, 18) * sizeMul * LAYER_SCALE[p.layer],
                alpha: p.alpha * 0.9,
                color: p.color2,
                droplets: [
                  { dx: 0, dy: 0, vx: rand(-1.4, -0.4), vy: rand(-2.4, -1.2) },
                  { dx: 0, dy: 0, vx: rand(0.4, 1.4), vy: rand(-2.4, -1.2) },
                ],
              });
            }
            Object.assign(
              p,
              createParticle('rain', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }

          const endX = p.x + p.vx * 1.35;
          const endY = p.y + p.size;
          const grad = ctx.createLinearGradient(p.x, p.y, endX, endY);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(0.75, p.color);
          grad.addColorStop(1, p.color2);

          ctx.globalAlpha = p.alpha * masterOpacity;
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(1.2, 1.5 * sizeMul * LAYER_SCALE[p.layer]);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(endX, endY);
          ctx.stroke();
        } else if (effectiveEffect === 'bubbles') {
          p.x += (p.vx + wind * 0.35 + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.popTimer !== undefined) p.popTimer -= speedMul * dt;

          const shouldPop =
            p.y < -p.size * 1.5 ||
            (p.popTimer !== undefined && p.popTimer <= 0 && p.y < height * 0.85);

          if (shouldPop) {
            if (p.y > 0 && !reducedMode && popBursts.length < 18) {
              popBursts.push({
                x: p.x,
                y: p.y,
                r: p.size,
                life: 0,
                maxLife: 18,
                color: p.color,
              });
            }
            Object.assign(
              p,
              createParticle('bubbles', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }

          // Wobbling elliptical bubble
          const wobX = 1 + 0.08 * Math.sin(p.flipPhase);
          const wobY = 1 - 0.08 * Math.sin(p.flipPhase);
          const rx = p.size * wobX;
          const ry = p.size * wobY;

          ctx.save();
          ctx.translate(p.x, p.y);

          // Soft iridescent translucent interior
          const bGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.25, rx * 0.1, 0, 0, Math.max(rx, ry));
          bGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
          bGrad.addColorStop(0.75, p.color + '18');
          bGrad.addColorStop(1, p.color2 + '45');

          ctx.globalAlpha = p.alpha * masterOpacity;
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Rim
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.1, p.size * 0.075);
          ctx.stroke();

          // Curved crescent specular highlight
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = p.alpha * 0.85 * masterOpacity;
          ctx.lineWidth = Math.max(1.2, p.size * 0.11);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(rx, ry) * 0.68, Math.PI * 1.12, Math.PI * 1.48);
          ctx.stroke();

          // Tiny secondary glint
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(rx * 0.38, ry * 0.38, Math.max(1.2, p.size * 0.08), 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        } else if (effectiveEffect === 'fireflies') {
          p.x += (p.vx + Math.cos(p.phase * 0.7) * p.swayAmp + Math.sin(p.flipPhase) * 0.22) * speedMul * dt;
          p.y += (p.vy + Math.sin(p.phase * 0.9) * p.swayAmp) * speedMul * dt;
          if (p.x < 12 || p.x > width - 12) p.vx *= -1;
          if (p.y < 12 || p.y > height - 12) p.vy *= -1;

          const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.phase));
          const auraR = p.size * (3.6 + glow * 1.2);

          ctx.save();
          const rad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, auraR);
          rad.addColorStop(0, '#ffffff');
          rad.addColorStop(0.18, p.color);
          rad.addColorStop(0.5, p.color + '44');
          rad.addColorStop(1, 'rgba(253,224,71,0)');

          ctx.globalAlpha = p.alpha * glow * masterOpacity;
          ctx.fillStyle = rad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (effectiveEffect === 'shooting_stars') {
          const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(p.phase));
          drawGlowingStar(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot,
            p.variant,
            p.color,
            p.alpha * twinkle * masterOpacity * 0.75
          );
        } else if (effectiveEffect === 'confetti') {
          p.x += (p.vx + wind * 0.8 + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y > height + p.size * 2) {
            Object.assign(
              p,
              createParticle('confetti', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha * masterOpacity;
          ctx.fillStyle = p.color;
          const flipY = Math.cos(p.flipPhase);

          if (p.variant === 0) {
            // Rect fluttering in 3D
            const hRect = Math.max(1.8, p.size * 0.56 * Math.abs(flipY));
            ctx.fillRect(-p.size * 0.55, -hRect * 0.5, p.size * 1.1, hRect);
          } else if (p.variant === 1) {
            // Curling ribbon
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(2.2, p.size * 0.24);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-p.size * 0.75, 0);
            ctx.quadraticCurveTo(0, Math.sin(p.flipPhase) * p.size * 0.55, p.size * 0.75, 0);
            ctx.stroke();
          } else if (p.variant === 2) {
            // Triangle pennant
            ctx.scale(1, Math.max(0.25, Math.abs(flipY)));
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 0.55);
            ctx.lineTo(p.size * 0.5, p.size * 0.45);
            ctx.lineTo(-p.size * 0.5, p.size * 0.45);
            ctx.closePath();
            ctx.fill();
          } else {
            // Circle disk
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.36, Math.max(1.5, p.size * 0.36 * Math.abs(flipY)), 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (effectiveEffect === 'butterflies') {
          const flutterY = Math.sin(p.phase * 1.4) * p.swayAmp;
          p.x += p.vx * speedMul * dt;
          p.y += (p.vy + flutterY) * speedMul * dt;

          if (p.x < -55 || p.x > width + 55 || p.y < -55 || p.y > height + 55) {
            Object.assign(
              p,
              createParticle('butterflies', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }

          const heading = Math.atan2(p.vy + flutterY, p.vx);
          const flap = 0.22 + 0.78 * Math.abs(Math.sin(p.flipPhase));
          drawArticulatedButterfly(
            ctx,
            p.x,
            p.y,
            p.size,
            heading,
            flap,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        } else if (effectiveEffect === 'lanterns') {
          p.x += (p.vx + wind * 0.32 + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y < -p.size * 2.4) {
            Object.assign(
              p,
              createParticle('lanterns', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer)
            );
          }
          drawFloatingLantern(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot + Math.sin(p.phase) * 0.05,
            p.flipPhase,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        } else if (effectiveEffect === 'galaxy') {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const dx = p.x - cx;
          const dy = p.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const swirlAngle = 0.0022 * LAYER_SPEED[p.layer] * speedMul * dt;
          p.x = cx + dx * Math.cos(swirlAngle) - dy * Math.sin(swirlAngle) + p.vx * speedMul * dt;
          p.y = cy + dx * Math.sin(swirlAngle) + dy * Math.cos(swirlAngle) + p.vy * speedMul * dt;
          if (p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30 || dist > Math.max(width, height)) {
            p.x = rand(12, Math.max(24, width - 12));
            p.y = rand(12, Math.max(24, height - 12));
          }
          const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase));
          drawGlowingStar(
            ctx,
            p.x,
            p.y,
            p.size * (0.8 + twinkle * 0.35),
            p.rot,
            p.variant === 1 ? 1 : 0,
            p.color,
            p.alpha * twinkle * masterOpacity
          );
        } else if (effectiveEffect === 'diamond_sparkles') {
          p.x += (p.vx + Math.sin(p.phase) * p.swayAmp * 0.35) * speedMul * dt;
          p.y += (p.vy + Math.cos(p.phase) * p.swayAmp * 0.25) * speedMul * dt;
          if (p.x < 10 || p.x > width - 10) p.vx *= -1;
          if (p.y < 10 || p.y > height - 10) p.vy *= -1;
          const twinkle = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(p.phase), 1.6);
          drawDiamondSparkle(
            ctx,
            p.x,
            p.y,
            p.size * (0.85 + twinkle * 0.3),
            p.rot,
            twinkle,
            p.variant,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        } else if (effectiveEffect === 'golden_aura') {
          p.x += (p.vx + wind * 0.4 + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y < -p.size * 2.5) {
            Object.assign(
              p,
              createParticle('golden_aura', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer, isDark)
            );
          }
          const pulse = 0.5 + 0.5 * Math.sin(p.phase);
          drawGoldenAuraMote(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot,
            pulse,
            p.variant,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        } else if (effectiveEffect === 'flame_aura') {
          p.x += (p.vx + wind * 0.5 + Math.sin(p.phase) * p.swayAmp) * speedMul * dt;
          p.y += p.vy * speedMul * dt;
          if (p.y < -p.size * 2.8) {
            Object.assign(
              p,
              createParticle('flame_aura', width, height, sizeMul, isCompactViewport, accentColor, true, p.layer, isDark)
            );
          }
          const flicker = 0.5 + 0.5 * Math.sin(p.flipPhase);
          drawFlameAuraParticle(
            ctx,
            p.x,
            p.y,
            p.size,
            p.rot + Math.sin(p.phase) * 0.14,
            flicker,
            p.variant,
            p.color,
            p.color2,
            p.alpha * masterOpacity
          );
        }
      }

      // 3. Rain Splash Ripples + Droplets
      if (effectiveEffect === 'rain' && splashes.length > 0) {
        splashes = splashes.filter((s) => {
          s.r += 0.9 * speedMul * dt;
          s.alpha *= Math.pow(0.91, dt);
          if (s.r >= s.maxR || s.alpha < 0.04) return false;

          ctx.save();
          ctx.globalAlpha = s.alpha * masterOpacity;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = Math.max(0.9, 1.2 * sizeMul);
          ctx.beginPath();
          ctx.ellipse(s.x, s.y, s.r, s.r * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = s.color;
          for (const d of s.droplets) {
            d.dx += d.vx * speedMul * dt;
            d.dy += d.vy * speedMul * dt;
            d.vy += 0.16 * speedMul * dt;
            ctx.beginPath();
            ctx.arc(s.x + d.dx, s.y + d.dy, Math.max(1, 1.3 * sizeMul), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          return true;
        });
      }

      // 4. Bubble Pop Burst Rings
      if (effectiveEffect === 'bubbles' && popBursts.length > 0) {
        popBursts = popBursts.filter((b) => {
          b.life += speedMul * dt;
          const t = b.life / b.maxLife;
          if (t >= 1) return false;

          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.globalAlpha = (1 - t) * 0.85 * masterOpacity;
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, b.r * (1 + t * 0.55), 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          return true;
        });
      }

      // 5. Long Luminous Shooting Star Meteors
      if (effectiveEffect === 'shooting_stars') {
        const nowMs = Date.now();
        const maxConcurrent = isWeakDevice ? 2 : 3;
        if (!reducedMode && nowMs >= nextMeteorAt && meteors.length < maxConcurrent) {
          const startX = rand(width * 0.2, width * 0.96);
          const startY = rand(6, height * 0.45);
          const speedBase = rand(7.5, 12.5) * speedMul;
          meteors.push({
            x: startX,
            y: startY,
            vx: -speedBase,
            vy: speedBase * rand(0.36, 0.58),
            len: rand(110, 210) * Math.min(1.5, sizeMul),
            life: 0,
            maxLife: rand(26, 44),
            color: Math.random() > 0.4 ? '#7dd3fc' : '#fde047',
          });
          nextMeteorAt = nowMs + rand(1200, 3200);
        }

        meteors = meteors.filter((m) => {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.life += dt;
          const progress = m.life / m.maxLife;
          if (progress >= 1) return false;

          const fade = Math.sin(progress * Math.PI);
          const norm = Math.hypot(m.vx, m.vy) || 1;
          const tx = m.x - (m.vx / norm) * m.len;
          const ty = m.y - (m.vy / norm) * m.len;
          const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.28, m.color);
          grad.addColorStop(1, 'rgba(125,211,252,0)');

          ctx.save();
          ctx.globalAlpha = fade * masterOpacity;
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(2.2, 3.0 * Math.min(1.6, sizeMul));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Luminous meteor head flare
          const headGlow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 14 * sizeMul);
          headGlow.addColorStop(0, '#ffffff');
          headGlow.addColorStop(0.35, m.color + 'aa');
          headGlow.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 14 * sizeMul, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return true;
        });
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (document.visibilityState === 'visible' && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', rebuildSizeAndParticles);
      resizeObserver?.disconnect();
    };
  }, [
    accentColor,
    burstActive,
    effectiveEffect,
    isDark,
    normalizedSettings.intensity,
    normalizedSettings.opacity,
    normalizedSettings.respectReducedMotion,
    normalizedSettings.size,
    normalizedSettings.speed,
    prefersReducedMotion,
    variant,
  ]);

  if (effectiveEffect === 'none') return null;

  return (
    <div
      aria-hidden="true"
      className={`${
        variant === 'fullscreen' ? 'fixed inset-0 z-[55]' : 'absolute inset-0 z-[5]'
      } pointer-events-none overflow-hidden select-none ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
