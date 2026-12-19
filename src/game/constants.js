// ─── СИСТЕМА: игровые константы ──────────────────────────────────────────────

export const todayStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const xpForLevel = (level) => 100 + (level - 1) * 25;

/** Уровень и прогресс выводятся из суммарного опыта. */
export function levelFromXp(totalXp) {
  let level = 1;
  let rest = Math.max(0, Math.round(totalXp));
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level);
    level += 1;
  }
  return { level, xp: rest, need: xpForLevel(level) };
}

export const RANKS = [
  { min: 30, rank: 'S', color: '#b026ff', label: 'МОНАРХ' },
  { min: 20, rank: 'A', color: '#ff2d78', label: 'ЭЛИТА' },
  { min: 15, rank: 'B', color: '#ffb020', label: 'ВЕТЕРАН' },
  { min: 10, rank: 'C', color: '#00ff9d', label: 'ОХОТНИК' },
  { min: 5, rank: 'D', color: '#00f0ff', label: 'НОВИЧОК+' },
  { min: 1, rank: 'E', color: '#7a8aa0', label: 'НОВИЧОК' },
];
export const rankForLevel = (level) => RANKS.find((r) => level >= r.min);

export const STEP_XP = 40;
export const FOCUS_XP = 15;

/** Стартовый пул характеристик Игрока «Марс», уровень 1. Сумма — 20. */
export const STARTING_STATS = {
  str: 4,
  agi: 5,
  int: 8,
  wil: 3,
};
export const STAT_META = [
  { key: 'str', label: 'СИЛА', hint: 'тело' },
  { key: 'agi', label: 'ЛОВК', hint: 'реакция' },
  { key: 'int', label: 'ИНТ', hint: 'ум' },
  { key: 'wil', label: 'ВОЛЯ', hint: 'характер' },
];

export const STAT_CAP = 30;
export const STREAK_MARKS = [3, 7, 14, 30, 60, 100];

export function playerStats(state) {
  return { ...STARTING_STATS, ...(state?.stats || {}) };
}

/** 1 свободное очко за каждый уровень после первого. */
export function pointsForLevel(level) {
  return Math.max(0, level - 1);
}

/**
 * Эффекты характеристик:
 * сила — запас HP, интеллект — % к опыту, ловкость — бонус фокуса, воля — MP за закрытый день.
 */
export function statBonus(stats) {
  return {
    hp: stats.str,
    xpRate: 1 + Math.floor(stats.int / 2) * 0.01,
    focusFlat: Math.floor(stats.agi / 2),
    dayMp: 10 + Math.floor(stats.wil / 3),
  };
}

export function xpMultiplier(state) {
  return (equippedTitle(state)?.mult ?? 1) * statBonus(playerStats(state)).xpRate;
}

export function xpGain(state, base) {
  return Math.round(Math.max(0, base) * xpMultiplier(state));
}

export function focusGain(state) {
  return xpGain(state, FOCUS_XP + statBonus(playerStats(state)).focusFlat);
}

export function perfectDayMp(state) {
  return statBonus(playerStats(state)).dayMp;
}

// ─── Титулы: условие, множитель опыта, цвет ауры ─────────────────────────────
export const TITLES = [
  {
    id: 'survivor', name: 'Тот, кто клялся выжить', mult: 1.0, aura: '#00f0ff',
    condition: 'Стартовый титул каждого Игрока',
    check: () => true,
  },
  {
    id: 'rising', name: 'Восходящий', mult: 1.05, aura: '#4d7cff',
    condition: 'Серия из 3 дней подряд',
    check: (s) => s.bestStreak >= 3,
  },
  {
    id: 'hunter', name: 'Настоящий Охотник', mult: 1.1, aura: '#00ff9d',
    condition: 'Серия из 7 дней подряд',
    check: (s) => s.bestStreak >= 7,
  },
  {
    id: 'grinder', name: 'Истребитель рутины', mult: 1.1, aura: '#ffb020',
    condition: 'Выполнить 100 ежедневных квестов',
    check: (s) => s.totalCompleted >= 100,
  },
  {
    id: 'focused', name: 'Повелитель фокуса', mult: 1.1, aura: '#4d7cff',
    condition: 'Завершить 10 фокус-сессий',
    check: (s) => s.focusSessions >= 10,
  },
  {
    id: 'collector', name: 'Коллекционер', mult: 1.12, aura: '#ffd700',
    condition: 'Купить 5 предметов в Магазине Системы',
    check: (s) => (s.totalPurchases || 0) >= 5,
  },
  {
    id: 'shieldbearer', name: 'Щитоносец', mult: 1.12, aura: '#7fff2d',
    condition: 'Пережить пропущенный день со Щитом серии',
    check: (s) => (s.shieldSaves || 0) >= 1,
  },
  {
    id: 'necromancer', name: 'Некромант', mult: 1.15, aura: '#8f6fff',
    condition: 'Собрать 8 теней в Армию Теней',
    check: (s) => (s.shadowCollection || []).length >= 8,
  },
  {
    id: 'gatekeeper', name: 'Страж Врат', mult: 1.18, aura: '#00f0ff',
    condition: 'Закрыть 3 врат в экшен-режиме «Врата»',
    check: (s) => (s.clearedGates || []).length >= 3,
  },
  {
    id: 'monarch', name: 'Монарх Теней', mult: 1.25, aura: '#b026ff',
    condition: 'Достичь 15 уровня', rare: true,
    check: (s) => levelFromXp(s.totalXp).level >= 15,
  },
];
export const titleById = (id) => TITLES.find((t) => t.id === id) || TITLES[0];

/** Надетый титул. null — титул снят, множитель опыта остаётся ×1. */
export function equippedTitle(state) {
  if (!state?.titleId) return null;
  return TITLES.find((t) => t.id === state.titleId) || null;
}

// ─── Достижения ──────────────────────────────────────────────────────────────
export const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'Первая кровь', desc: 'Выполнить первый квест', icon: 'Swords', check: (s) => s.totalCompleted >= 1 },
  { id: 'streak_3', name: 'Разогрев', desc: 'Серия: 3 дня', icon: 'Flame', check: (s) => s.bestStreak >= 3 },
  { id: 'streak_7', name: 'Неделя охоты', desc: 'Серия: 7 дней', icon: 'Flame', rare: true, check: (s) => s.bestStreak >= 7 },
  { id: 'streak_30', name: 'Несгибаемый', desc: 'Серия: 30 дней', icon: 'Shield', rare: true, check: (s) => s.bestStreak >= 30 },
  { id: 'total_50', name: 'Полсотни', desc: '50 выполненных квестов', icon: 'Target', check: (s) => s.totalCompleted >= 50 },
  { id: 'total_100', name: 'Сотня', desc: '100 выполненных квестов', icon: 'Crosshair', rare: true, check: (s) => s.totalCompleted >= 100 },
  { id: 'level_5', name: 'Пробуждённый', desc: 'Достичь 5 уровня', icon: 'Zap', check: (s) => levelFromXp(s.totalXp).level >= 5 },
  { id: 'level_10', name: 'Двойное пробуждение', desc: 'Достичь 10 уровня', icon: 'TrendingUp', rare: true, check: (s) => levelFromXp(s.totalXp).level >= 10 },
  { id: 'quest_master', name: 'Мастер подземелий', desc: 'Завершить Главный Квест', icon: 'Trophy', rare: true, check: (s) => s.mainQuests.some((q) => q.done) },
  { id: 'focus_10', name: 'Глубокое погружение', desc: '10 фокус-сессий', icon: 'Brain', check: (s) => s.focusSessions >= 10 },
  { id: 'first_purchase', name: 'Первая покупка', desc: 'Купить предмет в Магазине Системы', icon: 'ShoppingBag', check: (s) => (s.totalPurchases || 0) >= 1 },
  { id: 'weekly_claim', name: 'Недельный чемпион', desc: 'Забрать награду недельного испытания', icon: 'CalendarCheck', check: (s) => (s.weeklyClaims || 0) >= 1 },
  { id: 'shards_100', name: 'Сокровищница', desc: 'Заработать 100 осколков маны за всё время', icon: 'Gem', rare: true, check: (s) => (s.totalShardsEarned || 0) >= 100 },
  { id: 'first_arise', name: 'Первое Восстание', desc: 'Извлечь первую тень из поверженного врага', icon: 'Ghost', check: (s) => (s.shadowCollection || []).length >= 3 },
  { id: 'shadow_lord', name: 'Полководец Теней', desc: 'Собрать 6 теней в армию', icon: 'Crown', rare: true, check: (s) => (s.shadowCollection || []).length >= 6 },
  { id: 'shadow_monarch', name: 'Владыка Теней', desc: 'Извлечь тень самого Монарха', icon: 'Flame', rare: true, check: (s) => (s.shadowCollection || []).includes('monarch') },
  { id: 'gate_first', name: 'Первые Врата', desc: 'Закрыть первые врата в экшен-режиме', icon: 'DoorOpen', check: (s) => (s.clearedGates || []).length >= 1 },
  { id: 'gate_all', name: 'Закрывший Врата', desc: 'Закрыть все 5 врат: от D до S ранга', icon: 'DoorOpen', rare: true, check: (s) => (s.clearedGates || []).length >= 5 },
  { id: 'hunt_kills_100', name: 'Истребитель монстров', desc: '100 убийств в вратах за всё время', icon: 'Swords', check: (s) => (s.hunter?.totalKills || 0) >= 100 },
  { id: 'wave_10', name: 'Ветеран волн', desc: 'Дойти до волны 10 в одном забеге', icon: 'TrendingUp', rare: true, check: (s) => (s.hunter?.bestWave || 0) >= 10 },
];

// ─── Настройки по умолчанию (хранятся в сейве) ──────────────────────────────
export const DEFAULT_SETTINGS = {
  soundOn: true,
  volume: 0.8,
  particles: true,
  reduceMotion: false,
  penaltyHour: 21,
  demoPenalty: false,
};

// ─── Шаблоны ежедневных квестов для Пробуждения ─────────────────────────────
const daily = (id, text, xp, minutes) => ({
  id, text, xp, done: false, gained: 0,
  timerTotal: minutes * 60, timerLeft: minutes * 60, timerEndsAt: null,
});

export const DAILY_TEMPLATES = [
  {
    id: 'classic', name: 'Классика Solo Leveling', desc: 'Тренировка тела + учёба, как в оригинале',
    dailies: [
      daily('d1', '100 отжиманий', 10, 15),
      daily('d2', '100 приседаний', 10, 15),
      daily('d3', '100 подъёмов пресса', 10, 10),
      daily('d4', 'Бег 10 км', 20, 60),
      daily('d-study', 'Учёба стека · 60 минут', 20, 60),
    ],
  },
  {
    id: 'study', name: 'Путь знания', desc: 'Программирование, языки и чтение',
    dailies: [
      daily('s1', 'Кодинг · 60 минут', 20, 60),
      daily('s2', 'Английский · 30 минут', 10, 30),
      daily('s3', 'Чтение · 30 минут', 10, 30),
      daily('s4', 'Разбор задач · 45 минут', 20, 45),
    ],
  },
  {
    id: 'fit', name: 'Путь тела', desc: 'Тренировки, растяжка и режим',
    dailies: [
      daily('f1', 'Зарядка · 15 минут', 10, 15),
      daily('f2', 'Тренировка · 45 минут', 20, 45),
      daily('f3', 'Растяжка · 10 минут', 10, 10),
      daily('f4', 'Прогулка · 30 минут', 10, 30),
      daily('f5', 'Сон до 23:00', 10, 10),
    ],
  },
  {
    id: 'empty', name: 'Чистый лист', desc: 'Начать без квестов и добавить свои',
    dailies: [],
  },
];
export const templateById = (id) => DAILY_TEMPLATES.find((t) => t.id === id) || DAILY_TEMPLATES[0];

// ─── Пул внезапных квестов Системы (появляются при смене дня) ────────────────
export const SUDDEN_QUESTS = [
  { text: 'Внезапная тренировка: 50 берпи', xp: 15, minutes: 15 },
  { text: 'Прочитать 20 страниц книги', xp: 10, minutes: 30 },
  { text: 'Медитация · 10 минут', xp: 10, minutes: 10 },
  { text: 'Выучить 10 новых слов', xp: 10, minutes: 15 },
  { text: 'Прогулка на воздухе · 30 минут', xp: 10, minutes: 30 },
  { text: 'Разобрать рабочее место', xp: 10, minutes: 15 },
  { text: 'Написать конспект прочитанного', xp: 15, minutes: 25 },
  { text: 'Холодный душ / закаливание', xp: 15, minutes: 10 },
];
export const SUDDEN_QUEST_CHANCE = 0.35;

/** Пересчитать разблокированные титулы/достижения после мутации состояния. */
export function evaluateUnlocks(state) {
  const newTitles = TITLES.filter((t) => !state.unlockedTitles.includes(t.id) && t.check(state)).map((t) => t.id);
  const newAch = ACHIEVEMENTS.filter((a) => !state.unlockedAchievements.includes(a.id) && a.check(state)).map((a) => a.id);
  if (!newTitles.length && !newAch.length) return state;
  return {
    ...state,
    unlockedTitles: [...state.unlockedTitles, ...newTitles],
    unlockedAchievements: [...state.unlockedAchievements, ...newAch],
  };
}
