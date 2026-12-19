import { useEffect, useRef } from 'react';

/** Фоновое поле парящих частиц (canvas). В штрафной зоне меняет спектр. */
export default function ParticleField({ penalty = false, reducedMotion = false }) {
  const ref = useRef(null);
  const penaltyRef = useRef(penalty);
  penaltyRef.current = penalty;

  useEffect(() => {
    if (reducedMotion) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let raf;
    let w, h, dpr;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const N = Math.min(90, Math.floor(window.innerWidth / 16));
    const parts = Array.from({ length: N }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 0.6 + Math.random() * 1.8,
      vy: 0.08 + Math.random() * 0.35,
      vx: (Math.random() - 0.5) * 0.12,
      tw: Math.random() * Math.PI * 2,
      tws: 0.008 + Math.random() * 0.03,
      purple: Math.random() < 0.22,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const pen = penaltyRef.current;
      for (const p of parts) {
        p.y -= p.vy; p.x += p.vx; p.tw += p.tws;
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
        const alpha = 0.18 + 0.5 * Math.abs(Math.sin(p.tw));
        const color = pen
          ? (p.purple ? '176,38,255' : '255,45,85')
          : (p.purple ? '176,38,255' : '0,240,255');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color},${alpha})`;
        ctx.shadowColor = `rgba(${color},0.9)`;
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(0,240,255,0.05),transparent)]"
        aria-hidden
      />
    );
  }

  return <canvas ref={ref} className="fixed inset-0 z-0 h-full w-full pointer-events-none" aria-hidden />;
}
