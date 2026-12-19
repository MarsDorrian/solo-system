// ─── СИСТЕМА: недельные испытания (авто-трекинг из истории) ──────────────────
import { todayStr } from './constants';

export const WEEKLIES = [
  {
    id: 'w-perfect', name: 'Идеальная неделя', icon: 'ShieldCheck', color: '#00ff9d',
    desc: 'Закрыть все ежедневные квесты за 5 дней недели', goal: 5, unit: 'дн.', xp: 60, shards: 10,
  },
  {
    id: 'w-focus', name: 'Глубокое погружение', icon: 'Brain', color: '#4d7cff',
    desc: 'Завершить 5 фокус-сессий за неделю', goal: 5, unit: 'сесс.', xp: 50, shards: 8,
  },
  {
    id: 'w-harvest', name: 'Жатва опыта', icon: 'Zap', color: '#ffb020',
    desc: 'Заработать 150 XP за неделю любым способом', goal: 150, unit: 'XP', xp: 40, shards: 8,
  },
];
export const weeklyById = (id) => WEEKLIES.find((w) => w.id === id);

/** Ключ ISO-недели, напр. «2026-W51». */
export function weekKey(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((date - firstThursday) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Дата понедельника текущей недели (YYYY-MM-DD). */
export function weekStartDate(d = new Date()) {
  const mon = new Date(d);
  mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return todayStr(mon);
}

export const emptyWeekly = () => ({ weekKey: weekKey(), focus: 0, claimed: [] });

/** Прогресс каждого испытания: { [id]: { value, goal, done, claimed } }. */
export function weeklyProgress(state) {
  const start = weekStartDate();
  const weekHistory = (state.history || []).filter((h) => h.date >= start);
  const perfectDays = weekHistory.filter((h) => h.total > 0 && h.done >= h.total).length;
  const weekXp = weekHistory.reduce((sum, h) => sum + (h.xp || 0), 0);
  const values = {
    'w-perfect': perfectDays,
    'w-focus': state.weekly?.focus || 0,
    'w-harvest': weekXp,
  };
  const claimed = state.weekly?.claimed || [];
  const out = {};
  for (const w of WEEKLIES) {
    const value = values[w.id] || 0;
    out[w.id] = { value, goal: w.goal, done: value >= w.goal, claimed: claimed.includes(w.id) };
  }
  return out;
}
