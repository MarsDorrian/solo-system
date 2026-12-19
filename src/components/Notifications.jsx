import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Info, CheckCircle2, Sparkles, AlertTriangle, X } from 'lucide-react';

const TONES = {
  info: { color: '#00f0ff', Icon: Info },
  success: { color: '#00ff9d', Icon: CheckCircle2 },
  rare: { color: '#b026ff', Icon: Sparkles },
  warning: { color: '#ff2d55', Icon: AlertTriangle },
};

/** Одно системное уведомление: въезд справа сверху + эффект печатной машинки. */
function Notification({ n, onClose }) {
  const { color, Icon } = TONES[n.type] || TONES.info;
  const [count, setCount] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => {
      setCount((c) => {
        if (c >= n.text.length) { clearInterval(iv); return c; }
        return c + 1;
      });
    }, 16);
    return () => clearInterval(iv);
  }, [n.text]);

  useEffect(() => {
    const life = Math.max(4600, n.text.length * 16 + 3400);
    const t = setTimeout(onClose, life);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <motion.div
      layout
      initial={{ x: 420, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 420, opacity: 0, transition: { duration: 0.25 } }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className="holo-panel corners pointer-events-auto relative w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden p-3.5"
      style={{ borderColor: `${color}66`, boxShadow: `inset 0 0 26px ${color}0d, 0 0 24px ${color}33` }}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0" style={{ color, filter: `drop-shadow(0 0 6px ${color})` }}>
          <Icon size={17} strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold tracking-[0.25em]" style={{ color, textShadow: `0 0 10px ${color}` }}>
              [СИСТЕМА]
            </span>
            <button onClick={onClose} className="text-ghost transition-colors hover:text-frost" aria-label="Закрыть">
              <X size={13} />
            </button>
          </div>
          <p className="font-mono text-[12px] leading-relaxed text-frost/95">
            {n.text.slice(0, count)}
            {count < n.text.length && <span className="type-caret" style={{ color }}>▌</span>}
          </p>
        </div>
      </div>
      {/* полоса времени жизни */}
      <motion.div
        className="absolute bottom-0 left-0 h-[2px]"
        style={{ background: color, boxShadow: `0 0 8px ${color}` }}
        initial={{ width: '100%' }}
        animate={{ width: '0%' }}
        transition={{ duration: Math.max(4.6, n.text.length * 0.016 + 3.4), ease: 'linear' }}
      />
    </motion.div>
  );
}

export default function Notifications({ items, dismiss }) {
  return (
    <div className="pointer-events-none fixed right-4 top-16 z-[90] flex flex-col items-end gap-2.5">
      <AnimatePresence mode="popLayout">
        {items.map((n) => (
          <Notification key={n.id} n={n} onClose={() => dismiss(n.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}
