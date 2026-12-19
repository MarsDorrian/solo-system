import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollText, Plus, Trash2, Trophy, ChevronDown, Flag } from 'lucide-react';
import TaskCheckbox from '../TaskCheckbox';
import { Panel, SectionTitle, Chip } from '../ui';
import { ding, undoSound, tickSound } from '../../game/sound';
import { STEP_XP } from '../../game/constants';

const RANK_COLORS = { S: '#b026ff', A: '#ff2d78', B: '#ffb020', C: '#00ff9d', D: '#00f0ff', E: '#7a8aa0' };

function dueMeta(due, done) {
  if (!due) return null;
  const [y, m, d] = due.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const left = Math.round((target - now) / 86400000);
  const pretty = target.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace('.', '');
  if (done) return { text: `СРОК ${pretty}`, late: false };
  if (left < 0) return { text: `ПРОСРОЧЕН · ${pretty}`, late: true };
  if (left === 0) return { text: 'СРОК СЕГОДНЯ', late: true };
  return { text: `ДО ${pretty.toUpperCase()} · ${left} ДН.`, late: left <= 7 };
}

function MainQuestCard({ quest, dispatch, notify, mult }) {
  const doneCount = quest.steps.filter((s) => s.done).length;
  const pct = (doneCount / quest.steps.length) * 100;
  const color = RANK_COLORS[quest.rank] || '#00f0ff';
  const stepGain = Math.round(STEP_XP * mult);
  const due = dueMeta(quest.due, quest.done);

  const toggle = (step) => {
    dispatch({ type: 'TOGGLE_STEP', questId: quest.id, stepId: step.id });
    if (!step.done) {
      tickSound();
      const willComplete = quest.steps.every((s) => (s.id === step.id ? true : s.done));
      if (willComplete) {
        ding();
        notify(`ГЛАВНЫЙ КВЕСТ ЗАВЕРШЁН: «${quest.title}». Награда: +${quest.reward} Опыта. Подземелье зачищено.`, 'rare', { silent: true });
      } else {
        notify(`Этап главного квеста пройден: «${step.text}». Награда: +${stepGain} Опыта.`, 'success');
      }
    } else {
      undoSound();
    }
  };

  return (
    <Panel className="holo-hover relative overflow-hidden p-5" tone={quest.done ? 'arcane' : 'neon'}>
      {quest.done && (
        <div className="pointer-events-none absolute right-4 top-4 rotate-6 border-2 border-vital/70 px-2 py-0.5 font-display text-xs font-bold uppercase tracking-[0.25em] text-vital" style={{ textShadow: '0 0 10px #00ff9d', boxShadow: '0 0 14px rgba(0,255,157,0.25)' }}>
          Зачищено
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="hex-clip flex h-10 w-9 shrink-0 items-center justify-center font-display text-lg font-bold" style={{ background: `${color}1a`, color, border: `1px solid ${color}66`, textShadow: `0 0 10px ${color}` }}>
            {quest.rank}
          </div>
          <div>
            <h3 className="font-display text-lg font-bold uppercase tracking-wide text-frost">{quest.title}</h3>
            <p className="mt-0.5 font-mono text-[11px] leading-relaxed text-ghost">{quest.desc}</p>
          </div>
        </div>
        <button onClick={() => { dispatch({ type: 'DELETE_MAIN', id: quest.id }); undoSound(); }} className="shrink-0 p-1 text-ghost/50 transition-colors hover:text-danger" title="Аннулировать квест">
          <Trash2 size={14} />
        </button>
      </div>

      {/* прогресс */}
      <div className="mt-4 flex items-center gap-3">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-sm bg-black/60">
          <motion.div
            className="h-full"
            style={{ background: `linear-gradient(90deg, ${color}66, ${color})`, boxShadow: `0 0 10px ${color}` }}
            animate={{ width: `${pct}%` }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
          />
        </div>
        <span className="font-mono text-[10px] text-ghost">{doneCount}/{quest.steps.length}</span>
      </div>

      {/* этапы */}
      <div className="mt-4 space-y-1.5">
        {quest.steps.map((step) => (
          <div
            key={step.id}
            onClick={(e) => {
              if (e.target.closest('[data-action]')) return;
              toggle(step);
            }}
            className="group flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-sm border border-transparent px-2 py-2 text-left transition-all hover:border-neon/25 hover:bg-neon/[0.05]"
          >
            <TaskCheckbox
              checked={step.done}
              onToggle={() => toggle(step)}
              variant="square"
              label={step.done ? `Снять этап: ${step.text}` : `Отметить этап: ${step.text}`}
            />
            <span className={`flex-1 select-none font-sans text-[13px] ${step.done ? 'text-ghost line-through decoration-vital/50' : 'text-frost/90'}`}>
              {step.text}
            </span>
            <span className="shrink-0 font-mono text-[9px] text-neon/70 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
              {step.done ? 'СНЯТЬ' : `+${stepGain} EXP`}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Chip color={color}><Flag size={10} /> РАНГ {quest.rank}</Chip>
          {due && <Chip color={due.late ? '#ff2d55' : '#ffb020'}>{due.text}</Chip>}
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-gold" style={{ textShadow: '0 0 8px rgba(255,176,32,0.5)' }}>
          <Trophy size={11} /> ФИНАЛЬНАЯ НАГРАДА: +{quest.reward} EXP
        </span>
      </div>
    </Panel>
  );
}

export default function MainQuestTab({ state, dispatch, notify, mult }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [steps, setSteps] = useState('');

  const add = (e) => {
    e.preventDefault();
    if (!title.trim() || !steps.trim()) return;
    dispatch({ type: 'ADD_MAIN', title, desc, steps });
    notify(`Главный квест принят: «${title.trim()}». Система будет отслеживать прогресс.`, 'info');
    setTitle(''); setDesc(''); setSteps(''); setOpen(false);
  };

  return (
    <div>
      <SectionTitle
        icon={ScrollText}
        right={
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-1.5 border border-neon/50 bg-neon/10 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-widest text-neon transition-all hover:bg-neon/20 hover:shadow-[0_0_16px_rgba(0,240,255,0.3)]"
          >
            <Plus size={13} /> Новый квест
            <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown size={13} /></motion.span>
          </button>
        }
      >
        Главные квесты
      </SectionTitle>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <Panel className="mb-5 p-4">
              <form onSubmit={add} className="space-y-2.5">
                <input
                  value={title} onChange={(e) => setTitle(e.target.value)} maxLength={70}
                  placeholder="Название квеста (долгосрочная цель / проект)"
                  className="w-full border border-white/10 bg-black/50 px-3 py-2.5 font-mono text-[12px] text-frost placeholder:text-ghost/60"
                />
                <input
                  value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={120}
                  placeholder="Описание (необязательно)"
                  className="w-full border border-white/10 bg-black/50 px-3 py-2.5 font-mono text-[12px] text-frost placeholder:text-ghost/60"
                />
                <textarea
                  value={steps} onChange={(e) => setSteps(e.target.value)} rows={4}
                  placeholder={'Этапы квеста — каждый с новой строки:\nПрочитать книгу\nПройти курс\nСдать проект'}
                  className="w-full resize-y border border-white/10 bg-black/50 px-3 py-2.5 font-mono text-[12px] text-frost placeholder:text-ghost/60"
                />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-ghost">Этап: +{Math.round(STEP_XP * mult)} EXP · Завершение: +200 EXP</span>
                  <button type="submit" className="border border-vital/50 bg-vital/10 px-4 py-2 font-display text-sm font-bold uppercase tracking-widest text-vital transition-all hover:bg-vital/20 hover:shadow-[0_0_16px_rgba(0,255,157,0.3)]">
                    Принять квест
                  </button>
                </div>
              </form>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-5 2xl:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {[...state.mainQuests].sort((a, b) => (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99')).map((q) => (
            <motion.div key={q.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}>
              <MainQuestCard quest={q} dispatch={dispatch} notify={notify} mult={mult} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {state.mainQuests.length === 0 && (
        <Panel className="p-10 text-center font-mono text-[12px] text-ghost">
          Активных главных квестов нет. Система ожидает указаний Игрока.
        </Panel>
      )}
    </div>
  );
}
