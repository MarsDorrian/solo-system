import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Volume2, VolumeX, FlaskConical, Skull, Clock3, Command, Settings } from 'lucide-react';
import { Chip } from './ui';
import DailyRing from './DailyRing';

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  return now;
}

function midnightCountdown(now) {
  const mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((mid - now) / 1000));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export default function Header({ derived, penalty, demoPenalty, setDemoPenalty, soundOn, setSoundOn, log, onOpenPalette, onGoDaily, onOpenSettings }) {
  const now = useNow();
  const [open, setOpen] = useState(false);
  const incomplete = derived.totalToday - derived.doneToday;
  const dateStr = now.toLocaleDateString('ru-RU', { weekday: 'short', day: '2-digit', month: 'long' }).toUpperCase();
  const timeStr = now.toLocaleTimeString('ru-RU');

  return (
    <header className="relative z-40 flex items-center justify-between gap-3 border-b border-neon/15 bg-abyss/70 px-4 py-3 backdrop-blur-md sm:px-6">
      {/* Логотип */}
      <div className="flex items-center gap-3">
        <div className="hex-clip flex h-9 w-8 items-center justify-center border border-neon bg-neon/10 font-display text-lg font-bold text-neon glow-text">
          S
        </div>
        <div className="leading-tight">
          <div className="font-display text-lg font-bold uppercase tracking-[0.35em] text-frost glow-soft">Система</div>
          <div className="hidden font-mono text-[9px] tracking-[0.25em] text-ghost sm:block">v3.0 // ИНТЕРФЕЙС ИГРОКА</div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <DailyRing done={derived.doneToday} total={derived.totalToday} onClick={onGoDaily} />

        {/* Штрафная зона: обратный отсчёт */}
        <AnimatePresence>
          {penalty && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="danger-breathe flex items-center gap-2 border border-danger/50 bg-danger/10 px-2.5 py-1.5 font-mono text-[10px] tracking-wider text-danger" style={{ boxShadow: '0 0 18px rgba(255,45,85,0.25)' }}>
                <Skull size={13} />
                <span className="hidden sm:inline">ШТРАФНАЯ ЗОНА ЧЕРЕЗ</span>
                <span className="font-bold">{midnightCountdown(now)}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Дата и время */}
        <div className="hidden text-right font-mono md:block">
          <div className="text-[10px] tracking-[0.2em] text-ghost">{dateStr}</div>
          <div className="flex items-center justify-end gap-1.5 text-sm text-neon glow-soft">
            <Clock3 size={12} /> {timeStr}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPalette}
          title="Командная палитра (Ctrl+K)"
          className="hidden h-9 items-center gap-1.5 border border-white/10 bg-white/[0.03] px-2.5 font-mono text-[9px] tracking-wider text-ghost transition-all hover:border-neon/50 hover:text-neon sm:flex"
        >
          <Command size={14} />
          <span className="hidden lg:inline">Ctrl+K</span>
        </button>
        <button
          type="button"
          onClick={onOpenPalette}
          title="Командная палитра"
          className="flex h-9 w-9 items-center justify-center border border-white/10 bg-white/[0.03] text-ghost transition-all hover:border-neon/50 hover:text-neon sm:hidden"
        >
          <Command size={15} />
        </button>

        {/* Демо-переключатель штрафной зоны */}
        <button
          onClick={() => setDemoPenalty(!demoPenalty)}
          title="Демо: симулировать штрафную зону"
          className={`flex h-9 w-9 items-center justify-center border transition-all ${demoPenalty ? 'border-danger/60 bg-danger/15 text-danger' : 'border-white/10 bg-white/[0.03] text-ghost hover:border-arcane/50 hover:text-arcane'}`}
        >
          <FlaskConical size={15} />
        </button>

        {/* Настройки */}
        <button
          onClick={onOpenSettings}
          title="Настройки Системы"
          className="flex h-9 w-9 items-center justify-center border border-white/10 bg-white/[0.03] text-ghost transition-all hover:border-neon/50 hover:text-neon"
        >
          <Settings size={15} />
        </button>

        {/* Звук */}
        <button
          onClick={() => setSoundOn(!soundOn)}
          title={soundOn ? 'Выключить звук' : 'Включить звук'}
          className="flex h-9 w-9 items-center justify-center border border-white/10 bg-white/[0.03] text-ghost transition-all hover:border-neon/50 hover:text-neon"
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>

        {/* Колокол системных уведомлений */}
        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className={`relative flex h-9 w-9 items-center justify-center border border-neon/30 bg-neon/5 text-neon transition-all hover:border-neon/70 ${incomplete > 0 ? (penalty ? 'bell-pulse--danger' : 'bell-pulse') : ''}`}
            title="Системные уведомления"
          >
            <Bell size={15} />
            {incomplete > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neon px-1 font-mono text-[9px] font-bold text-black" style={{ boxShadow: '0 0 10px #00f0ff' }}>
                {incomplete}
              </span>
            )}
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="holo-panel corners absolute right-0 top-12 z-50 max-h-[380px] w-[340px] max-w-[calc(100vw-2rem)] overflow-y-auto p-3"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-[0.3em] text-neon">ЖУРНАЛ СИСТЕМЫ</span>
                  <Chip color={incomplete ? '#00f0ff' : '#00ff9d'}>
                    {incomplete ? `КВЕСТОВ: ${incomplete}` : 'ВСЁ ВЫПОЛНЕНО'}
                  </Chip>
                </div>
                {log.length === 0 && <div className="py-4 text-center font-mono text-[11px] text-ghost">Записей нет.</div>}
                <div className="space-y-2">
                  {log.map((entry) => (
                    <div key={entry.id} className="border-l-2 pl-2.5" style={{ borderColor: entry.color }}>
                      <div className="font-mono text-[9px] text-ghost">{entry.time}</div>
                      <div className="font-mono text-[11px] leading-snug text-frost/90">{entry.text}</div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
