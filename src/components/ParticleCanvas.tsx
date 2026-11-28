import React, { useEffect, useRef } from 'react';
import { BLOCK_COLORS, GRID_SIZE } from '../constants/blocks';
import { ParticleBurstEvent } from '../types/game';

interface ParticleCanvasProps {
  burstEvent: ParticleBurstEvent | null;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  decay: number;
  color: string;
  glow: string;
  isSpark: boolean;
}

interface BeamWave {
  x: number;
  y: number;
  w: number;
  h: number;
  alpha: number;
  color: string;
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({ burstEvent }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shardsRef = useRef<Shard[]>([]);
  const beamsRef = useRef<BeamWave[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    return () => {
      observer.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!burstEvent) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;

    const cellW = width / GRID_SIZE;
    const cellH = height / GRID_SIZE;

    // Emit horizontal/vertical sweep beams for cleared lines
    for (const r of burstEvent.clearedRows) {
      beamsRef.current.push({
        x: 0,
        y: r * cellH + cellH * 0.12,
        w: width,
        h: cellH * 0.76,
        alpha: 0.75,
        color: '#E0F2FE',
      });
    }

    for (const c of burstEvent.clearedCols) {
      beamsRef.current.push({
        x: c * cellW + cellW * 0.12,
        y: 0,
        w: cellW * 0.76,
        h: height,
        alpha: 0.75,
        color: '#E0F2FE',
      });
    }

    // Emit prism shards from each cleared cell
    for (const cell of burstEvent.cells) {
      const cx = (cell.col + 0.5) * cellW;
      const cy = (cell.row + 0.5) * cellH;
      const theme = BLOCK_COLORS[cell.color];
      const count = burstEvent.isAllClear ? 14 : 10;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.65;
        const speed = (1.6 + Math.random() * 4.4) * (width / 340);
        const isSpark = i % 3 === 0;
        shardsRef.current.push({
          x: cx + (Math.random() - 0.5) * cellW * 0.45,
          y: cy + (Math.random() - 0.5) * cellH * 0.45,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.9,
          size: isSpark ? 3 + Math.random() * 3.5 : 5 + Math.random() * 6.5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          alpha: 1,
          decay: isSpark ? 0.028 + Math.random() * 0.018 : 0.021 + Math.random() * 0.015,
          color: isSpark ? theme.light : theme.particle,
          glow: theme.glow,
          isSpark,
        });
      }
    }

    if (rafRef.current !== null) return;

    const tick = () => {
      const target = canvasRef.current;
      if (!target) return;
      const ctx = target.getContext('2d');
      if (!ctx) return;

      const w = target.clientWidth;
      const h = target.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Update & draw line beams
      const nextBeams: BeamWave[] = [];
      for (const beam of beamsRef.current) {
        beam.alpha -= 0.055;
        if (beam.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = beam.alpha;
          ctx.fillStyle = beam.color;
          ctx.shadowColor = '#38BDF8';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.roundRect(beam.x, beam.y, beam.w, beam.h, 8);
          ctx.fill();
          ctx.restore();
          nextBeams.push(beam);
        }
      }
      beamsRef.current = nextBeams;

      // Update & draw prism shards
      const nextShards: Shard[] = [];
      for (const p of shardsRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.985;
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.glow;
          ctx.shadowBlur = p.isSpark ? 12 : 8;

          if (p.isSpark) {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const half = p.size / 2;
            ctx.beginPath();
            ctx.roundRect(-half, -half, p.size, p.size, 2);
            ctx.fill();
          }
          ctx.restore();
          nextShards.push(p);
        }
      }
      shardsRef.current = nextShards;

      if (shardsRef.current.length > 0 || beamsRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        ctx.clearRect(0, 0, w, h);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [burstEvent]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-20"
    />
  );
};
