import {
  todayStr, levelFromXp, evaluateUnlocks, STEP_XP, STARTING_STATS,
  playerStats, pointsForLevel, xpGain, focusGain, perfectDayMp, STAT_CAP, STREAK_MARKS,
  DEFAULT_SETTINGS, templateById, SUDDEN_QUESTS, SUDDEN_QUEST_CHANCE,
} from './constants';
import { applyCurriculum, stackQuests } from './curriculum';
import { missionById } from './missions';
import { raidById } from './raid';
import { riftById } from './rift';
import { shadowById, STARTER_COLLECTION } from './shadows';
import { gateById, emptyHunter } from './hunt';
import { itemById, auraById, emptyBuffs, emptyItems, SHARD_REWARDS } from './shop';
import { weeklyById, weekKey, emptyWeekly, weeklyProgress } from './weeklies';

const SAVE_KEY = 'solo-system-save-v1';
export const SAVE_EXPORT_VERSION = 1;
const uid = () => Math.random().toString(36).slice(2, 10);

export function exportSaveBlob(state) {
  const payload = { v: SAVE_EXPORT_VERSION, exportedAt: new Date().toISOString(), state };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
}

export function parseImportedSave(raw) {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const state = parsed?.state ?? parsed;
  if (!state || typeof state !== 'object' || !Array.isArray(state.dailies)) {
    throw new Error('Некорректный файл сохранения');
  }
  return migrateState(state);
}

/** Заполняет поля, появившиеся в новых версиях сейва (v2.0: магазин, недельные, настройки). */
function migrateState(state) {
  const s = { ...state };
  if (!Array.isArray(s.mainQuests)) s.mainQuests = [];
  if (!Array.isArray(s.history)) s.history = [];
  if (!s.unlockedTitles?.length) s.unlockedTitles = ['survivor'];
  if (!Array.isArray(s.unlockedAchievements)) s.unlockedAchievements = [];
  for (const key of ['clearedRaids', 'clearedRifts', 'clearedMissions']) {
    if (!Array.isArray(s[key])) s[key] = [];
    s[key] = s[key].filter((id) => typeof id === 'string');
  }
  // Колода → Врата: старые дуэли засчитываются как закрытые врата того же ранга.
  const DUEL_TO_GATE = { 'duel-e': 'gate-d', 'duel-d': 'gate-c', 'duel-c': 'gate-b', 'duel-b': 'gate-a', 'duel-a': 'gate-s' };
  if (!Array.isArray(s.clearedGates)) {
    s.clearedGates = (Array.isArray(s.clearedDuels) ? s.clearedDuels : []).map((id) => DUEL_TO_GATE[id]).filter(Boolean);
  }
  s.clearedGates = s.clearedGates.filter((id) => gateById(id));
  delete s.clearedDuels;
  s.hunter = { ...emptyHunter(), ...(s.hunter || {}) };
  if (typeof s.shards !== 'number' || s.shards < 0) s.shards = 0;
  s.items = { ...emptyItems(), ...(s.items || {}) };
  s.buffs = { ...emptyBuffs(), ...(s.buffs || {}) };
  if (!Array.isArray(s.ownedAuras)) s.ownedAuras = [];
  if (s.auraId === undefined) s.auraId = null;
  s.settings = { ...DEFAULT_SETTINGS, ...(s.settings || {}) };
  if (!s.weekly || s.weekly.weekKey !== weekKey()) s.weekly = emptyWeekly();
  else s.weekly = { focus: 0, claimed: [], ...s.weekly };
  for (const key of ['totalPurchases', 'shieldSaves', 'weeklyClaims', 'totalShardsEarned']) {
    if (typeof s[key] !== 'number' || s[key] < 0) s[key] = 0;
  }
  if (typeof s.shardLevelMark !== 'number') s.shardLevelMark = levelFromXp(s.totalXp || 0).level;
  if (!Array.isArray(s.shadowCollection)) s.shadowCollection = [...STARTER_COLLECTION];
  s.shadowCollection = s.shadowCollection.filter((id) => shadowById(id));
  if (!s.shadowCollection.length) s.shadowCollection = [...STARTER_COLLECTION];
  if (s.onboarded === undefined) s.onboarded = true;
  return s;
}

// ─── Стартовое состояние (демо-профиль Игрока) ───────────────────────────────
export function seedState() {
  const today = todayStr();
  const history = [{ date: today, done: 0, total: 5, xp: 0 }];

  return applyCurriculum({
    awakening: 'mars-e',
    name: 'Марс',
    titleId: 'survivor',
    totalXp: 0,
    mp: 35,
    streak: 0,
    bestStreak: 0,
    totalCompleted: 0,
    focusSessions: 0,
    streakCountedDate: null,
    lastDate: today,
    stats: { ...STARTING_STATS },
    statPoints: 0,
    startedAt: today,
    milestones: [
      { id: 'start', date: today, kind: 'start', key: 'start', title: 'Пробуждение: Марс, E-ранг' },
    ],
    dailies: templateById('classic').dailies.map((d) => ({ ...d })),
    mainQuests: [
      {
        id: 'm1', title: 'Пробуждение: путь к S-рангу', rank: 'B', reward: 200, done: false, bonusPaid: false,
        desc: 'Девяносто дней трансформации тела и разума. Система наблюдает.',
        steps: [
          { id: uid(), text: 'Составить план тренировок на неделю', done: false },
          { id: uid(), text: 'Наладить режим сна: 8 часов', done: false },
          { id: uid(), text: '30 дней без пропусков зарядки', done: false },
          { id: uid(), text: 'Пробежать полумарафон', done: false },
          { id: uid(), text: 'Норматив: 100 отжиманий за подход', done: false },
        ],
      },
      ...stackQuests(),
    ],
    unlockedTitles: ['survivor'],
    unlockedAchievements: [],
    clearedMissions: [],
    clearedRaids: [],
    clearedRifts: [],
    clearedGates: [],
    hunter: emptyHunter(),
    history,
    shards: 0,
    items: emptyItems(),
    buffs: emptyBuffs(),
    ownedAuras: [],
    auraId: null,
    settings: { ...DEFAULT_SETTINGS },
    weekly: emptyWeekly(),
    totalPurchases: 0,
    shieldSaves: 0,
    weeklyClaims: 0,
    totalShardsEarned: 0,
    shardLevelMark: 1,
    shadowCollection: [...STARTER_COLLECTION],
    onboarded: true,
  });
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...seedState(), onboarded: false };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.dailies) || parsed.awakening !== 'mars-e') return { ...seedState(), onboarded: false };
    parsed.dailies = parsed.dailies.map((d) => normalizeDaily(d));
    if (!Array.isArray(parsed.mainQuests)) parsed.mainQuests = [];
    parsed.mainQuests = parsed.mainQuests.map((q) => ({
      ...q,
      steps: (q.steps || []).map((s) => ({ ...s, done: Boolean(s.done) })),
    }));
    if (!parsed.stats) parsed.stats = { ...STARTING_STATS };
    if (parsed.statPoints == null) parsed.statPoints = 0;
    if (!parsed.startedAt) parsed.startedAt = parsed.lastDate || todayStr();
    if (!Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
      parsed.milestones = [{ id: 'start', date: parsed.startedAt, kind: 'start', key: 'start', title: 'Пробуждение: Марс, E-ранг' }];
    }
    return reconcilePoints(applyCurriculum(migrateState(parsed)));
  } catch {
    return { ...seedState(), onboarded: false };
  }
}

export function saveState(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* noop */ }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* noop */ }
}

// ─── Вспомогательные ─────────────────────────────────────────────────────────
const QUEST_MINUTES = [10, 15, 25, 30, 45, 60];
const DEFAULT_TIMER = { d1: 15 * 60, d2: 15 * 60, d3: 10 * 60, d4: 60 * 60, 'd-study': 60 * 60 };

function normalizeDaily(d) {
  const fallback = DEFAULT_TIMER[d.id] || 25 * 60;
  const timerTotal = Number(d.timerTotal) > 0 ? Number(d.timerTotal) : fallback;
  let timerLeft = Number.isFinite(Number(d.timerLeft)) ? Number(d.timerLeft) : timerTotal;
  let timerEndsAt = d.timerEndsAt || null;
  if (timerEndsAt && timerEndsAt <= Date.now()) {
    timerLeft = 0;
    timerEndsAt = null;
  }
  return {
    xp: 10,
    done: false,
    gained: 0,
    ...d,
    done: Boolean(d.done),
    gained: Number(d.gained) || 0,
    timerTotal,
    timerLeft,
    timerEndsAt,
  };
}

function pauseOtherTimers(dailies, exceptId, now) {
  return dailies.map((d) => {
    if (d.id === exceptId || !d.timerEndsAt) return d;
    return { ...d, timerLeft: Math.max(0, Math.ceil((d.timerEndsAt - now) / 1000)), timerEndsAt: null };
  });
}

function upsertHistory(state, date, dDone, dXp, dTotal = 0) {
  const history = [...state.history];
  const idx = history.findIndex((h) => h.date === date);
  if (idx >= 0) {
    const h = history[idx];
    history[idx] = { ...h, done: Math.max(0, h.done + dDone), xp: Math.max(0, h.xp + dXp), total: Math.max(0, h.total + dTotal) };
  } else {
    history.push({ date, done: Math.max(0, dDone), total: Math.max(0, dTotal), xp: Math.max(0, dXp) });
  }
  return history.slice(-400);
}

function reconcilePoints(state) {
  const stats = playerStats(state);
  const budget = pointsForLevel(levelFromXp(state.totalXp).level);
  let over = Object.keys(STARTING_STATS).reduce((sum, key) => sum + Math.max(0, stats[key] - STARTING_STATS[key]), 0) - budget;
  const next = { ...stats };
  for (const key of ['wil', 'int', 'agi', 'str']) {
    while (over > 0 && next[key] > STARTING_STATS[key]) {
      next[key] -= 1;
      over -= 1;
    }
  }
  const spent = Object.keys(STARTING_STATS).reduce((sum, key) => sum + Math.max(0, next[key] - STARTING_STATS[key]), 0);
  return { ...state, stats: next, statPoints: Math.max(0, budget - spent) };
}

function stamp(prev, next) {
  const today = todayStr();
  let ms = [...(next.milestones || [])];
  const has = (kind, key) => ms.some((m) => m.kind === kind && m.key === key);
  const add = (kind, key, title) => {
    if (has(kind, key)) return;
    ms.push({ id: uid(), date: today, kind, key, title });
  };

  if (!has('start', 'start')) {
    ms.unshift({
      id: 'start',
      date: next.startedAt || today,
      kind: 'start',
      key: 'start',
      title: 'Пробуждение Игрока',
    });
  }

  const prevLv = levelFromXp(prev.totalXp || 0).level;
  const nextLv = levelFromXp(next.totalXp || 0).level;
  for (let lv = prevLv + 1; lv <= nextLv; lv += 1) add('level', `lv-${lv}`, `Уровень ${lv}`);

  const regular = next.dailies.filter((d) => !d.bonus);
  const perfect = regular.length > 0 && regular.every((d) => d.done);
  if (perfect) add('perfect', `perfect-${today}`, 'Идеальный день');

  if ((next.streak || 0) > (prev.streak || 0)) {
    for (const mark of STREAK_MARKS) {
      if (next.streak >= mark && (prev.streak || 0) < mark) add('streak', `streak-${mark}`, `Серия ${mark} дней`);
    }
  }

  ms = ms.filter((m) => {
    if (m.kind === 'perfect' && m.date === today && !perfect) return false;
    if (m.kind === 'level') {
      const lv = Number(String(m.key).split('-')[1]);
      if (lv > nextLv) return false;
    }
    if (m.kind === 'streak' && m.date === today) {
      const n = Number(String(m.key).split('-')[1]);
      if (n > (next.streak || 0)) return false;
    }
    return true;
  });

  // Осколки за уровни (защита от фарма через undo: отметка не откатывается)
  let rewarded = next;
  const levelMark = next.shardLevelMark || 1;
  if (nextLv > levelMark) {
    rewarded = awardShards(rewarded, SHARD_REWARDS.levelUp * (nextLv - levelMark));
    rewarded = { ...rewarded, shardLevelMark: nextLv };
  }
  // Осколки за вехи серии (bestStreak монотонен — повторное пересечение невозможно)
  for (const mark of STREAK_MARKS) {
    if ((next.bestStreak || 0) >= mark && (prev.bestStreak || 0) < mark) {
      rewarded = awardShards(rewarded, SHARD_REWARDS.streakMark);
    }
  }

  return { ...rewarded, milestones: ms.slice(-120) };
}

function awardShards(state, n) {
  if (n <= 0) return state;
  return { ...state, shards: (state.shards || 0) + n, totalShardsEarned: (state.totalShardsEarned || 0) + n };
}

function commit(prev, next) {
  return stamp(prev, reconcilePoints(next));
}

// ─── Редьюсер ────────────────────────────────────────────────────────────────
export function reducer(state, action) {
  const today = todayStr();
  switch (action.type) {
    case 'COMPLETE_DAILY': {
      const q = state.dailies.find((d) => d.id === action.id);
      if (!q || q.done) return state;
      const scrollCharges = state.buffs?.xpScroll || 0;
      const gain = xpGain(state, q.xp) * (scrollCharges > 0 ? 2 : 1);
      let next = {
        ...state,
        dailies: state.dailies.map((d) => (d.id === action.id ? { ...d, done: true, gained: gain } : d)),
        totalXp: state.totalXp + gain,
        totalCompleted: state.totalCompleted + 1,
        history: upsertHistory(state, today, 1, gain),
        buffs: { ...state.buffs, xpScroll: Math.max(0, scrollCharges - 1) },
      };
      next = awardShards(next, SHARD_REWARDS.daily);
      const regular = next.dailies.filter((d) => !d.bonus);
      if (regular.length > 0 && regular.every((d) => d.done) && state.streakCountedDate !== today) {
        next = {
          ...next,
          streak: state.streak + 1,
          bestStreak: Math.max(state.bestStreak, state.streak + 1),
          streakCountedDate: today,
          mp: Math.min(100, state.mp + perfectDayMp(state)),
        };
        next = awardShards(next, SHARD_REWARDS.perfectDay);
      }
      return commit(state, evaluateUnlocks(next));
    }
    case 'UNDO_DAILY': {
      const q = state.dailies.find((d) => d.id === action.id);
      if (!q || !q.done) return state;
      let next = {
        ...state,
        dailies: state.dailies.map((d) => (d.id === action.id ? { ...d, done: false, gained: 0 } : d)),
        totalXp: Math.max(0, state.totalXp - q.gained),
        totalCompleted: Math.max(0, state.totalCompleted - 1),
        history: upsertHistory(state, today, -1, -q.gained),
      };
      next = { ...next, shards: Math.max(0, (next.shards || 0) - SHARD_REWARDS.daily) };
      if (state.streakCountedDate === today) {
        next = {
          ...next,
          streak: Math.max(0, state.streak - 1),
          streakCountedDate: null,
          mp: Math.max(0, state.mp - perfectDayMp(state)),
          shards: Math.max(0, (next.shards || 0) - SHARD_REWARDS.perfectDay),
        };
      }
      return commit(state, next);
    }
    case 'ADD_DAILY': {
      const text = (action.text || '').trim();
      if (!text) return state;
      const minutes = QUEST_MINUTES.includes(Number(action.minutes)) ? Number(action.minutes) : 25;
      const timerTotal = minutes * 60;
      return {
        ...state,
        dailies: [...state.dailies, { id: uid(), text, xp: action.xp || 10, done: false, gained: 0, timerTotal, timerLeft: timerTotal, timerEndsAt: null }],
        history: upsertHistory(state, today, 0, 0, 1),
      };
    }
    case 'EDIT_DAILY': {
      const text = (action.text || '').trim().slice(0, 60);
      if (!text) return state;
      const xp = [10, 20, 30].includes(Number(action.xp)) ? Number(action.xp) : null;
      const minutes = QUEST_MINUTES.includes(Number(action.minutes)) ? Number(action.minutes) : null;
      return {
        ...state,
        dailies: state.dailies.map((d) => {
          if (d.id !== action.id) return d;
          const next = { ...d, text };
          if (xp) next.xp = xp;
          if (minutes && !d.timerEndsAt) {
            next.timerTotal = minutes * 60;
            next.timerLeft = minutes * 60;
          }
          return next;
        }),
      };
    }
    case 'SET_QUEST_TIMER': {
      const minutes = QUEST_MINUTES.includes(Number(action.minutes)) ? Number(action.minutes) : null;
      if (!minutes) return state;
      const timerTotal = minutes * 60;
      return {
        ...state,
        dailies: state.dailies.map((d) => (
          d.id === action.id && !d.timerEndsAt ? { ...d, timerTotal, timerLeft: timerTotal } : d
        )),
      };
    }
    case 'START_QUEST_TIMER': {
      const q = state.dailies.find((d) => d.id === action.id);
      if (!q || q.done) return state;
      const now = Date.now();
      const total = q.timerTotal || 25 * 60;
      const left = q.timerLeft > 0 ? q.timerLeft : total;
      return {
        ...state,
        dailies: pauseOtherTimers(state.dailies, q.id, now).map((d) => (
          d.id === q.id ? { ...d, timerTotal: total, timerLeft: left, timerEndsAt: now + left * 1000 } : d
        )),
      };
    }
    case 'PAUSE_QUEST_TIMER': {
      const now = Date.now();
      return {
        ...state,
        dailies: state.dailies.map((d) => {
          if (d.id !== action.id || !d.timerEndsAt) return d;
          return { ...d, timerLeft: Math.max(0, Math.ceil((d.timerEndsAt - now) / 1000)), timerEndsAt: null };
        }),
      };
    }
    case 'RESET_QUEST_TIMER':
      return {
        ...state,
        dailies: state.dailies.map((d) => (
          d.id === action.id ? { ...d, timerLeft: d.timerTotal || 25 * 60, timerEndsAt: null } : d
        )),
      };
    case 'DELETE_DAILY': {
      const q = state.dailies.find((d) => d.id === action.id);
      if (!q) return state;
      let next = { ...state, dailies: state.dailies.filter((d) => d.id !== action.id), history: upsertHistory(state, today, 0, 0, -1) };
      if (q.done) {
        next = {
          ...next,
          totalXp: Math.max(0, next.totalXp - q.gained),
          totalCompleted: Math.max(0, next.totalCompleted - 1),
          shards: Math.max(0, (next.shards || 0) - SHARD_REWARDS.daily),
          history: upsertHistory(next, today, -1, -q.gained),
        };
      }
      return q.done ? commit(state, next) : next;
    }
    case 'TOGGLE_STEP': {
      const quest = state.mainQuests.find((q) => q.id === action.questId);
      if (!quest) return state;
      const step = quest.steps.find((s) => s.id === action.stepId);
      if (!step) return state;
      const turningOn = !step.done;
      const delta = turningOn ? xpGain(state, STEP_XP) : -xpGain(state, STEP_XP);
      let steps = quest.steps.map((s) => (s.id === action.stepId ? { ...s, done: turningOn } : s));
      const allDone = steps.every((s) => s.done);
      let bonus = 0;
      let bonusPaid = quest.bonusPaid;
      if (allDone && !quest.bonusPaid) { bonus = quest.reward; bonusPaid = true; }
      if (!allDone && quest.bonusPaid) { bonus = -quest.reward; bonusPaid = false; }
      const updated = { ...quest, steps, done: allDone, bonusPaid };
      return commit(state, evaluateUnlocks({
        ...state,
        mainQuests: state.mainQuests.map((q) => (q.id === quest.id ? updated : q)),
        totalXp: Math.max(0, state.totalXp + delta + bonus),
        history: upsertHistory(state, today, 0, delta + bonus),
      }));
    }
    case 'ADD_MAIN': {
      const title = (action.title || '').trim();
      const steps = (action.steps || '').split('\n').map((s) => s.trim()).filter(Boolean);
      if (!title || !steps.length) return state;
      return {
        ...state,
        mainQuests: [
          ...state.mainQuests,
          { id: uid(), title, desc: action.desc || 'Долгосрочная цель. Система наблюдает за прогрессом.', rank: 'C', reward: 200, done: false, bonusPaid: false, steps: steps.map((text) => ({ id: uid(), text, done: false })) },
        ],
      };
    }
    case 'DELETE_MAIN':
      return { ...state, mainQuests: state.mainQuests.filter((q) => q.id !== action.id) };
    case 'FOCUS_DONE': {
      const gain = focusGain(state);
      return commit(state, evaluateUnlocks({
        ...state,
        mp: Math.min(100, state.mp + 20),
        totalXp: state.totalXp + gain,
        focusSessions: state.focusSessions + 1,
        weekly: { ...state.weekly, focus: (state.weekly?.focus || 0) + 1 },
        history: upsertHistory(state, today, 0, gain),
      }));
    }
    case 'CLAIM_RAID': {
      const raid = raidById(action.id);
      if (!raid) return state;
      const cleared = Array.isArray(state.clearedRaids) ? state.clearedRaids : [];
      if (cleared.includes(raid.id)) return state;
      const gain = xpGain(state, raid.xp);
      return commit(state, evaluateUnlocks({
        ...state,
        totalXp: state.totalXp + gain,
        clearedRaids: [...cleared, raid.id],
        history: upsertHistory(state, today, 0, gain),
      }));
    }
    case 'CLAIM_RIFT': {
      const rift = riftById(action.id);
      if (!rift) return state;
      const cleared = Array.isArray(state.clearedRifts) ? state.clearedRifts : [];
      if (cleared.includes(rift.id)) return state;
      const gain = xpGain(state, rift.xp);
      return commit(state, evaluateUnlocks({
        ...state,
        totalXp: state.totalXp + gain,
        clearedRifts: [...cleared, rift.id],
        history: upsertHistory(state, today, 0, gain),
      }));
    }
    case 'HUNT_RESULT': {
      const gate = gateById(action.gateId);
      const stats = action.stats;
      if (!gate || !stats) return state;
      const cleared = Array.isArray(state.clearedGates) ? state.clearedGates : [];
      const firstClear = action.result === 'clear' && !cleared.includes(gate.id);
      const baseXp = Math.max(0, Math.round(stats.runXp || 0)) + (action.result === 'clear' ? gate.xp : 0);
      const gain = xpGain(state, baseXp);
      const shardGain = firstClear ? gate.shards : action.result === 'clear' ? 2 : 0;
      const hunter = { ...emptyHunter(), ...(state.hunter || {}) };
      let next = {
        ...state,
        totalXp: state.totalXp + gain,
        history: upsertHistory(state, today, 0, gain),
        hunter: {
          gold: hunter.gold + Math.max(0, Math.round(stats.gold || 0)),
          bestWave: Math.max(hunter.bestWave, stats.wave || 0),
          totalKills: hunter.totalKills + Math.max(0, stats.kills || 0),
          runs: hunter.runs + 1,
        },
        clearedGates: firstClear ? [...cleared, gate.id] : cleared,
      };
      next = awardShards(next, shardGain);
      if (firstClear) {
        next = {
          ...next,
          milestones: [
            ...(next.milestones || []),
            { id: uid(), date: today, kind: 'gate', key: `gate-${gate.id}`, title: `Врата закрыты: ${gate.title}` },
          ].slice(-120),
        };
      }
      return commit(state, evaluateUnlocks(next));
    }
    case 'EXTRACT_SHADOW': {
      const shadow = shadowById(action.id);
      const owned = Array.isArray(state.shadowCollection) ? state.shadowCollection : STARTER_COLLECTION;
      if (!shadow || owned.includes(shadow.id)) return state;
      return commit(state, evaluateUnlocks({
        ...state,
        shadowCollection: [...owned, shadow.id],
        milestones: [
          ...(state.milestones || []),
          { id: uid(), date: today, kind: 'shadow', key: `shadow-${shadow.id}`, title: `Восстань: ${shadow.name}` },
        ].slice(-120),
      }));
    }
    case 'RELEASE_SHADOW':
      return {
        ...state,
        shards: (state.shards || 0) + 3,
        totalShardsEarned: (state.totalShardsEarned || 0) + 3,
      };
    case 'CLAIM_MISSION': {
      const mission = missionById(action.id);
      if (!mission) return state;
      const cleared = Array.isArray(state.clearedMissions) ? state.clearedMissions : [];
      if (cleared.includes(mission.id)) return state;
      const gain = xpGain(state, mission.xp);
      return commit(state, evaluateUnlocks({
        ...state,
        totalXp: state.totalXp + gain,
        clearedMissions: [...cleared, mission.id],
        history: upsertHistory(state, today, 0, gain),
      }));
    }
    case 'ALLOCATE_STAT': {
      const key = action.key;
      if (!Object.prototype.hasOwnProperty.call(STARTING_STATS, key)) return state;
      if ((state.statPoints || 0) < 1) return state;
      const stats = playerStats(state);
      if (stats[key] >= STAT_CAP) return state;
      return { ...state, stats: { ...stats, [key]: stats[key] + 1 }, statPoints: state.statPoints - 1 };
    }
    case 'RESET_STATS':
      return { ...state, stats: { ...STARTING_STATS }, statPoints: pointsForLevel(levelFromXp(state.totalXp).level) };
    case 'ADD_MILESTONE': {
      const title = (action.title || '').trim();
      const date = action.date || today;
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return state;
      return {
        ...state,
        milestones: [
          ...(state.milestones || []),
          { id: uid(), date, kind: 'custom', key: `custom-${uid()}`, title },
        ].slice(-120),
      };
    }
    case 'REMOVE_MILESTONE':
      return {
        ...state,
        milestones: (state.milestones || []).filter((m) => !(m.id === action.id && m.kind === 'custom')),
      };
    case 'MP_DRAIN':
      return { ...state, mp: Math.max(0, state.mp - action.amount) };
    case 'SET_NAME':
      return { ...state, name: (action.name || '').trim() || state.name };
    case 'EQUIP_TITLE':
      return state.unlockedTitles.includes(action.id) ? { ...state, titleId: action.id } : state;
    case 'UNEQUIP_TITLE':
      return state.titleId ? { ...state, titleId: null } : state;
    case 'ROLLOVER': {
      if (state.lastDate === today) return state;
      const regular = state.dailies.filter((d) => !d.bonus);
      const allDone = regular.length > 0 && regular.every((d) => d.done);
      const shielded = !allDone && Boolean(state.buffs?.streakShield);
      let next = {
        ...state,
        lastDate: today,
        dailies: regular.map((d) => ({ ...d, done: false, gained: 0, timerLeft: d.timerTotal || 25 * 60, timerEndsAt: null })),
        streak: allDone || shielded ? state.streak : 0,
        streakCountedDate: null,
        mp: allDone ? Math.min(100, state.mp + 15) : Math.max(10, state.mp - 30),
        buffs: { ...state.buffs, streakShield: shielded ? false : Boolean(state.buffs?.streakShield) },
        shieldSaves: (state.shieldSaves || 0) + (shielded ? 1 : 0),
      };
      if (shielded) {
        next = {
          ...next,
          milestones: [
            ...(next.milestones || []),
            { id: uid(), date: today, kind: 'shield', key: `shield-${today}`, title: 'Щит серии поглотил штраф' },
          ].slice(-120),
        };
      }
      if (Math.random() < SUDDEN_QUEST_CHANCE) {
        const t = SUDDEN_QUESTS[Math.floor(Math.random() * SUDDEN_QUESTS.length)];
        next = {
          ...next,
          dailies: [...next.dailies, {
            id: uid(), text: t.text, xp: t.xp * 2, bonus: true, done: false, gained: 0,
            timerTotal: t.minutes * 60, timerLeft: t.minutes * 60, timerEndsAt: null,
          }],
        };
      }
      if (state.weekly?.weekKey !== weekKey()) next = { ...next, weekly: emptyWeekly() };
      return commit(state, evaluateUnlocks({
        ...next,
        history: upsertHistory(state, today, 0, 0, next.dailies.length),
      }));
    }
    case 'BUY_ITEM': {
      const item = itemById(action.id);
      if (!item || (state.shards || 0) < item.cost) return state;
      return commit(state, evaluateUnlocks({
        ...state,
        shards: state.shards - item.cost,
        items: { ...state.items, [item.id]: (state.items?.[item.id] || 0) + 1 },
        totalPurchases: (state.totalPurchases || 0) + 1,
      }));
    }
    case 'USE_ITEM': {
      const count = state.items?.[action.id] || 0;
      if (count < 1) return state;
      const items = { ...state.items, [action.id]: count - 1 };
      if (action.id === 'mana-potion') {
        return { ...state, items, mp: Math.min(100, state.mp + 30) };
      }
      if (action.id === 'xp-scroll') {
        return { ...state, items, buffs: { ...state.buffs, xpScroll: (state.buffs?.xpScroll || 0) + 3 } };
      }
      if (action.id === 'streak-shield') {
        if (state.buffs?.streakShield) return state;
        return { ...state, items, buffs: { ...state.buffs, streakShield: true } };
      }
      return state;
    }
    case 'BUY_AURA': {
      const aura = auraById(action.id);
      if (!aura || state.ownedAuras.includes(aura.id) || (state.shards || 0) < aura.cost) return state;
      return commit(state, evaluateUnlocks({
        ...state,
        shards: state.shards - aura.cost,
        ownedAuras: [...state.ownedAuras, aura.id],
        auraId: aura.id,
        totalPurchases: (state.totalPurchases || 0) + 1,
      }));
    }
    case 'EQUIP_AURA':
      if (action.id === null) return { ...state, auraId: null };
      return state.ownedAuras.includes(action.id) ? { ...state, auraId: action.id } : state;
    case 'CLAIM_WEEKLY': {
      const w = weeklyById(action.id);
      if (!w) return state;
      const prog = weeklyProgress(state)[w.id];
      if (!prog?.done || prog.claimed) return state;
      const gain = xpGain(state, w.xp);
      return commit(state, evaluateUnlocks({
        ...state,
        totalXp: state.totalXp + gain,
        shards: (state.shards || 0) + w.shards,
        totalShardsEarned: (state.totalShardsEarned || 0) + w.shards,
        weeklyClaims: (state.weeklyClaims || 0) + 1,
        weekly: { ...state.weekly, claimed: [...(state.weekly?.claimed || []), w.id] },
        history: upsertHistory(state, today, 0, gain),
      }));
    }
    case 'REORDER_DAILIES': {
      const byId = new Map(state.dailies.map((d) => [d.id, d]));
      const ordered = (action.ids || []).map((id) => byId.get(id)).filter(Boolean);
      if (ordered.length !== state.dailies.length) return state;
      return { ...state, dailies: ordered };
    }
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...(action.patch || {}) } };
    case 'INIT_PROFILE': {
      const template = templateById(action.templateId);
      const name = (action.name || '').trim().slice(0, 20) || 'Игрок';
      const fresh = seedState();
      return {
        ...fresh,
        name,
        dailies: template.dailies.map((d) => ({ ...d })),
        history: [{ date: today, done: 0, total: template.dailies.length, xp: 0 }],
        milestones: [{ id: 'start', date: today, kind: 'start', key: 'start', title: `Пробуждение: ${name}, E-ранг` }],
        onboarded: true,
      };
    }
    case 'IMPORT_STATE': {
      try {
        const imported = parseImportedSave(action.raw);
        imported.lastDate = today;
        return commit(state, evaluateUnlocks(imported));
      } catch {
        return state;
      }
    }
    case 'RESET':
      return seedState();
    default:
      return state;
  }
}

// ─── Производные значения ────────────────────────────────────────────────────
export function derive(state) {
  const { level, xp, need } = levelFromXp(state.totalXp);
  const regular = state.dailies.filter((d) => !d.bonus);
  const doneToday = regular.filter((d) => d.done).length;
  const totalToday = regular.length;
  const stats = playerStats(state);
  const habit = totalToday ? Math.round(40 + 60 * (doneToday / totalToday)) : 40;
  const hpMax = 100 + stats.str;
  const hp = Math.min(hpMax, habit + stats.str);
  return { level, xp, need, doneToday, totalToday, hp, hpMax, allDone: totalToday > 0 && doneToday === totalToday };
}
