import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Flame, Zap, Target, Brain, TrendingUp, CalendarDays, RotateCcw, Download, Upload } from 'lucide-react';
import { Panel, SectionTitle } from '../ui';
import { todayStr } from '../../game/constants';

function lastNDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(todayStr(d));
  }
  return out;
}

/** Линейный график опыта (SVG, неоновое свечение). */
function XpChart({ history }) {
  const days = lastNDays(14);
  const map = Object.fromEntries(history.map((h) => [h.date, h]));
  const vals = days.map((d) => map[d]?.xp || 0);
  const max = Math.max(40, ...vals);
  const W = 560, H = 150, P = 10;
  const pts = vals.map((v, i) => [P + (i * (W - 2 * P)) / (vals.length - 1), H - P - (v / max) * (H - 2 * P)]);
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `${P},${H - P} ${line} ${W - P},${H - P}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
      <defs>
        <linearGradient id="xpArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00f0ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#00f0ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={P} x2={W - P} y1={H - P - f * (H - 2 * P)} y2={H - P - f * (H - 2 * P)} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5" />
      ))}
      <polygon points={area} fill="url(#xpArea)" />
      <motion.polyline
        points={line} fill="none" stroke="#00f0ff" strokeWidth="2"
        style={{ filter: 'drop-shadow(0 0 5px rgba(0,240,255,0.8))' }}
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }}
      />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? 4 : 2.4} fill={i === pts.length - 1 ? '#b026ff' : '#00f0ff'} style={{ filter: 'drop-shadow(0 0 4px rgba(0,240,255,0.9))' }}>
          <title>{days[i]}: {vals[i]} EXP</title>
        </circle>
      ))}
    </svg>
  );
}

/** Столбцы выполнения квестов. */
function CompletionBars({ history }) {
  const days = lastNDays(14);
  const map = Object.fromEntries(history.map((h) => [h.date, h]));
  return (
    <div className="flex h-[130px] items-end gap-1.5">
      {days.map((d) => {
        const h = map[d];
        const ratio = h && h.total ? h.done / h.total : 0;
        const full = ratio >= 1;
        return (
          <div key={d} className="group relative flex-1" title={`${d}: ${h?.done || 0}/${h?.total || 0}`}>
            <motion.div
              className="w-full rounded-t-sm"
              style={{
                background: full ? 'linear-gradient(180deg, #00ff9d, #00f0ff)' : 'linear-gradient(180deg, rgba(0,240,255,0.55), rgba(0,240,255,0.15))',
                boxShadow: full ? '0 0 10px rgba(0,255,157,0.5)' : 'none',
              }}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(4, ratio * 118)}px` }}
              transition={{ duration: 0.6, delay: 0.03 * days.indexOf(d) }}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Тепловая карта привычек: 10 недель. */
function Heatmap({ history }) {
  const days = lastNDays(70);
  const map = Object.fromEntries(history.map((h) => [h.date, h]));
  const cell = (d) => {
    const h = map[d];
    const r = h && h.total ? h.done / h.total : 0;
    if (!h || r === 0) return { background: 'rgba(255,255,255,0.04)' };
    if (r < 0.5) return { background: 'rgba(0,240,255,0.18)' };
    if (r < 1) return { background: 'rgba(0,240,255,0.45)' };
    return { background: '#00f0ff', boxShadow: '0 0 7px rgba(0,240,255,0.7)' };
  };
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-1" style={{ gridAutoColumns: '1fr' }}>
      {days.map((d) => (
        <div key={d} className="aspect-square w-full rounded-[2px]" style={cell(d)} title={`${d}: ${map[d]?.done || 0}/${map[d]?.total || 0}`} />
      ))}
    </div>
  );
}

export default function StatsTab({ state, derived, dispatch, notify, onExport, onImport }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const totalXpWeek = state.history.slice(-7).reduce((s, h) => s + h.xp, 0);
  const completionRate = (() => {
    const last = state.history.slice(-14);
    const done = last.reduce((s, h) => s + h.done, 0);
    const total = last.reduce((s, h) => s + h.total, 0);
    return total ? Math.round((done / total) * 100) : 0;
  })();

  const stats = [
    { icon: Zap, label: 'УРОВЕНЬ', value: derived.level, color: '#00f0ff' },
    { icon: TrendingUp, label: 'ВСЕГО EXP', value: state.totalXp, color: '#7df9ff' },
    { icon: Flame, label: 'СЕРИЯ', value: `${state.streak} дн.`, color: '#ffb020' },
    { icon: Target, label: 'КВЕСТОВ ВЫПОЛНЕНО', value: state.totalCompleted, color: '#00ff9d' },
    { icon: Brain, label: 'ФОКУС-СЕССИЙ', value: state.focusSessions, color: '#4d7cff' },
    { icon: CalendarDays, label: 'ВЫПОЛНЕНИЕ ЗА 14 ДН.', value: `${completionRate}%`, color: '#b026ff' },
  ];

  const reset = () => {
    if (!confirmReset) { setConfirmReset(true); setTimeout(() => setConfirmReset(false), 3000); return; }
    dispatch({ type: 'RESET' });
    setConfirmReset(false);
    notify('Профиль Игрока сброшен. Переинициализация Системы... Новая игра началась.', 'warning');
  };

  return (
    <div className="space-y-5">
      <SectionTitle icon={BarChart3}>Статистика</SectionTitle>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map(({ icon: Icon, label, value, color }) => (
          <Panel key={label} className="holo-hover p-3.5 text-center">
            <Icon size={15} className="mx-auto mb-1.5" style={{ color, filter: `drop-shadow(0 0 6px ${color})` }} />
            <div className="font-mono text-xl font-bold" style={{ color, textShadow: `0 0 12px ${color}66` }}>{value}</div>
            <div className="mt-1 font-mono text-[8.5px] tracking-[0.18em] text-ghost">{label}</div>
          </Panel>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-display text-sm font-bold uppercase tracking-[0.2em] text-frost">Опыт за 14 дней</span>
            <span className="font-mono text-[10px] text-neon">+{totalXpWeek} EXP / НЕД.</span>
          </div>
          <XpChart history={state.history} />
        </Panel>
        <Panel className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-display text-sm font-bold uppercase tracking-[0.2em] text-frost">Выполнение квестов</span>
            <span className="font-mono text-[10px] text-ghost">ЗЕЛЁНЫЙ = 100% ДНЯ</span>
          </div>
          <CompletionBars history={state.history} />
        </Panel>
      </div>

      <Panel className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-display text-sm font-bold uppercase tracking-[0.2em] text-frost">Карта активности · 10 недель</span>
          <div className="flex items-center gap-1.5 font-mono text-[9px] text-ghost">
            0%
            {['rgba(255,255,255,0.04)', 'rgba(0,240,255,0.18)', 'rgba(0,240,255,0.45)', '#00f0ff'].map((b) => (
              <span key={b} className="h-3 w-3 rounded-[2px]" style={{ background: b }} />
            ))}
            100%
          </div>
        </div>
        <Heatmap history={state.history} />
      </Panel>

      <Panel className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <motion.div className="relative h-14 w-14 shrink-0 self-center sm:self-auto">
          <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
            <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
            <motion.circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="#00f0ff"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 26}
              initial={false}
              animate={{ strokeDashoffset: 2 * Math.PI * 26 * (1 - derived.xp / derived.need) }}
              style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,0.7))' }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-bold text-neon">
            {derived.level}
          </span>
        </motion.div>
        <motion.div
          className="min-w-0 flex-1 font-mono text-[11px] leading-relaxed text-frost/85"
          key={derived.need - derived.xp}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
        >
          До уровня {derived.level + 1} осталось{' '}
          <span className="font-bold text-neon">{Math.max(0, derived.need - derived.xp)} EXP</span>.
          {' '}Серия {state.streak} дн. · Рекорд {state.bestStreak} дн.
        </motion.div>
        <motion.div
          className="flex flex-wrap justify-center gap-2 sm:justify-end"
          animate={{ scale: [1, 1.02, 1] }}
          transition={{ duration: 4, repeat: Infinity }}
        >
          <button
            type="button"
            onClick={onExport}
            className="flex items-center gap-1.5 border border-neon/35 bg-neon/5 px-3 py-1.5 font-mono text-[10px] tracking-widest text-neon hover:bg-neon/15"
          >
            <Download size={11} /> ЭКСПОРТ
          </button>
          <button
            type="button"
            onClick={onImport}
            className="flex items-center gap-1.5 border border-arcane/35 bg-arcane/5 px-3 py-1.5 font-mono text-[10px] tracking-widest text-arcane hover:bg-arcane/15"
          >
            <Upload size={11} /> ИМПОРТ
          </button>
        </motion.div>
      </Panel>

      <div className="flex flex-col gap-3 border-t border-white/5 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono text-[10px] text-ghost">Данные Игрока хранятся локально. Экспорт — резервная копия; Ctrl+K → команды.</span>
        <button
          type="button"
          onClick={reset}
          className={`flex items-center justify-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] tracking-widest transition-all ${confirmReset ? 'border-danger bg-danger/15 text-danger danger-breathe' : 'border-white/10 text-ghost hover:border-danger/50 hover:text-danger'}`}
        >
          <RotateCcw size={11} /> {confirmReset ? 'ТОЧНО СБРОСИТЬ? НАЖМИ ЕЩЁ РАЗ' : 'СБРОСИТЬ ПРОГРЕСС'}
        </button>
      </div>
    </div>
  );
}
