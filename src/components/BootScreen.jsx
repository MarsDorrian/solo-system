import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LINES = [
  '> Инициализация СИСТЕМЫ...',
  '> Синхронизация с Игроком... OK',
  '> Загрузка ежедневных квестов... OK',
  '> Добро пожаловать, Игрок.',
];

/** Короткая загрузочная голограмма при входе (раз за сессию). */
export default function BootScreen() {
  const [show, setShow] = useState(() => !sessionStorage.getItem('solo-booted'));
  const [line, setLine] = useState(0);

  useEffect(() => {
    if (!show) return;
    sessionStorage.setItem('solo-booted', '1');
    const iv = setInterval(() => setLine((l) => Math.min(LINES.length, l + 1)), 420);
    const t = setTimeout(() => setShow(false), 2350);
    return () => { clearInterval(iv); clearTimeout(t); };
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-abyss"
          exit={{ opacity: 0, filter: 'blur(8px)', transition: { duration: 0.6 } }}
          onClick={() => setShow(false)}
        >
          <div className="w-[420px] max-w-[85vw]">
            <div className="mb-6 text-center font-display text-3xl font-bold uppercase tracking-[0.5em] text-neon glow-text holo-flicker">
              Система
            </div>
            <div className="min-h-[110px] font-mono text-[12px] leading-6 text-neon/90">
              {LINES.slice(0, line).map((l, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                  {l}
                </motion.div>
              ))}
              <span className="type-caret text-neon">▌</span>
            </div>
            <div className="mt-4 h-[3px] overflow-hidden rounded bg-white/5">
              <motion.div
                className="h-full bg-neon"
                style={{ boxShadow: '0 0 12px #00f0ff' }}
                initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2.1, ease: 'easeInOut' }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
