import { motion } from 'framer-motion';

/** Кольцо прогресса ежедневных квестов для шапки. */
export default function DailyRing({ done, total, onClick }) {
  const r = 14;
  const c = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  const full = total > 0 && done >= total;

  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex h-9 w-9 shrink-0 items-center justify-center"
      title={`Ежедневные квесты: ${done}/${total}`}
    >
      <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
        <motion.circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke={full ? '#00ff9d' : '#00f0ff'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          style={{ filter: `drop-shadow(0 0 4px ${full ? '#00ff9d' : '#00f0ff'})` }}
        />
      </svg>
      <span className="absolute font-mono text-[9px] font-bold text-frost">
        {done}<span className="text-ghost/70">/{total || 0}</span>
      </span>
    </button>
  );
}