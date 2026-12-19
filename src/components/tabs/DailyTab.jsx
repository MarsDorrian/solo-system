import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, Reorder, useDragControls } from 'framer-motion';
import { Swords, Plus, AlertTriangle, Play, Pause, RotateCcw, Timer, Brain, ShieldCheck, Gift, CalendarCheck, Zap, Gem } from 'lucide-react';
import { Panel, SectionTitle, Chip } from '../ui';
import QuestCard from '../QuestCard';
import { ding, undoSound, tickSound } from '../../game/sound';
import { WEEKLIES, weeklyProgress } from '../../game/weeklies';

const WEEKLY_ICONS = { ShieldCheck, Brain, Zap };

/** Строка квеста с ручкой перетаскивания (Reorder без новых зависимостей). */
function QuestRow({ quest, mult, onComplete, onUndo, onDelete, onTimer, onEdit }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      as="div"
      value={quest.id}
      dragListener={false}
      dragControls={controls}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }}
      className="relative"
    >
      <QuestCard
        quest={quest}
        mult={mult}
        onComplete={onComplete}
        onUndo={onUndo}
        onDelete={onDelete}
        onTimer={onTimer}
        onEdit={onEdit}
        dragControls={controls}
      />
    </Reorder.Item>
  );
}

/** Недельные испытания: авто-трекинг, награда XP + осколки. */
function Weeklies({ state, dispatch, notify }) {
  const prog = weeklyProgress(state);
  const claim = (w) => {
    dispatch({ type: 'CLAIM_WEEKLY', id: w.id });
    ding();
    notify(`Недельное испытание «${w.name}» завершено. Награда: +${w.xp} Опыта, +${w.shards} осколков маны.`, 'rare', { silent: true });
  };
  return (
    <div className="mt-6">
      <SectionTitle icon={CalendarCheck} right={<Chip color="#7a8aa0">СБРОС В ПОНЕДЕЛЬНИК</Chip>}>
        Недельные испытания
      </SectionTitle>
      <div className="grid gap-3 sm:grid-cols-3">
        {WEEKLIES.map((w) => {
          const p = prog[w.id];
          const Icon = WEEKLY_ICONS[w.icon] || Zap;
          const pct = Math.min(100, (p.value / p.goal) * 100);
          return (
            <Panel key={w.id} className={`flex flex-col p-3.5 ${p.done && !p.claimed ? 'holo-hover' : ''}`} style={p.claimed ? { opacity: 0.65 } : undefined}>
              <div className="flex items-center gap-2">
                <Icon size={15} style={{ color: w.color, filter: `drop-shadow(0 0 6px ${w.color}88)` }} />
                <span className="font-display text-[12.5px] font-bold uppercase tracking-wide" style={{ color: w.color }}>{w.name}</span>
              </div>
              <p className="mt-1.5 flex-1 font-mono text-[9.5px] leading-snug text-ghost">{w.desc}</p>
              <div className="mt-2.5">
                <div className="mb-1 flex justify-between font-mono text-[9.5px] text-ghost">
                  <span>{Math.min(p.value, p.goal)} / {p.goal} {w.unit}</span>
                  <span className="text-gold">+{w.xp} XP · +{w.shards} <Gem size={8} className="inline text-arcane" /></span>
                </div>
                <div className="h-1.5 overflow-hidden border border-white/10 bg-black/50">
                  <motion.div
                    className="h-full"
                    style={{ background: w.color, boxShadow: `0 0 8px ${w.color}` }}
                    animate={{ width: `${pct}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={!p.done || p.claimed}
                onClick={() => claim(w)}
                className="mt-2.5 border px-2 py-1.5 font-mono text-[10px] tracking-widest transition-all disabled:opacity-40"
                style={{ borderColor: `${w.color}66`, color: w.color, background: p.done && !p.claimed ? `${w.color}14` : 'transparent' }}
              >
                {p.claimed ? 'НАГРАДА ПОЛУЧЕНА' : p.done ? 'ПОЛУЧИТЬ НАГРАДУ' : 'В ПРОЦЕССЕ'}
              </button>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

// ─── Помодоро-таймер глубокой работы ─────────────────────────────────────────
const PRESETS = [
  { label: 'РЕЙД · 25:00', secs: 1500 },
  { label: 'ВЫЛАЗКА · 05:00', secs: 300 },
  { label: 'ДЕМО · 00:10', secs: 10 },
];

function Pomodoro({ onDone, dispatch, focusXp = 15 }) {
  const [total, setTotal] = useState(1500);
  const [left, setLeft] = useState(1500);
  const [running, setRunning] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(iv);
  }, [running]);

  // завершение сессии и тиканье — в эффектах, не в setState-апдейтерах
  useEffect(() => {
    if (running && left === 0) {
      setRunning(false);
      setLeft(total);
      doneRef.current();
    } else if (running && left > 0 && left <= 3) {
      tickSound();
    }
  }, [left, running, total]);

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const R = 52;
  const C = 2 * Math.PI * R;
  const pct = left / total;

  const start = () => {
    if (!running && left === total) dispatch({ type: 'MP_DRAIN', amount: 5 });
    setRunning(true);
  };

  return (
    <Panel className="p-5">
      <SectionTitle icon={Timer}>Фокус-таймер</SectionTitle>
      <div className="relative mx-auto h-40 w-40">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
          <motion.circle
            cx="60" cy="60" r={R} fill="none"
            stroke={running ? '#b026ff' : '#00f0ff'} strokeWidth="5" strokeLinecap="round"
            strokeDasharray={C}
            animate={{ strokeDashoffset: C * (1 - pct) }}
            transition={{ duration: 0.6, ease: 'linear' }}
            style={{ filter: `drop-shadow(0 0 6px ${running ? '#b026ff' : '#00f0ff'})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className={`font-mono text-3xl font-bold ${running ? 'text-arcane' : 'text-neon'}`} style={{ textShadow: `0 0 16px ${running ? '#b026ff' : '#00f0ff'}88` }}>
            {mm}:{ss}
          </div>
          <div className="mt-1 font-mono text-[9px] tracking-[0.3em] text-ghost">
            {running ? 'ПОГРУЖЕНИЕ...' : 'ОЖИДАНИЕ'}
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-center gap-2">
        <button
          onClick={running ? () => setRunning(false) : start}
          className={`flex items-center gap-2 border px-4 py-2 font-display text-sm font-bold uppercase tracking-widest transition-all ${
            running
              ? 'border-arcane/60 bg-arcane/15 text-arcane hover:bg-arcane/25'
              : 'border-neon/50 bg-neon/10 text-neon hover:bg-neon/20 hover:shadow-[0_0_18px_rgba(0,240,255,0.35)]'
          }`}
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
          {running ? 'Пауза' : 'Старт'}
        </button>
        <button
          onClick={() => { setRunning(false); setLeft(total); }}
          className="border border-white/10 bg-white/[0.03] px-3 py-2 text-ghost transition-all hover:border-white/30 hover:text-frost"
          title="Сбросить"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.secs}
            onClick={() => { setRunning(false); setTotal(p.secs); setLeft(p.secs); }}
            className={`border px-2 py-1 font-mono text-[9px] tracking-wider transition-all ${total === p.secs ? 'border-neon/60 bg-neon/10 text-neon' : 'border-white/10 text-ghost hover:border-neon/40 hover:text-neon/80'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="mt-3 border-t border-white/5 pt-3 text-center font-mono text-[10px] text-ghost">
        Награда за сессию: <span className="text-mana">+20 MP</span> · <span className="text-neon">+{focusXp} EXP</span>
      </div>
    </Panel>
  );
}

// ─── Вкладка ежедневных квестов ──────────────────────────────────────────────
export default function DailyTab({ state, derived, dispatch, notify, mult, focusXp = 15, dayMp = 10 }) {
  const [text, setText] = useState('');
  const [xp, setXp] = useState(10);
  const [minutes, setMinutes] = useState(25);

  const complete = (q, gain) => {
    dispatch({ type: 'COMPLETE_DAILY', id: q.id });
    ding();
    notify(`Ежедневный квест выполнен: «${q.text}». Награда: +${gain} Опыта.`, 'success', { silent: true });
  };
  const undo = (q) => { dispatch({ type: 'UNDO_DAILY', id: q.id }); undoSound(); };
  const del = (q) => { dispatch({ type: 'DELETE_DAILY', id: q.id }); undoSound(); };
  const edit = (q, patch) => {
    dispatch({ type: 'EDIT_DAILY', id: q.id, ...patch });
    notify(`Квест обновлён: «${patch.text}».`, 'info');
  };

  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    dispatch({ type: 'ADD_DAILY', text, xp: Number(xp), minutes: Number(minutes) });
    notify(`Новый ежедневный квест добавлен: «${text.trim()}».`, 'info');
    setText('');
  };

  const focusDone = () => {
    dispatch({ type: 'FOCUS_DONE' });
    ding();
    notify(`Фокус-сессия завершена. Награда: +20 MP, +${focusXp} Опыта.`, 'success', { silent: true });
  };

  return (
    <div id="daily-quests" className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div>
        <SectionTitle
          icon={Swords}
          right={<Chip color={derived.allDone ? '#00ff9d' : '#00f0ff'}>{derived.doneToday}/{derived.totalToday} ВЫПОЛНЕНО</Chip>}
        >
          Ежедневные квесты
        </SectionTitle>

        {/* Предупреждение Системы */}
        <AnimatePresence mode="wait">
          {!derived.allDone ? (
            <motion.div key="warn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Panel tone="arcane" className="mb-4 flex items-start gap-3 p-3.5">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-arcane" style={{ filter: 'drop-shadow(0 0 6px #b026ff)' }} />
                <p className="font-mono text-[11px] leading-relaxed text-frost/80">
                  <span className="font-bold text-arcane">ВНИМАНИЕ:</span> незавершённые ежедневные квесты приведут к
                  штрафу. Тренировка для подготовки к бою обязательна. <span className="text-ghost">Срок — до полуночи.</span>
                </p>
              </Panel>
            </motion.div>
          ) : (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
              <Panel className="mb-4 flex items-center gap-3 border-vital/40 p-3.5" style={{ boxShadow: 'inset 0 0 26px rgba(0,255,157,0.06), 0 0 20px rgba(0,255,157,0.12)' }}>
                <ShieldCheck size={18} className="shrink-0 text-vital" style={{ filter: 'drop-shadow(0 0 8px #00ff9d)' }} />
                <p className="font-mono text-[11px] leading-relaxed text-frost/90">
                  <span className="font-bold text-vital">ЕЖЕДНЕВНЫЙ КВЕСТ ЗАВЕРШЁН.</span> Штрафная зона отменена.
                  Серия засчитана. Система довольна.
                </p>
              </Panel>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mb-3 font-mono text-[10px] text-ghost">
          Нажмите на задание, чтобы отметить его. У каждого квеста свой таймер: по окончании он закроется сам.
          Порядок квестов меняется перетаскиванием за ручку слева.
        </p>

        <Reorder.Group
          as="div"
          axis="y"
          values={state.dailies.map((d) => d.id)}
          onReorder={(ids) => dispatch({ type: 'REORDER_DAILIES', ids })}
          className="space-y-3"
        >
          <AnimatePresence mode="popLayout">
            {state.dailies.length === 0 && (
              <Panel className="p-6 text-center font-mono text-[11px] text-ghost">
                Нет ежедневных заданий. Добавьте своё ниже.
              </Panel>
            )}
            {state.dailies.map((q) => (
              <QuestRow
                key={q.id}
                quest={q}
                mult={mult}
                onComplete={complete}
                onUndo={undo}
                onDelete={del}
                onEdit={(patch) => edit(q, patch)}
                onTimer={(type, extra) => dispatch({ type, id: q.id, ...extra })}
              />
            ))}
          </AnimatePresence>
        </Reorder.Group>

        {/* Новый квест */}
        <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Новый ежедневный квест..."
            maxLength={60}
            className="min-w-0 flex-1 border border-white/10 bg-black/50 px-3 py-2.5 font-mono text-[12px] text-frost placeholder:text-ghost/60"
          />
          <select
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="border border-white/10 bg-black/50 px-2 py-2.5 font-mono text-[11px] text-gold"
            aria-label="Длительность таймера"
          >
            <option value={10}>10 мин</option>
            <option value={15}>15 мин</option>
            <option value={25}>25 мин</option>
            <option value={30}>30 мин</option>
            <option value={45}>45 мин</option>
            <option value={60}>60 мин</option>
          </select>
          <select
            value={xp}
            onChange={(e) => setXp(e.target.value)}
            className="border border-white/10 bg-black/50 px-2 py-2.5 font-mono text-[11px] text-neon"
          >
            <option value={10}>+10 EXP</option>
            <option value={20}>+20 EXP</option>
            <option value={30}>+30 EXP</option>
          </select>
          <button
            type="submit"
            className="flex items-center gap-1.5 border border-neon/50 bg-neon/10 px-4 py-2.5 font-display text-sm font-bold uppercase tracking-widest text-neon transition-all hover:bg-neon/20 hover:shadow-[0_0_18px_rgba(0,240,255,0.35)]"
          >
            <Plus size={15} /> Добавить
          </button>
        </form>

        <Weeklies state={state} dispatch={dispatch} notify={notify} />
      </div>

      <div className="space-y-5">
        <Pomodoro onDone={focusDone} dispatch={dispatch} focusXp={focusXp} />
        <Panel className="p-4">
          <div className="flex items-center gap-2 text-gold">
            <Gift size={15} />
            <span className="font-display text-sm font-bold uppercase tracking-[0.2em]">Награда за день</span>
          </div>
          <ul className="mt-3 space-y-2 font-mono text-[10.5px] leading-relaxed text-ghost">
            <li>· Все квесты → серия +1, <span className="text-mana">+{dayMp} MP</span></li>
            <li>· Серия 7 дней → титул <span className="text-vital">«Настоящий Охотник»</span></li>
            <li>· Пропуск дня → <span className="text-danger">штраф: серия сброшена, −30 MP</span></li>
          </ul>
          <div className="mt-3 flex items-center gap-2 border-t border-white/5 pt-3 font-mono text-[10px] text-ghost">
            <Brain size={12} className="text-mana" /> Фокус-сессий всего: <span className="text-frost">{state.focusSessions}</span>
          </div>
        </Panel>
      </div>
    </div>
  );
}
