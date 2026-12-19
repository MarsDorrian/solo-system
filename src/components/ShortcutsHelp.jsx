import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Командная палитра Системы' },
  { keys: ['1'], desc: 'Ежедневные квесты' },
  { keys: ['2'], desc: 'Главный квест' },
  { keys: ['3'], desc: 'Инвентарь и титулы' },
  { keys: ['4'], desc: 'Статистика' },
  { keys: ['5'], desc: 'Календарь' },
  { keys: ['6'], desc: 'Полигон (код)' },
  { keys: ['7'], desc: 'Разлом' },
  { keys: ['8'], desc: 'Врата' },
  { keys: ['9'], desc: 'Магазин Системы' },
  { keys: ['?'], desc: 'Эта справка' },
  { keys: ['Esc'], desc: 'Закрыть окно / палитру' },
];

export default function ShortcutsHelp({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[180] flex items-start justify-center bg-black/75 p-4 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="holo-panel corners w-full max-w-md overflow-hidden shadow-[0_0_60px_rgba(0,240,255,0.12)]"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
              <span className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.25em] text-neon glow-soft">
                <Keyboard size={16} /> Горячие клавиши
              </span>
              <button type="button" onClick={onClose} className="p-1 text-ghost hover:text-frost" title="Закрыть (Esc)">
                <X size={16} />
              </button>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto p-3">
              {SHORTCUTS.map((s) => (
                <li key={s.desc} className="flex items-center justify-between gap-3 border-b border-white/5 px-2 py-2 last:border-0">
                  <span className="font-mono text-[11px] text-frost/85">{s.desc}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {s.keys.map((k) => (
                      <kbd key={k} className="rounded border border-white/15 bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-neon">
                        {k}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-white/5 px-4 py-2 font-mono text-[9px] tracking-wider text-ghost">
              Цифры переключают вкладки, когда фокус не в поле ввода
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
