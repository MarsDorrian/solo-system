import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Check, Swords, BookOpen, Dumbbell, FileText } from 'lucide-react';
import { DAILY_TEMPLATES } from '../game/constants';
import { unlockSound } from '../game/sound';

const TEMPLATE_ICONS = { classic: Swords, study: BookOpen, fit: Dumbbell, empty: FileText };

/** Первое пробуждение Игрока: имя + стартовый набор квестов. */
export default function Onboarding({ open, dispatch, notify }) {
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState('classic');

  const awaken = (skip = false) => {
    dispatch({
      type: 'INIT_PROFILE',
      name: skip ? 'Игрок' : name,
      templateId: skip ? 'classic' : templateId,
    });
    unlockSound();
    notify(
      skip
        ? 'Пробуждение завершено по стандартному протоколу. Система наблюдает.'
        : `Пробуждение завершено. Добро пожаловать, ${name.trim() || 'Игрок'}. Система наблюдает.`,
      'rare',
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto bg-abyss/95 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(8px)' }}
        >
          <motion.div
            className="holo-panel corners w-full max-w-xl p-6 sm:p-8"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.15 }}
          >
            <div className="text-center">
              <div className="font-mono text-[10px] tracking-[0.4em] text-arcane">ПРОТОКОЛ ПЕРВОГО ВХОДА</div>
              <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-[0.3em] text-neon glow-text holo-flicker">
                Пробуждение
              </h1>
              <p className="mx-auto mt-3 max-w-md font-mono text-[11px] leading-relaxed text-ghost">
                Система обнаружила нового Игрока. Назовите себя и выберите стартовый набор
                ежедневных квестов — всё можно изменить позже.
              </p>
            </div>

            <div className="mt-6">
              <label className="mb-1.5 block font-mono text-[10px] tracking-[0.25em] text-ghost" htmlFor="awaken-name">
                ИМЯ ИГРОКА
              </label>
              <input
                id="awaken-name"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && awaken()}
                maxLength={20}
                placeholder="Например: Марс"
                className="w-full border border-neon/30 bg-black/50 px-3 py-2.5 text-center font-display text-lg text-frost placeholder:text-ghost/50"
              />
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {DAILY_TEMPLATES.map((t) => {
                const Icon = TEMPLATE_ICONS[t.id] || Sparkles;
                const active = templateId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplateId(t.id)}
                    className={`flex items-start gap-2.5 border p-3 text-left transition-all ${
                      active
                        ? 'border-neon/70 bg-neon/10 shadow-[0_0_18px_rgba(0,240,255,0.2)]'
                        : 'border-white/10 bg-black/30 hover:border-neon/40'
                    }`}
                  >
                    <Icon size={16} className={`mt-0.5 shrink-0 ${active ? 'text-neon' : 'text-ghost'}`} />
                    <span className="min-w-0">
                      <span className={`block font-display text-[13px] font-bold uppercase tracking-wide ${active ? 'text-neon' : 'text-frost'}`}>
                        {t.name}
                      </span>
                      <span className="block font-mono text-[9.5px] leading-snug text-ghost">{t.desc}</span>
                      <span className="mt-1 block font-mono text-[9px] tracking-widest text-gold/80">
                        {t.dailies.length ? `${t.dailies.length} КВЕСТОВ` : 'БЕЗ КВЕСТОВ'}
                      </span>
                    </span>
                    {active && <Check size={14} className="ml-auto mt-0.5 shrink-0 text-neon" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => awaken()}
                className="flex w-full items-center justify-center gap-2 border border-neon/60 bg-neon/15 px-6 py-3 font-display text-base font-bold uppercase tracking-[0.25em] text-neon transition-all hover:bg-neon/25 hover:shadow-[0_0_28px_rgba(0,240,255,0.4)] sm:w-auto"
              >
                Пробудиться <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => awaken(true)}
                className="font-mono text-[10px] tracking-widest text-ghost transition-colors hover:text-frost"
              >
                ПРОПУСТИТЬ — ОСТАВИТЬ КЛАССИКУ
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
