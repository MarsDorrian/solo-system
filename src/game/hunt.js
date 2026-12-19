// ─── ВРАТА: контент экшен-режима SHADOW ASCENSION ───────────────────────────
// Чистые данные и формулы. Симуляция — в huntEngine.js, рендер — HuntCanvas.
// Прогресс героя берётся из Системы (уровень + статы), золото и рекорды
// хранятся в state.hunter. Награды за забег уходят в Систему через HUNT_RESULT.

import { levelFromXp, playerStats, rankForLevel } from './constants';

export const ARENA = { w: 2200, h: 1600, margin: 60 };
export const PILLARS = [
  { x: 520, y: 430, r: 42 }, { x: 1680, y: 430, r: 42 },
  { x: 520, y: 1170, r: 42 }, { x: 1680, y: 1170, r: 42 },
  { x: 1100, y: 800, r: 52 },
];

// ─── Врата: ранги D→S, волны мобов + боссы с извлекаемыми тенями ─────────────
export const GATES = [
  {
    id: 'gate-d', title: 'Врата D-ранга', rank: 'D', needLevel: 1, color: '#00f0ff', xp: 40, shards: 8,
    brief: 'Низшие врата на окраине города. Гоблины и волки. Первая тень ждёт извлечения.',
    mobWaves: 3, baseCount: 3, types: ['goblin', 'wolf'], eliteEvery: 3, scale: 1,
    bosses: [{ shadowId: 'hound', name: 'Гончая Разлома', hp: 380, dmg: 16, spd: 215, r: 24 }],
  },
  {
    id: 'gate-c', title: 'Красные Врата', rank: 'C', needLevel: 5, color: '#ff2d78', xp: 60, shards: 10,
    brief: 'Красные врата закрылись за спиной. Игрис, Рыцарь Крови, не пропустит никого.',
    mobWaves: 4, baseCount: 4, types: ['goblin', 'wolf', 'assassin'], eliteEvery: 2, scale: 1.15,
    bosses: [{ shadowId: 'igris', name: 'Игрис, Рыцарь Крови', hp: 620, dmg: 22, spd: 235, r: 26 }],
  },
  {
    id: 'gate-b', title: 'Ледяное Подземелье', rank: 'B', needLevel: 10, color: '#7df9ff', xp: 85, shards: 12,
    brief: 'Два босса подряд: ледяной медведь и князь эльфов. Мороз и ярость.',
    mobWaves: 5, baseCount: 4, types: ['wolf', 'shaman', 'brute'], eliteEvery: 2, scale: 1.3,
    bosses: [
      { shadowId: 'tank', name: 'Ледяной Медведь', hp: 700, dmg: 24, spd: 175, r: 32 },
      { shadowId: 'baruka', name: 'Барука, Ледяной Князь', hp: 760, dmg: 26, spd: 255, r: 24 },
    ],
  },
  {
    id: 'gate-a', title: 'Остров Джеджу', rank: 'A', needLevel: 15, color: '#7fff2d', xp: 110, shards: 14,
    brief: 'Рой пожрал всё живое на острове. Шаман и Король Роя ждут сильнейшего.',
    mobWaves: 6, baseCount: 5, types: ['goblin', 'assassin', 'shaman', 'brute'], eliteEvery: 2, scale: 1.5,
    bosses: [
      { shadowId: 'tusk', name: 'Таск, Орк-Шаман', hp: 820, dmg: 28, spd: 205, r: 26 },
      { shadowId: 'beru', name: 'Беру, Король Роя', hp: 980, dmg: 32, spd: 305, r: 24 },
    ],
  },
  {
    id: 'gate-s', title: 'Двойное Подземелье', rank: 'S', needLevel: 20, color: '#b026ff', xp: 150, shards: 20,
    brief: 'Врата за гранью смерти. Кайсель охраняет трон, а за ним — сам Монарх.',
    mobWaves: 7, baseCount: 5, types: ['assassin', 'shaman', 'brute', 'guardian'], eliteEvery: 2, scale: 1.75,
    bosses: [
      { shadowId: 'kaisel', name: 'Кайсель, Страж Неба', hp: 1050, dmg: 34, spd: 295, r: 26 },
      { shadowId: 'monarch', name: 'Монарх Разлома', hp: 1400, dmg: 40, spd: 245, r: 30 },
    ],
  },
];
export const gateById = (id) => GATES.find((g) => g.id === id);
export const gateWaveTotal = (gate) => gate.mobWaves + gate.bosses.length;

// ─── Типы врагов ─────────────────────────────────────────────────────────────
// atk.parryable: оранжевый телеграф — можно парировать (Q); красный — только уклонение.
export const ETYPES = {
  goblin: {
    name: 'Гоблин-налётчик', r: 13, hp: 55, spd: 195, dmg: 10, xp: 8, gold: 7,
    color: '#77875f', eye: '#ff5b4d',
    atk: { kind: 'lunge', windup: 0.55, trigger: 170, speed: 660, dur: 0.24, recover: 0.75, parryable: true },
    shadow: { name: 'Теневой пехотинец', role: 'damage', dmg: 9, hp: 70, spd: 250 },
  },
  wolf: {
    name: 'Пещерный волк', r: 12, hp: 42, spd: 305, dmg: 8, xp: 7, gold: 5,
    color: '#8b93a7', eye: '#ff5b4d',
    atk: { kind: 'bite', windup: 0.38, trigger: 95, arc: 1.8, range: 88, recover: 0.55, parryable: true },
    shadow: { name: 'Теневой ловчий', role: 'damage', dmg: 7, hp: 55, spd: 320 },
  },
  guardian: {
    name: 'Багровый страж', r: 26, hp: 330, spd: 125, dmg: 26, xp: 45, gold: 60,
    color: '#8f2f3f', eye: '#ffb02e', elite: true, poiseMax: 100,
    atk: { kind: 'swing', windup: 0.85, trigger: 145, arc: 2.5, range: 140, recover: 0.9, parryable: true },
    atk2: { kind: 'slam', windup: 1.05, trigger: 130, radius: 180, dmg: 34, recover: 1.3, parryable: false },
    shadow: { name: 'Теневой рыцарь', role: 'tank', dmg: 15, hp: 220, spd: 190 },
  },
  shaman: {
    name: 'Шаман Роя', r: 14, hp: 70, spd: 150, dmg: 12, xp: 14, gold: 12,
    color: '#5f4b8b', eye: '#b026ff',
    atk: { kind: 'bolt', windup: 0.8, trigger: 360, speed: 380, recover: 1.6, parryable: false },
    shadow: { name: 'Теневой шаман', role: 'damage', dmg: 11, hp: 60, spd: 220 },
  },
  assassin: {
    name: 'Теневой убийца', r: 12, hp: 60, spd: 330, dmg: 14, xp: 15, gold: 11,
    color: '#3f3f56', eye: '#ff2d78',
    atk: { kind: 'lunge', windup: 0.42, trigger: 240, speed: 780, dur: 0.22, recover: 0.7, parryable: true },
    shadow: { name: 'Теневой клинок', role: 'damage', dmg: 12, hp: 55, spd: 340 },
  },
  brute: {
    name: 'Костолом', r: 24, hp: 260, spd: 120, dmg: 24, xp: 38, gold: 45,
    color: '#6b4f2f', eye: '#ffb02e', elite: true, poiseMax: 80,
    atk: { kind: 'swing', windup: 0.95, trigger: 150, arc: 2.6, range: 150, recover: 1.0, parryable: true },
    atk2: { kind: 'slam', windup: 1.15, trigger: 135, radius: 190, dmg: 32, recover: 1.4, parryable: false },
    shadow: { name: 'Теневой костолом', role: 'tank', dmg: 14, hp: 190, spd: 175 },
  },
};

// ─── Активные скиллы охотника ────────────────────────────────────────────────
export const SKILLS = [
  { id: 'dash', name: 'Теневой рывок', key: 'Shift', mp: 15, cd: 3.5, dmg: 30, desc: 'Рывок сквозь врагов: урон по пути + i-frames.' },
  { id: 'nova', name: 'Теневой взрыв', key: 'C', mp: 35, cd: 8, dmg: 45, desc: 'Взрыв тьмы вокруг охотника: урон и отброс.' },
];
export const skillById = (id) => SKILLS.find((s) => s.id === id);

// ─── Квесты забега (цепочка, награды — XP/золото забега) ─────────────────────
export const HUNT_QUESTS = [
  { id: 'kill_any', n: 'Первая кровь', need: 3, desc: 'Убей 3 монстров', xp: 30, gold: 20, ev: 'kill' },
  { id: 'extract', n: 'Восстание', need: 1, desc: 'Извлеки тень из трупа (E)', xp: 60, gold: 40, ev: 'extract' },
  { id: 'kill_elite', n: 'Охота на элиту', need: 1, desc: 'Убей элитного монстра', xp: 80, gold: 60, ev: 'kill_elite' },
  { id: 'wave', n: 'Врата закрываются', need: 4, desc: 'Достигни волны 4', xp: 100, gold: 70, ev: 'wave' },
  { id: 'loop', n: 'Контракт: зачистка', need: 12, desc: 'Убей 12 монстров', xp: 90, gold: 60, ev: 'kill', repeat: true },
];

// ─── Ранги стиля (комбо) ─────────────────────────────────────────────────────
export const STYLE_RANKS = [
  { n: 'D', s: 0, c: '#7a8aa0' }, { n: 'C', s: 60, c: '#00ff9d' }, { n: 'B', s: 140, c: '#00f0ff' },
  { n: 'A', s: 260, c: '#8f6fff' }, { n: 'S', s: 420, c: '#ffb020' }, { n: 'SS', s: 600, c: '#ff2d78' },
];

// ─── Профиль охотника из прогресса Системы ───────────────────────────────────
export function huntProfile(state) {
  const stats = playerStats(state);
  const { level } = levelFromXp(state?.totalXp || 0);
  const rank = rankForLevel(level);
  const milestone = Math.floor(level / 5);
  return {
    level,
    rank: rank.rank,
    rankColor: rank.color,
    name: state?.name || 'Охотник',
    stats,
    milestone,
    maxHp: 90 + stats.str * 10 + level * 4,
    maxMp: 40 + stats.int * 6,
    maxSta: 90 + stats.wil * 8,
    dmgMul: (1 + stats.str * 0.03 + (level - 1) * 0.02) * (1 + milestone * 0.1),
    atkSpd: 1 + stats.agi * 0.015,
    critCh: 0.05 + stats.agi * 0.005,
    critDm: 1.5 + stats.agi * 0.01,
    moveSpd: 265 * (1 + stats.agi * 0.004),
    parryWin: 0.16 * (1 + Math.min(stats.wil * 0.02, 0.5)),
    shadowMul: 1 + stats.int * 0.03,
    armyCap: 3 + (stats.int >= 15 ? 1 : 0) + (stats.int >= 25 ? 1 : 0),
    staRegen: 26 + stats.wil * 0.8,
    mpRegen: 3.5 + stats.int * 0.15,
  };
}

export const emptyHunter = () => ({ gold: 0, bestWave: 0, totalKills: 0, runs: 0 });
