import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

/**
 * Крупный переключатель «выполнено» — работает и для отметки, и для снятия.
 * variant: hex (дейлики) | square (этапы главного квеста)
 */
export default function TaskCheckbox({ checked, onToggle, label, variant = 'hex', className = '' }) {
  const box =
    variant === 'hex' ? (
      <div
        className={`hex-clip flex h-full w-full items-center justify-center border transition-all duration-200 ${
          checked
            ? 'bg-gradient-to-br from-neon/85 to-vital/75 text-black'
            : 'border-neon/45 bg-neon/5 hover:border-neon/70 hover:bg-neon/15'
        }`}
        style={checked ? { boxShadow: '0 0 18px rgba(0,255,157,0.55)' } : undefined}
      >
        <motion.span animate={{ scale: checked ? 1 : 0.45, opacity: checked ? 1 : 0.4 }}>
          <Check size={variant === 'hex' ? 18 : 14} strokeWidth={3.2} className={checked ? 'text-black' : 'text-neon/70'} />
        </motion.span>
      </div>
    ) : (
      <span
        className={`flex h-full w-full items-center justify-center border transition-all ${
          checked ? 'border-vital bg-vital/25 text-vital' : 'border-ghost/45 bg-black/30 text-transparent hover:border-neon/55'
        }`}
        style={checked ? { boxShadow: '0 0 10px rgba(0,255,157,0.45)' } : undefined}
      >
        <Check size={14} strokeWidth={3} className={checked ? 'text-vital' : 'text-neon/50'} />
      </span>
    );

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      data-action="toggle"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`relative shrink-0 touch-manipulation ${variant === 'hex' ? 'h-12 w-11' : 'h-7 w-7'} ${className}`}
    >
      {box}
    </button>
  );
}