import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, Volume2, VolumeX, Sparkles, Accessibility, Skull, FlaskConical, Download, Upload, Trash2, User, Check } from 'lucide-react';

function Toggle({ on, onChange, label, hint, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className="flex w-full items-center gap-3 border border-white/8 bg-black/30 px-3 py-2.5 text-left transition-colors hover:border-neon/30"
    >
      <Icon size={15} className={on ? 'text-neon' : 'text-ghost'} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[12px] font-bold uppercase tracking-wide text-frost">{label}</span>
        {hint && <span className="block font-mono text-[9px] text-ghost">{hint}</span>}
      </span>
      <span className={`relative h-5 w-9 shrink-0 border transition-colors ${on ? 'border-neon/60 bg-neon/20' : 'border-white/15 bg-black/50'}`}>
        <motion.span
          className={`absolute top-0.5 h-3.5 w-3.5 ${on ? 'bg-neon' : 'bg-ghost'}`}
          animate={{ left: on ? 18 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          style={on ? { boxShadow: '0 0 8px #00f0ff' } : undefined}
        />
      </span>
    </button>
  );
}

export default function SettingsModal({ open, onClose, state, dispatch, notify, onExport, onImportClick, onReset }) {
  const s = state.settings;
  const [nameDraft, setNameDraft] = useState(state.name);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (open) { setNameDraft(state.name); setConfirmReset(false); }
  }, [open, state.name]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const patch = (p) => dispatch({ type: 'UPDATE_SETTINGS', patch: p });

  const commitName = () => {
    const name = nameDraft.trim();
    if (!name || name === state.name) return;
    dispatch({ type: 'SET_NAME', name });
    notify(`Имя Игрока изменено: «${name}».`, 'info');
  };

  const doReset = () => {
    if (!confirmReset) { setConfirmReset(true); return; }
    onReset();
    setConfirmReset(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[180] flex items-start justify-center overflow-y-auto bg-black/75 p-4 pt-[8vh] backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="holo-panel corners w-full max-w-lg overflow-hidden shadow-[0_0_60px_rgba(0,240,255,0.12)]"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
              <span className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.25em] text-neon glow-soft">
                <Settings size={16} /> Настройки Системы
              </span>
              <button type="button" onClick={onClose} className="p-1 text-ghost hover:text-frost" title="Закрыть (Esc)">
                <X size={16} />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-4">
              {/* Имя */}
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] tracking-[0.25em] text-ghost">
                  <User size={11} /> ИМЯ ИГРОКА
                </div>
                <div className="flex gap-2">
                  <input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && commitName()}
                    maxLength={20}
                    className="min-w-0 flex-1 border border-white/10 bg-black/50 px-3 py-2 font-display text-sm text-frost"
                  />
                  <button
                    type="button"
                    onClick={commitName}
                    disabled={!nameDraft.trim() || nameDraft.trim() === state.name}
                    className="border border-vital/50 bg-vital/10 px-3 text-vital transition-all hover:bg-vital/20 disabled:opacity-40"
                    title="Сохранить имя"
                  >
                    <Check size={15} />
                  </button>
                </div>
              </div>

              {/* Звук */}
              <div className="space-y-2">
                <Toggle
                  on={s.soundOn}
                  onChange={(v) => patch({ soundOn: v })}
                  label="Звук Системы"
                  hint="DING, level-up, тревога — синтезированный WebAudio"
                  icon={s.soundOn ? Volume2 : VolumeX}
                />
                <div className="flex items-center gap-3 border border-white/8 bg-black/30 px-3 py-2.5">
                  <Volume2 size={15} className={s.soundOn ? 'text-neon' : 'text-ghost'} />
                  <input
                    type="range" min={0} max={100} step={5}
                    value={Math.round(s.volume * 100)}
                    onChange={(e) => patch({ volume: Number(e.target.value) / 100 })}
                    disabled={!s.soundOn}
                    className="min-w-0 flex-1 accent-[#00f0ff] disabled:opacity-40"
                    aria-label="Громкость"
                  />
                  <span className="w-10 text-right font-mono text-[11px] text-neon">{Math.round(s.volume * 100)}%</span>
                </div>
              </div>

              {/* Интерфейс */}
              <div className="space-y-2">
                <Toggle
                  on={s.particles}
                  onChange={(v) => patch({ particles: v })}
                  label="Фоновые частицы"
                  hint="Canvas-поле парящих неоновых частиц"
                  icon={Sparkles}
                />
                <Toggle
                  on={s.reduceMotion}
                  onChange={(v) => patch({ reduceMotion: v })}
                  label="Меньше анимаций"
                  hint="Принудительно упрощает движение (также следует настройке ОС)"
                  icon={Accessibility}
                />
              </div>

              {/* Штрафная зона */}
              <div className="space-y-2">
                <div className="flex items-center gap-3 border border-white/8 bg-black/30 px-3 py-2.5">
                  <Skull size={15} className="text-danger" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[12px] font-bold uppercase tracking-wide text-frost">Штрафная зона после</span>
                    <span className="block font-mono text-[9px] text-ghost">При незавершённых квестах интерфейс краснеет</span>
                  </span>
                  <select
                    value={s.penaltyHour}
                    onChange={(e) => patch({ penaltyHour: Number(e.target.value) })}
                    className="border border-white/10 bg-black/60 px-2 py-1.5 font-mono text-[11px] text-danger"
                    aria-label="Час начала штрафной зоны"
                  >
                    {[18, 19, 20, 21, 22, 23].map((h) => <option key={h} value={h}>{h}:00</option>)}
                  </select>
                </div>
                <Toggle
                  on={s.demoPenalty}
                  onChange={(v) => patch({ demoPenalty: v })}
                  label="Демо: штрафная зона"
                  hint="Симуляция WARNING без ожидания вечера"
                  icon={FlaskConical}
                />
              </div>

              {/* Данные */}
              <div>
                <div className="mb-1.5 font-mono text-[10px] tracking-[0.25em] text-ghost">ДАННЫЕ ПРОФИЛЯ</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button" onClick={onExport}
                    className="flex items-center gap-1.5 border border-neon/40 bg-neon/10 px-3 py-2 font-mono text-[10px] tracking-widest text-neon transition-all hover:bg-neon/20"
                  >
                    <Download size={13} /> ЭКСПОРТ
                  </button>
                  <button
                    type="button" onClick={onImportClick}
                    className="flex items-center gap-1.5 border border-white/15 bg-white/[0.03] px-3 py-2 font-mono text-[10px] tracking-widest text-frost transition-all hover:border-neon/40"
                  >
                    <Upload size={13} /> ИМПОРТ
                  </button>
                  <button
                    type="button" onClick={doReset}
                    className={`flex items-center gap-1.5 border px-3 py-2 font-mono text-[10px] tracking-widest transition-all ${
                      confirmReset
                        ? 'border-danger bg-danger/20 text-danger danger-breathe'
                        : 'border-danger/40 bg-danger/5 text-danger/80 hover:bg-danger/15'
                    }`}
                  >
                    <Trash2 size={13} /> {confirmReset ? 'ТОЧНО СБРОСИТЬ?' : 'СБРОС ПРОФИЛЯ'}
                  </button>
                </div>
                {confirmReset && (
                  <p className="mt-2 font-mono text-[9.5px] leading-relaxed text-danger/90">
                    Весь прогресс будет удалён безвозвратно. Нажмите ещё раз для подтверждения или закройте окно.
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-white/5 px-4 py-2 font-mono text-[9px] tracking-wider text-ghost">
              Настройки сохраняются в профиле автоматически · Esc — закрыть
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
