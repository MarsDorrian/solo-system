// ─── АРМИЯ ТЕНЕЙ: ростер (перенесён из Колоды в экшен-режим «Врата») ─────────
// Тени извлекаются из боссов врат клавишей E («ВОССТАНЬ») и живут в сейве
// Системы (state.shadowCollection). В бою их можно призвать как солдат.

export const SHADOWS = [
  {
    id: 'wolf', name: 'Тень Волка', epithet: 'Клык стаи', atk: 4, hp: 6,
    behavior: 'strike', color: '#8f6fff', rarity: 'common',
    lore: 'Первая тень, восставшая из волка Разлома. Быстрая и верная.',
  },
  {
    id: 'iron', name: 'Айрон', epithet: 'Рыцарь-Щит', atk: 2, hp: 14,
    behavior: 'guard', color: '#5f8fff', rarity: 'common',
    lore: 'Немой рыцарь. Принимает удары на себя и укрывает Монарха.',
  },
  {
    id: 'hound', name: 'Гончая', epithet: 'Клык Разлома', atk: 5, hp: 5,
    behavior: 'rend', color: '#ff5d8a', rarity: 'rare',
    lore: 'Цербер, восставший из врат. Рвёт раны, которые кровоточат.',
  },
  {
    id: 'igris', name: 'Игрис', epithet: 'Рыцарь Крови', atk: 8, hp: 16,
    behavior: 'strike', color: '#ff2d78', rarity: 'epic',
    lore: 'Верный рыцарь Красных Врат. При призыве укрывает Монарха щитом.',
  },
  {
    id: 'tank', name: 'Танк', epithet: 'Ледяной Медведь', atk: 6, hp: 22,
    behavior: 'heavy', color: '#7df9ff', rarity: 'rare',
    lore: 'Ледяной зверь. Его удары сотрясают землю и ослабляют врага.',
  },
  {
    id: 'baruka', name: 'Барука', epithet: 'Ледяной Князь', atk: 7, hp: 12,
    behavior: 'frost', color: '#9adfff', rarity: 'epic',
    lore: 'Князь ледяных эльфов. Морозит врагов — те теряют темп атаки.',
  },
  {
    id: 'tusk', name: 'Таск', epithet: 'Орк-Шаман', atk: 5, hp: 12,
    behavior: 'blast', color: '#b026ff', rarity: 'epic',
    lore: 'Шаман орков. Его магия бьёт сквозь строй и питает Монарха маной.',
  },
  {
    id: 'beru', name: 'Беру', epithet: 'Король Роя', atk: 6, hp: 14,
    behavior: 'double', color: '#7fff2d', rarity: 'legendary',
    lore: 'Король муравьёв острова Джеджу. Бьёт дважды. Предан до конца.',
  },
  {
    id: 'kaisel', name: 'Кайсель', epithet: 'Небесный Дракон', atk: 5, hp: 10,
    behavior: 'fly', color: '#ffd700', rarity: 'epic',
    lore: 'Виверна Монарха. Быстрая и неуловимая — враги часто промахиваются.',
  },
  {
    id: 'monarch', name: 'Владыка Теней', epithet: 'Сон Джин Ву', atk: 15, hp: 25,
    behavior: 'monarch', color: '#b026ff', rarity: 'mythic',
    lore: 'Тень самого Монарха. Сокрушительные удары и лечение Монарха.',
  },
];

export const shadowById = (id) => SHADOWS.find((s) => s.id === id);
export const STARTER_COLLECTION = ['wolf', 'iron'];

export const RARITY_LABEL = {
  common: 'ОБЫЧНАЯ', rare: 'РЕДКАЯ', epic: 'ЭПИЧЕСКАЯ', legendary: 'ЛЕГЕНДАРНАЯ', mythic: 'МИФИЧЕСКАЯ',
};
export const RARITY_COLOR = {
  common: '#8f6fff', rare: '#00f0ff', epic: '#ff2d78', legendary: '#7fff2d', mythic: '#b026ff',
};

/** Роль тени в экшен-бою: танк провоцирует врагов, дамагер фокусит цель. */
export const actionRole = (shadow) =>
  shadow.behavior === 'guard' || shadow.behavior === 'heavy' ? 'tank' : 'damage';

/** Боевые параметры тени-солдата, выведенные из ростера. */
export function actionStats(shadow) {
  const role = actionRole(shadow);
  const double = shadow.behavior === 'double' ? 0.65 : 1;
  return {
    role,
    dmg: Math.max(3, Math.round(shadow.atk * 1.6 * double)),
    hp: shadow.hp * 6,
    spd: role === 'tank' ? 190 : shadow.behavior === 'fly' ? 340 : 265,
    cd: shadow.behavior === 'double' ? 0.55 : 0.85,
    color: shadow.color,
  };
}
