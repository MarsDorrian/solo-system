import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/** Голографический курсор-сканер: кольцо + прицел, раскрывается на интерактиве. */
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [visible, setVisible] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 600, damping: 45, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 600, damping: 45, mass: 0.4 });

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setEnabled(true);
    const move = (e) => { x.set(e.clientX); y.set(e.clientY); setVisible(true); };
    const over = (e) => {
      const t = e.target;
      setScanning(!!(t.closest && t.closest('button, a, input, textarea, select, [role="button"], [data-scanner]')));
    };
    const leave = () => setVisible(false);
    window.addEventListener('mousemove', move);
    document.addEventListener('mouseover', over);
    document.documentElement.addEventListener('mouseleave', leave);
    return () => {
      window.removeEventListener('mousemove', move);
      document.removeEventListener('mouseover', over);
      document.documentElement.removeEventListener('mouseleave', leave);
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-[200]"
      style={{ x: sx, y: sy, opacity: visible ? 1 : 0 }}
    >
      {/* центральная точка */}
      <div className="absolute -left-[2px] -top-[2px] h-1 w-1 rounded-full bg-neon shadow-[0_0_8px_#00f0ff]" />
      {/* кольцо сканера */}
      <motion.div
        className="absolute rounded-full border border-neon/70"
        animate={{
          width: scanning ? 44 : 26,
          height: scanning ? 44 : 26,
          x: scanning ? -22 : -13,
          y: scanning ? -22 : -13,
          rotate: scanning ? 90 : 0,
          borderColor: scanning ? 'rgba(176,38,255,0.9)' : 'rgba(0,240,255,0.7)',
          boxShadow: scanning ? '0 0 16px rgba(176,38,255,0.5)' : '0 0 10px rgba(0,240,255,0.35)',
        }}
        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      >
        {/* уголки прицела при наведении */}
        {[0, 90, 180, 270].map((deg) => (
          <motion.span
            key={deg}
            className="absolute left-1/2 top-1/2 block h-[6px] w-[6px] border-arcane"
            style={{ transformOrigin: '0 0', rotate: deg }}
            animate={{ opacity: scanning ? 1 : 0, x: 14, y: -20, borderTopWidth: 1.5, borderLeftWidth: 1.5 }}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}
