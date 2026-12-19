import { motion } from 'framer-motion';

/** Стеклянная голографическая панель с уголками-кронштейнами. */
export function Panel({ children, className = '', tone = 'neon', ...rest }) {
  const toneClass = tone === 'arcane' ? 'holo-panel--arcane' : tone === 'danger' ? 'holo-panel--danger' : '';
  return (
    <div className={`holo-panel corners ${toneClass} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ icon: Icon, children, right, tone = 'text-neon' }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className={`flex items-center gap-2.5 ${tone}`}>
        {Icon && <Icon size={18} strokeWidth={2.2} />}
        <h2 className="font-display text-lg font-bold uppercase tracking-[0.22em] glow-soft">{children}</h2>
      </div>
      {right}
    </div>
  );
}

/** Неоновая полоса прогресса с шиммером. */
export function StatBar({ label, value, max, color, icon: Icon, suffix }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between font-mono text-[11px] tracking-wider">
        <span className="flex items-center gap-1.5 text-ghost">
          {Icon && <Icon size={12} style={{ color }} />}
          {label}
        </span>
        <span style={{ color }}>{Math.round(value)}{suffix ?? ` / ${max}`}</span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-sm border border-white/10 bg-black/60">
        <motion.div
          className="relative h-full overflow-hidden"
          style={{ background: `linear-gradient(90deg, ${color}55, ${color})`, boxShadow: `0 0 12px ${color}88` }}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 22 }}
        >
          <div className="bar-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
        </motion.div>
      </div>
    </div>
  );
}

export function Chip({ children, color = '#00f0ff', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-[10px] tracking-wider ${className}`}
      style={{ borderColor: `${color}55`, color, background: `${color}11`, textShadow: `0 0 8px ${color}66` }}
    >
      {children}
    </span>
  );
}
