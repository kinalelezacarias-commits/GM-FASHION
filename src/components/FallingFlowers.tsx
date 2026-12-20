import { useEffect, useRef } from 'react';

interface FlowerParticle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  angle: number;
  spin: number;
  swayOffset: number;
  swayAmp: number;
  opacity: number;
  variant: 'blossom' | 'petal';
  color: string;
}

const FLOWER_COLORS = [
  '#F4CE52', // Soft mimosa yellow
  '#EAB938', // Warm golden yellow
  '#F8DF83', // Pale buttercup
  '#F0C445', // Delicate gold blossom
];

export function FallingFlowers({ enabled = true }: { enabled?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const count = width < 768 ? 10 : 24;
    const createParticle = (initial = false): FlowerParticle => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -20 - Math.random() * 60,
      size: 5 + Math.random() * 6.5,
      speedY: 0.38 + Math.random() * 0.55,
      speedX: (Math.random() - 0.5) * 0.25,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.018,
      swayOffset: Math.random() * Math.PI * 2,
      swayAmp: 0.35 + Math.random() * 0.55,
      opacity: 0.42 + Math.random() * 0.36,
      variant: Math.random() > 0.38 ? 'blossom' : 'petal',
      color: FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)]!,
    });

    const particles: FlowerParticle[] = Array.from({ length: count }, () => createParticle(true));
    let t = 0;

    const drawBlossom = (p: FlowerParticle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.opacity;

      // 5 delicate rounded petals
      ctx.fillStyle = p.color;
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -p.size * 0.58, p.size * 0.34, p.size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Warm golden-amber center
      ctx.fillStyle = '#B9872C';
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawPetal = (p: FlowerParticle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.opacity * 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.65, -p.size * 0.4, p.size * 0.55, p.size * 0.65, 0, p.size * 0.85);
      ctx.bezierCurveTo(-p.size * 0.55, p.size * 0.65, -p.size * 0.65, -p.size * 0.4, 0, -p.size);
      ctx.fill();
      ctx.restore();
    };

    const animate = () => {
      t += 0.012;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(t + p.swayOffset) * p.swayAmp;
        p.angle += p.spin;

        if (p.y > height + 30) {
          Object.assign(p, createParticle(false));
        }
        if (p.x < -30) p.x = width + 25;
        if (p.x > width + 30) p.x = -25;

        if (p.variant === 'blossom') {
          drawBlossom(p);
        } else {
          drawPetal(p);
        }
      }

      rafId = window.requestAnimationFrame(animate);
    };

    const onVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else {
        rafId = window.requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 select-none"
    />
  );
}
