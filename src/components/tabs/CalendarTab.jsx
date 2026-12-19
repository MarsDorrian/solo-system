import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Flag, Flame, Star, Trash2, Zap } from 'lucide-react';
import { Panel, SectionTitle, Chip } from '../ui';
import { RANKS, STREAK_MARKS, todayStr } from '../../game/constants';

const WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

const KIND = {
  start: { label: 'Старт', color: '#00f0ff', icon: Star },
  perfect: { label: 'Идеальный день', color: '#00ff9d', icon: Flag },
  streak: { label: 'Серия', color: '#ffb020', icon: Flame },
  level: { label: 'Уровень', color: '#b026ff', icon: Zap },
  custom: { label: 'Заметка', color: '#d9f6ff', icon: Flag },
  deadline: { label: 'Дедлайн', color: '#ff2d55', icon: Clock3 },
};

function monthCells(year, month) {
  const first = new Date(year, month, 1);
  const pad = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: pad }, () => null);
  for (let day = 1; day <= count; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7) cells.push(null);
  return cells;
}

function tone(entry) {
  if (!entry || !entry.total) return { background: 'rgba(255,255,255,0.03)' };
  const ratio = entry.done / entry.total;
  if (ratio >= 1) return { background: '#00ff9d', boxShadow: '0 0 10px rgba(0,255,157,0.55)' };
  if (ratio >= 0.5) return { background: 'rgba(0,240,255,0.55)' };
  if (ratio > 0) return { background: 'rgba(0,240,255,0.22)' };
  return { background: 'rgba(255,255,255,0.05)' };
}

export default function CalendarTab({ state, derived, dispatch, notify }) {
  const today = todayStr();
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState(today);
  const [note, setNote] = useState('');

  const history = useMemo(() => Object.fromEntries((state.history || []).map((h) => [h.date, h])), [state.history]);
  const byDate = useMemo(() => {
    const map = {};
    for (const m of state.milestones || []) {
      (map[m.date] ||= []).push(m);
    }
    return map;
  }, [state.milestones]);

  const cells = monthCells(cursor.y, cursor.m);
  const entry = history[selected];
  const pins = byDate[selected] || [];
  const nextStreak = STREAK_MARKS.find((n) => n > (state.streak || 0));
  const nextRank = [...RANKS].reverse().find((r) => r.min > derived.level);

  const shift = (dir) => {
    const d = new Date(cursor.y, cursor.m + dir, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
  };

  const addNote = (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    dispatch({ type: 'ADD_MILESTONE', date: selected, title: note.trim() });
    notify(`Ключевая точка: «${note.trim()}» · ${selected}.`, 'info');
    setNote('');
  };

  return (
    <div className="space-y-5">
      <SectionTitle
        icon={CalendarDays}
        right={<Chip color="#00f0ff">СЕРИЯ {state.streak} · РЕКОРД {state.bestStreak}</Chip>}
      >
        Календарь
      </SectionTitle>

      <div className="grid gap-3 sm:grid-cols-3">
        <Panel className="p-3.5">
          <div className="font-mono text-[9px] tracking-[0.2em] text-ghost">ДО УРОВНЯ {derived.level + 1}</div>
          <div className="mt-1 font-display text-xl font-bold text-neon">{Math.max(0, derived.need - derived.xp)} EXP</div>
        </Panel>
        <Panel className="p-3.5">
          <div className="font-mono text-[9px] tracking-[0.2em] text-ghost">СЛЕДУЮЩАЯ СЕРИЯ</div>
          <div className="mt-1 font-display text-xl font-bold text-gold">
            {nextStreak ? `${nextStreak - state.streak} дн. до ${nextStreak}` : 'Все вехи взяты'}
          </div>
        </Panel>
        <Panel className="p-3.5">
          <div className="font-mono text-[9px] tracking-[0.2em] text-ghost">СЛЕДУЮЩИЙ РАНГ</div>
          <div className="mt-1 font-display text-xl font-bold" style={{ color: nextRank?.color || '#b026ff' }}>
            {nextRank ? `${nextRank.rank} · ур. ${nextRank.min}` : 'S-ранг'}
          </div>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <Panel className="p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <button type="button" onClick={() => shift(-1)} className="border border-white/10 p-2 text-ghost hover:text-neon" aria-label="Предыдущий месяц">
              <ChevronLeft size={16} />
            </button>
            <div className="text-center">
              <div className="font-display text-lg font-bold uppercase tracking-[0.18em] text-frost">
                {MONTHS[cursor.m]} {cursor.y}
              </div>
              <button
                type="button"
                onClick={() => { setCursor({ y: now.getFullYear(), m: now.getMonth() }); setSelected(today); }}
                className="font-mono text-[9px] tracking-widest text-ghost hover:text-neon"
              >
                СЕГОДНЯ
              </button>
            </div>
            <button type="button" onClick={() => shift(1)} className="border border-white/10 p-2 text-ghost hover:text-neon" aria-label="Следующий месяц">
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1">
            {WEEK.map((d) => (
              <div key={d} className="text-center font-mono text-[9px] tracking-widest text-ghost">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, i) => {
              if (!date) return <div key={`e-${i}`} />;
              const key = todayStr(date);
              const future = key > today;
              const dayEntry = history[key];
              const marked = (byDate[key] || []).length > 0;
              const active = key === selected;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={future}
                  onClick={() => setSelected(key)}
                  className={`relative flex aspect-square flex-col items-center justify-center border font-mono text-[11px] transition-colors ${
                    active ? 'border-neon text-frost' : 'border-transparent text-frost/80'
                  } ${future ? 'cursor-default text-ghost/30' : 'hover:border-neon/30'}`}
                  style={future ? undefined : tone(dayEntry)}
                  title={dayEntry ? `${key}: ${dayEntry.done}/${dayEntry.total}, ${dayEntry.xp} EXP` : key}
                >
                  <span className={key === today ? 'font-bold text-neon' : ''}>{date.getDate()}</span>
                  {marked && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-gold" style={{ boxShadow: '0 0 6px #ffb020' }} />}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 font-mono text-[9px] text-ghost">
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5" style={{ background: 'rgba(255,255,255,0.05)' }} /> пусто</span>
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5" style={{ background: 'rgba(0,240,255,0.55)' }} /> часть</span>
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 bg-vital" /> день закрыт</span>
            <span className="flex items-center gap-1"><i className="inline-block h-1.5 w-1.5 rounded-full bg-gold" /> ключевая точка</span>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-4">
            <div className="font-mono text-[10px] tracking-[0.25em] text-neon">{selected}</div>
            <div className="mt-2 font-display text-2xl font-bold text-frost">
              {entry ? `${entry.done}/${entry.total || 0}` : '—'}
              <span className="ml-2 text-sm text-ghost">квестов</span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-ghost">{entry?.xp || 0} EXP за день</div>
            <div className="mt-3 space-y-2">
              {pins.length === 0 && <p className="font-mono text-[10px] text-ghost">Ключевых точек нет.</p>}
              {pins.map((pin) => {
                const meta = KIND[pin.kind] || KIND.custom;
                const Icon = meta.icon;
                return (
                  <div key={pin.id} className="flex items-start gap-2 border border-white/8 bg-black/30 px-2 py-1.5">
                    <Icon size={13} className="mt-0.5 shrink-0" style={{ color: meta.color }} />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[9px] tracking-widest" style={{ color: meta.color }}>{meta.label}</div>
                      <div className="font-sans text-[12px] text-frost">{pin.title}</div>
                    </div>
                    {pin.kind === 'custom' && (
                      <button
                        type="button"
                        title="Удалить заметку"
                        onClick={() => dispatch({ type: 'REMOVE_MILESTONE', id: pin.id })}
                        className="text-ghost hover:text-danger"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <form onSubmit={addNote} className="mt-3 flex gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={80}
                placeholder="Ключевая точка этого дня..."
                className="min-w-0 flex-1 border border-white/10 bg-black/50 px-2 py-2 font-mono text-[11px] text-frost placeholder:text-ghost/50"
              />
              <button type="submit" className="border border-gold/40 px-2 font-mono text-[10px] tracking-widest text-gold hover:bg-gold/10">
                МЕТКА
              </button>
            </form>
          </Panel>

          <Panel className="max-h-64 overflow-y-auto p-4">
            <div className="mb-2 font-display text-sm font-bold uppercase tracking-[0.18em] text-frost">Лента вех</div>
            <div className="space-y-2">
              {[...(state.milestones || [])].reverse().map((pin) => {
                const meta = KIND[pin.kind] || KIND.custom;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => {
                      const [y, m] = pin.date.split('-').map(Number);
                      setCursor({ y, m: m - 1 });
                      setSelected(pin.date);
                    }}
                    className="flex w-full items-baseline justify-between gap-2 text-left"
                  >
                    <span className="truncate font-sans text-[12px] text-frost/90">{pin.title}</span>
                    <span className="shrink-0 font-mono text-[9px]" style={{ color: meta.color }}>{pin.date.slice(5)}</span>
                  </button>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
      <motion.p className="font-mono text-[10px] leading-relaxed text-ghost">
        День закрывается, когда выполнены все ежедневные квесты — как в трекере привычек.
        Система сама ставит вехи: старт, идеальный день, серии 3/7/14/30 и новый уровень.
        Свою точку можно закрепить на любой прошедший или текущий день.
      </motion.p>
    </div>
  );
}
