import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/** Полноэкранная голограмма LEVEL UP с расходящейся ударной волной. */
export default function LevelUpOverlay({ data, onClose }) {
  useEffect(() => {
    if (!data) return;
    const t = setTimeout(onClose, 3600);
    return () => clearTimeout(t);
  }, [data, onClose]);

  return (
    <AnimatePresence>
      {data && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-black/85 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5 } }}
          onClick={onClose}
        >
          {/* ударные волны */}
          {[0, 0.18, 0.36].map((delay, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full border-2"
              style={{ borderColor: i === 1 ? '#b026ff' : '#00f0ff', boxShadow: `0 0 40px ${i === 1 ? '#b026ff' : '#00f0ff'}66` }}
              initial={{ width: 40, height: 40, opacity: 0.9 }}
              animate={{ width: '160vmax', height: '160vmax', opacity: 0 }}
              transition={{ duration: 1.6, delay, ease: [0.1, 0.6, 0.3, 1] }}
            />
          ))}
          {/* вспышка */}
          <motion.div
            className="absolute inset-0"
            style={{ background: 'radial-gradient(circle at 50% 50%, rgba(0,240,255,0.35), transparent 55%)' }}
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 1.1 }}
          />
          {/* горизонтальная развёртка */}
          <motion.div
            className="absolute left-0 right-0 h-[2px] bg-neon"
            style={{ boxShadow: '0 0 24px #00f0ff' }}
            initial={{ top: '0%', opacity: 0.9 }}
            animate={{ top: '100%', opacity: 0 }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
          />

          <div className="relative text-center">
            <motion.p
              className="mb-3 font-mono text-xs tracking-[0.5em] text-neon"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            >
              [СИСТЕМА]
            </motion.p>
            <motion.h1
              className="font-display text-6xl font-bold uppercase tracking-[0.18em] sm:text-8xl"
              style={{
                background: 'linear-gradient(100deg, #00f0ff 20%, #7df9ff 45%, #b026ff 85%)',
                WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
                filter: 'drop-shadow(0 0 26px rgba(0,240,255,0.65))',
              }}
              initial={{ scale: 2.4, opacity: 0, letterSpacing: '0.6em' }}
              animate={{ scale: 1, opacity: 1, letterSpacing: '0.18em' }}
              transition={{ type: 'spring', stiffness: 160, damping: 17, delay: 0.15 }}
            >
              Level Up
            </motion.h1>
            <motion.div
              className="mt-4 font-mono text-lg text-frost"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
            >
              УРОВЕНЬ <span className="text-3xl font-bold text-neon glow-text">{data.level}</span>
            </motion.div>
            <motion.p
              className="mt-3 font-mono text-[11px] tracking-wider text-ghost"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}
            >
              Вы стали сильнее. Все характеристики повышены.
            </motion.p>
            <motion.p
              className="mt-8 font-mono text-[10px] tracking-[0.3em] text-ghost/60"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}
            >
              НАЖМИТЕ, ЧТОБЫ ПРОДОЛЖИТЬ
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
