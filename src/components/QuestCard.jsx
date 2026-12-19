import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Pause, Pencil, Play, RotateCcw, Trash2, Sparkles, X, GripVertical, Zap } from 'lucide-react';
import TaskCheckbox from './TaskCheckbox';
import { tickSound } from '../game/sound';

const TIMER_PRESETS = [10, 15, 25, 45, 60];

function QuestTimer({ quest, onStart, onPause, onReset, onSetMinutes, onFinish }) {
  const running = Boolean(quest.timerEndsAt);
  const [now, setNow] = useState(() => Date.now());
  const finishRef = useRef(onFinish);
  const fired = useRef(false);
  const lastTick = useRef(0);
  finishRef.current = onFinish;

  useEffect(() => {
    if (!running) return undefined;
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, [running]);

  const total = quest.timerTotal || 25 * 60;
  const left = running
    ? Math.max(0, Math.ceil((quest.timerEndsAt - now) / 1000))
    : (quest.timerLeft ?? total);

  useEffect(() => {
    if (left > 0) fired.current = false;
    if (running && left === 0 && !fired.current) {
      fired.current = true;
      finishRef.current();
    }
    if (running && left > 0 && left <= 3 && left !== lastTick.current) {
      lastTick.current = left;
      tickSound();
    }
  }, [running, left]);

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const pct = total ? Math.min(1, left / total) : 0;
  const minutes = Math.round(total / 60);

  return (
    <div
      data-action="timer"
      className="mt-3 border-t border-white/5 pt-3"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-action="timer"
          disabled={quest.done}
          onClick={running ? onPause : onStart}
          className={`flex h-8 items-center gap-1.5 border px-2.5 font-mono text-[11px] tracking-wider ${
            running
              ? 'border-arcane/60 bg-arcane/15 text-arcane'
              : 'border-neon/40 bg-neon/10 text-neon hover:bg-neon/20'
          } disabled:opacity-40`}
        >
          {running ? <Pause size={12} /> : <Play size={12} />}
          {mm}:{ss}
        </button>
        <button
          type="button"
          data-action="timer"
          onClick={onReset}
          title="Сбросить таймер"
          className="flex h-8 w-8 items-center justify-center border border-white/10 text-ghost hover:text-frost"
        >
          <RotateCcw size={12} />
        </button>
        <div className="h-1.5 min-w-[72px] flex-1 overflow-hidden bg-black/50">
          <div
            className="h-full"
            style={{
              width: `${pct * 100}%`,
              background: running ? '#b026ff' : '#00f0ff',
              boxShadow: `0 0 8px ${running ? '#b026ff' : '#00f0ff'}`,
            }}
          />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {TIMER_PRESETS.map((m) => (
          <button
            key={m}
            type="button"
            data-action="timer"
            disabled={running || quest.done}
            onClick={() => onSetMinutes(m)}
            className={`border px-1.5 py-0.5 font-mono text-[9px] tracking-wider disabled:opacity-40 ${
              minutes === m ? 'border-neon/60 bg-neon/10 text-neon' : 'border-white/10 text-ghost hover:border-neon/40'
            }`}
          >
            {m} МИН
          </button>
        ))}
      </div>
    </div>
  );
}

/** Взрыв неоновых частиц из центра карточки. */
function Burst({ seed }) {
  const parts = useRef(
    Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 46 + Math.random() * 90;
      return { dx: Math.cos(a) * dist, dy: Math.sin(a) * dist, s: 2 + Math.random() * 4, purple: i % 5 === 0 };
    })
  ).current;
  return (
    <div key={seed} className="pointer-events-none absolute left-8 top-1/2 z-20">
      {parts.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-full"
          style={{
            width: p.s, height: p.s,
            background: p.purple ? '#b026ff' : '#00f0ff',
            boxShadow: `0 0 8px ${p.purple ? '#b026ff' : '#00f0ff'}`,
          }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: p.dx, y: p.dy, opacity: 0, scale: 0.2 }}
          transition={{ duration: 0.75 + Math.random() * 0.3, ease: [0.1, 0.7, 0.3, 1] }}
        />
      ))}
    </div>
  );
}

export default function QuestCard({ quest, mult, onComplete, onUndo, onDelete, onTimer, onEdit, dragControls }) {
  const [burst, setBurst] = useState(0);
  const [popup, setPopup] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(quest.text);
  const [draftXp, setDraftXp] = useState(quest.xp || 10);
  const [draftMin, setDraftMin] = useState(Math.round((quest.timerTotal || 1500) / 60));
  const gain = Math.round(quest.xp * mult);

  const openEdit = () => {
    setDraft(quest.text);
    setDraftXp(quest.xp || 10);
    setDraftMin(Math.round((quest.timerTotal || 1500) / 60));
    setEditing(true);
  };

  const saveEdit = () => {
    const text = draft.trim();
    if (!text) return;
    onEdit?.({ text, xp: Number(draftXp), minutes: Number(draftMin) });
    setEditing(false);
  };

  const markDone = () => {
    setBurst(Date.now());
    setPopup({ id: Date.now(), gain });
    onComplete(quest, gain);
    setTimeout(() => setPopup(null), 1200);
  };

  const toggle = () => {
    if (quest.done) onUndo(quest);
    else markDone();
  };

  const onRowClick = (e) => {
    if (editing) return;
    if (e.target.closest('[data-action]')) return;
    toggle();
  };

  return (
    <motion.div
      layout
      data-quest-id={quest.id}
      onClick={onRowClick}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }}
      className={`holo-panel holo-hover group relative cursor-pointer overflow-visible p-4 outline-none focus-visible:ring-2 focus-visible:ring-neon/60 ${quest.done ? 'border-vital/30' : ''}`}
      style={quest.done ? { boxShadow: 'inset 0 0 26px rgba(0,255,157,0.05), 0 0 16px rgba(0,255,157,0.08)' } : undefined}
    >
      <AnimatePresence>{burst > 0 && <Burst key={burst} seed={burst} />}</AnimatePresence>

      {/* всплывающий +EXP */}
      <AnimatePresence>
        {popup && (
          <motion.div
            key={popup.id}
            className="pointer-events-none absolute right-6 top-1 z-30 font-mono text-sm font-bold text-neon"
            style={{ textShadow: '0 0 12px #00f0ff' }}
            initial={{ opacity: 0, y: 6, scale: 0.7 }}
            animate={{ opacity: 1, y: -30, scale: 1.15 }}
            exit={{ opacity: 0, y: -44 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          >
            +{popup.gain} EXP
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-3.5">
        {dragControls && (
          <button
            type="button"
            data-action="drag"
            title="Перетащить квест"
            aria-label={`Переместить квест «${quest.text}»`}
            onPointerDown={(e) => { e.preventDefault(); dragControls.start(e); }}
            className="touch-none shrink-0 cursor-grab p-1 text-ghost/50 transition-colors hover:text-neon active:cursor-grabbing"
          >
            <GripVertical size={15} />
          </button>
        )}
        <span data-complete>
          <TaskCheckbox
            checked={quest.done}
            onToggle={toggle}
            variant="hex"
            label={quest.done ? `Снять отметку: ${quest.text}` : `Отметить: ${quest.text}`}
          />
        </span>

        <div className="min-w-0 flex-1 select-none">
          {editing ? (
            <form
              data-action="edit"
              className="flex flex-col gap-2"
              onSubmit={(e) => { e.preventDefault(); saveEdit(); }}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setEditing(false); }}
                maxLength={60}
                className="w-full border border-neon/40 bg-black/60 px-2 py-1.5 font-mono text-[12px] text-frost"
              />
              <div className="flex flex-wrap gap-1.5">
                <select
                  value={draftXp}
                  onChange={(e) => setDraftXp(Number(e.target.value))}
                  className="border border-white/10 bg-black/60 px-2 py-1 font-mono text-[10px] text-neon"
                >
                  <option value={10}>+10 EXP</option>
                  <option value={20}>+20 EXP</option>
                  <option value={30}>+30 EXP</option>
                </select>
                <select
                  value={draftMin}
                  onChange={(e) => setDraftMin(Number(e.target.value))}
                  disabled={Boolean(quest.timerEndsAt)}
                  className="border border-white/10 bg-black/60 px-2 py-1 font-mono text-[10px] text-gold disabled:opacity-40"
                >
                  {[10, 15, 25, 30, 45, 60].map((m) => <option key={m} value={m}>{m} мин</option>)}
                </select>
                <button type="submit" className="border border-vital/50 px-2 py-1 text-vital" title="Сохранить">
                  <Check size={13} />
                </button>
                <button type="button" onClick={() => setEditing(false)} className="border border-white/10 px-2 py-1 text-ghost" title="Отмена">
                  <X size={13} />
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={`font-display text-base font-semibold tracking-wide transition-all ${quest.done ? 'text-ghost line-through decoration-vital/60' : 'text-frost'}`}>
                {quest.text}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-wider">
                <span className={quest.done ? 'text-vital' : 'text-neon/80'}>
                  {quest.done ? `ВЫПОЛНЕНО · +${quest.gained} EXP` : `НАГРАДА: +${gain} EXP`}
                </span>
                {quest.done && <Sparkles size={10} className="text-vital" />}
                {quest.bonus && (
                  <span className="inline-flex items-center gap-1 border border-arcane/50 bg-arcane/10 px-1.5 py-px text-[9px] tracking-widest text-arcane" style={{ textShadow: '0 0 8px rgba(176,38,255,0.6)' }}>
                    <Zap size={9} /> ВНЕЗАПНЫЙ КВЕСТ · ×2
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* действия */}
        {!editing && (
          <button
            type="button"
            data-action="edit"
            onClick={(e) => { e.stopPropagation(); openEdit(); }}
            title="Редактировать квест"
            className="touch-manipulation p-2 text-ghost hover:text-neon"
          >
            <Pencil size={13} />
          </button>
        )}
        <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          {quest.done && (
            <button
              type="button"
              data-action="undo"
              onClick={(e) => { e.stopPropagation(); onUndo(quest); }}
              title="Отменить выполнение"
              className="touch-manipulation p-2 text-ghost hover:text-gold"
            >
              <RotateCcw size={13} />
            </button>
          )}
          <button
            type="button"
            data-action="delete"
            onClick={(e) => { e.stopPropagation(); onDelete(quest); }}
            title="Удалить квест"
            className="touch-manipulation p-2 text-ghost hover:text-danger"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <QuestTimer
        quest={quest}
        onStart={() => onTimer?.('START_QUEST_TIMER')}
        onPause={() => onTimer?.('PAUSE_QUEST_TIMER')}
        onReset={() => onTimer?.('RESET_QUEST_TIMER')}
        onSetMinutes={(minutes) => onTimer?.('SET_QUEST_TIMER', { minutes })}
        onFinish={() => {
          onTimer?.('RESET_QUEST_TIMER');
          if (!quest.done) markDone();
        }}
      />

      {/* нижняя голографическая линия при выполнении */}
      {quest.done && (
        <motion.div
          className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-vital via-neon to-transparent"
          initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 0.6 }}
          style={{ boxShadow: '0 0 10px rgba(0,255,157,0.6)' }}
        />
      )}
    </motion.div>
  );
}
