// ─── СИСТЕМА: Магазин и валюта «Осколки маны» ────────────────────────────────

export const SHARD_REWARDS = {
  daily: 1,
  perfectDay: 3,
  levelUp: 2,
  streakMark: 5,
};

export const SHOP_ITEMS = [
  {
    id: 'mana-potion', name: 'Зелье маны', cost: 10, icon: 'FlaskConical', color: '#4d7cff',
    desc: 'Восстанавливает 30 MP мгновенно. Энергия фокуса возвращается в жилы Игрока.',
    effect: '+30 MP',
  },
  {
    id: 'xp-scroll', name: 'Свиток опыта', cost: 15, icon: 'ScrollText', color: '#ffb020',
    desc: 'Удваивает опыт за следующие 3 ежедневных квеста. Заряды суммируются.',
    effect: '×2 XP · 3 квеста',
  },
  {
    id: 'streak-shield', name: 'Щит серии', cost: 25, icon: 'Shield', color: '#00ff9d',
    desc: 'Поглощает штраф за один пропущенный день: серия не сбрасывается. Активируется сразу.',
    effect: 'Защита серии · 1 день',
  },
];
export const itemById = (id) => SHOP_ITEMS.find((i) => i.id === id);

export const AURAS = [
  { id: 'ember', name: 'Аура Пламени', color: '#ff6b2d', cost: 20 },
  { id: 'venom', name: 'Аура Яда', color: '#7fff2d', cost: 20 },
  { id: 'blood', name: 'Аура Крови', color: '#ff2d55', cost: 20 },
  { id: 'solar', name: 'Аура Солнца', color: '#ffd700', cost: 20 },
];
export const auraById = (id) => AURAS.find((a) => a.id === id);

/** Цвет ауры аватара: купленная аура > титул > ранг (fallback задаёт UI). */
export function auraColor(state) {
  return auraById(state?.auraId)?.color || null;
}

export const emptyBuffs = () => ({ xpScroll: 0, streakShield: false });
export const emptyItems = () => ({ 'mana-potion': 0, 'xp-scroll': 0, 'streak-shield': 0 });
