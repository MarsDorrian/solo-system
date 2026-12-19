/** Рейд Врат: пошаговый зал. Статы Игрока из системы решают запас жизни, удар, стойкость и искру. */

import { levelFromXp, playerStats } from './constants';

const DELTA = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const KINDS = {
  s: { kind: 'shade', name: 'Тень', hp: 2, atk: 1 },
  S: { kind: 'brute', name: 'Страж', hp: 6, atk: 2 },
};

function parseMap(map) {
  const rows = map.trim().split('\n').map((row) => row.trim());
  const h = rows.length;
  const w = rows[0].length;
  const walls = [];
  let start = null;
  let gate = null;
  const enemies = [];
  const coins = [];
  const oils = [];
  const waters = [];
  const covers = [];
  const highs = [];
  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === '#') walls.push([x, y]);
      else if (cell === '@') start = { x, y };
      else if (cell === 'G') gate = { x, y };
      else if (cell === 'c') coins.push({ x, y });
      else if (cell === 'o') oils.push({ x, y });
      else if (cell === '~') waters.push({ x, y });
      else if (cell === '+') covers.push({ x, y });
      else if (cell === '^') highs.push({ x, y });
      else if (KINDS[cell]) enemies.push({ ...KINDS[cell], x, y });
    });
  });
  return { w, h, walls, start, gate, enemies, coins, oils, waters, covers, highs };
}

function floor(def) {
  return { ...def, ...parseMap(def.map) };
}

export const RAID_FLOORS = [
  floor({
    id: 'gate-1',
    title: 'Калитка',
    rank: 'E',
    xp: 16,
    brief: 'Одна тень сторожит первые врата. Подойди вплотную и бей, затем уходи, если бьют в ответ.',
    player: { hp: 10, atk: 1 },
    map: `
#########
#@......#
#.......#
#...s...#
#.......#
#......G#
#########
`,
  }),
  floor({
    id: 'gate-2',
    title: 'Щель',
    rank: 'E',
    xp: 18,
    brief: 'Стена делит зал. Тени не видят сквозь неё, пока ты не выйдешь на их сторону.',
    player: { hp: 10, atk: 1 },
    map: `
###########
#@..#.....#
#...#.....#
#...#..s..#
#.........#
#..s.....G#
###########
`,
  }),
  floor({
    id: 'gate-3',
    title: 'Жила',
    rank: 'D',
    xp: 20,
    brief: 'Кристалл лечит 3 HP, но не выше максимума. Забери его до драки, если запас уже тает.',
    player: { hp: 10, atk: 1 },
    map: `
#########
#@..c...#
#..o~...#
#.s...s.#
#+..c...#
#......G#
#########
`,
  }),
  floor({
    id: 'gate-4',
    title: 'Развилка',
    rank: 'D',
    xp: 24,
    brief: 'Три тени сидят в карманах. Вытягивай по одной: остальные не сдвинутся, пока ты далеко.',
    player: { hp: 12, atk: 1 },
    map: `
###########
#@#...#...#
#.#...#...#
#...#.s.#.#
#.s.....#G#
#...#.s.#.#
###########
`,
  }),
  floor({
    id: 'gate-5',
    title: 'Стая',
    rank: 'C',
    xp: 28,
    brief: 'Четыре тени в открытом зале. Не стой в углу между двумя: удар приходит с каждой соседней клетки.',
    player: { hp: 12, atk: 1 },
    map: `
#########
#@^.....#
#.s...s.#
#.......#
#.s...s.#
#......G#
#########
`,
  }),
  floor({
    id: 'gate-6',
    title: 'Страж врат',
    rank: 'B',
    xp: 40,
    brief: 'Страж бьёт на 2 и держит 6 ударов. Сначала сними мелких теней, стража обходи по кругу.',
    player: { hp: 14, atk: 1 },
    map: `
#############
#@..........#
#..s........#
#...........#
#......S....#
#...........#
#..........s#
#...........#
#..........G#
#############
`,
  }),
];

export const raidById = (id) => RAID_FLOORS.find((item) => item.id === id);

/**
 * Мост из реальной системы в рейд.
 * Сила — жизнь и удар. Ловкость — срез входящего урона.
 * Интеллект — искра по маслу. Воля — стойкость, когда жизни меньше половины.
 * Уровень с квестов добавляет жизнь и, с 5 и 10, удар.
 */
export function raidProfile(state) {
  const stats = playerStats(state);
  const { level } = levelFromXp(state?.totalXp || 0);
  return {
    level,
    stats,
    maxHp: 8 + stats.str + Math.floor((level - 1) / 2),
    atk: 1 + Math.floor(stats.str / 5) + (level >= 5 ? 1 : 0) + (level >= 10 ? 1 : 0),
    soften: Math.floor(stats.agi / 6),
    spark: 1 + Math.floor(stats.int / 4),
    grit: Math.floor(stats.wil / 5),
  };
}

const wallSetOf = (floorDef) => new Set(floorDef.walls.map(([x, y]) => `${x},${y}`));

export function createRun(floorDef, profile) {
  const body = profile || { maxHp: floorDef.player.hp, atk: floorDef.player.atk, soften: 0, spark: 2, grit: 0, level: 1 };
  return {
    floorId: floorDef.id,
    x: floorDef.start.x,
    y: floorDef.start.y,
    dir: 'right',
    hp: body.maxHp,
    maxHp: body.maxHp,
    atk: body.atk,
    soften: body.soften || 0,
    spark: body.spark || 2,
    grit: body.grit || 0,
    enemies: floorDef.enemies.map((enemy, index) => ({ ...enemy, id: index, maxHp: enemy.hp, dazed: false })),
    coins: floorDef.coins.map((coin) => ({ ...coin })),
    fires: [],
    note: 'Стрелки или WASD — шаг и удар. F — искра по маслу.',
    slash: null,
  };
}

function sameCell(list, x, y) {
  return list.some((cell) => cell.x === x && cell.y === y);
}

function hurtPlayer(floorDef, run, amount) {
  let damage = amount - run.soften;
  if (run.hp * 2 <= run.maxHp) damage -= run.grit;
  if (sameCell(floorDef.covers, run.x, run.y)) damage -= 1;
  damage = Math.max(0, damage);
  run.hp -= damage;
  return damage;
}

function blocked(floorDef, walls, run, x, y, ignoreId) {
  if (walls.has(`${x},${y}`)) return true;
  if (x < 0 || y < 0 || x >= floorDef.w || y >= floorDef.h) return true;
  if (run.enemies.some((enemy) => enemy.id !== ignoreId && enemy.x === x && enemy.y === y)) return true;
  return false;
}

function ignite(floorDef, run, x, y) {
  if (!sameCell(floorDef.oils, x, y)) return false;
  if (sameCell(floorDef.waters, x, y)) return false;
  if (run.fires.some((fire) => fire.x === x && fire.y === y)) return false;
  run.fires.push({ x, y, life: 2 });
  return true;
}

function burnEnemies(run, cells, damage) {
  const names = [];
  run.enemies.forEach((enemy) => {
    if (!cells.some((cell) => cell.x === enemy.x && cell.y === enemy.y)) return;
    enemy.hp -= damage;
    names.push(enemy.name);
  });
  run.enemies = run.enemies.filter((enemy) => enemy.hp > 0);
  return names;
}

function terrainAfter(floorDef, run) {
  const quenched = [];
  run.fires = run.fires.filter((fire) => {
    const wet = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => sameCell(floorDef.waters, fire.x + dx, fire.y + dy));
    if (wet) {
      quenched.push(fire);
      return false;
    }
    return true;
  });
  quenched.forEach((fire) => {
    run.enemies.forEach((enemy) => {
      if (enemy.x === fire.x && enemy.y === fire.y) enemy.dazed = true;
    });
  });
  if (quenched.length) run.note = `${run.note} Вода гасит пламя.`.trim();

  run.enemies.forEach((enemy) => {
    if (run.fires.some((fire) => fire.x === enemy.x && fire.y === enemy.y)) enemy.hp -= 1;
  });
  run.enemies = run.enemies.filter((enemy) => enemy.hp > 0);
  if (sameCell(run.fires, run.x, run.y)) {
    const dealt = hurtPlayer(floorDef, run, 1);
    if (dealt) run.note = `${run.note} Пламя жжёт на ${dealt}.`.trim();
  }
  run.fires = run.fires.map((fire) => ({ ...fire, life: fire.life - 1 })).filter((fire) => fire.life > 0);
}

function enemyPhase(floorDef, walls, run) {
  const order = [...run.enemies].sort((a, b) => a.y - b.y || a.x - b.x);
  for (const enemy of order) {
    if (!run.enemies.includes(enemy)) continue;
    if (enemy.dazed) {
      enemy.dazed = false;
      run.note = `${run.note} ${enemy.name} в пару и пропускает ход.`.trim();
      continue;
    }
    const dist = Math.abs(enemy.x - run.x) + Math.abs(enemy.y - run.y);
    if (dist === 1) {
      const dealt = hurtPlayer(floorDef, run, enemy.atk);
      run.note = `${run.note} ${enemy.name} бьёт на ${dealt}.`.trim();
      if (run.hp <= 0) {
        run.hp = 0;
        return 'dead';
      }
      continue;
    }
    if (dist > 5) continue;
    const options = [
      { x: enemy.x + Math.sign(run.x - enemy.x), y: enemy.y, pri: Math.abs(run.x - enemy.x) },
      { x: enemy.x, y: enemy.y + Math.sign(run.y - enemy.y), pri: Math.abs(run.y - enemy.y) },
    ].filter((cell) => cell.x !== enemy.x || cell.y !== enemy.y);
    options.sort((a, b) => b.pri - a.pri);
    for (const cell of options) {
      if (cell.x === run.x && cell.y === run.y) continue;
      if (cell.x === floorDef.gate.x && cell.y === floorDef.gate.y) continue;
      if (blocked(floorDef, walls, run, cell.x, cell.y, enemy.id)) continue;
      enemy.x = cell.x;
      enemy.y = cell.y;
      break;
    }
  }
  terrainAfter(floorDef, run);
  if (run.hp <= 0) {
    run.hp = 0;
    return 'dead';
  }
  return 'play';
}

export function applyTurn(floorDef, run, dir) {
  const next = structuredClone(run);
  const walls = wallSetOf(floorDef);
  const [dx, dy] = DELTA[dir];
  const nx = run.x + dx;
  const ny = run.y + dy;
  next.dir = dir === 'spark' ? run.dir : dir;
  next.slash = null;
  next.note = '';

  if (dir === 'spark') {
    const lit = [];
    [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([sx, sy]) => {
      const x = run.x + sx;
      const y = run.y + sy;
      if (ignite(floorDef, next, x, y)) lit.push({ x, y });
    });
    const burned = burnEnemies(next, lit, next.spark);
    next.note = lit.length
      ? `Искра (${next.spark}). ${burned.length ? `${burned.join(', ')} в огне.` : 'Масло занялось.'}`
      : 'Рядом нет масла.';
    return { run: next, status: enemyPhase(floorDef, walls, next) };
  }

  if (blocked(floorDef, walls, next, nx, ny, -1) && !next.enemies.some((enemy) => enemy.x === nx && enemy.y === ny)) {
    next.note = 'Стена.';
    return { run: next, status: enemyPhase(floorDef, walls, next) };
  }

  const foe = next.enemies.find((enemy) => enemy.x === nx && enemy.y === ny);
  if (foe) {
    let blow = next.atk;
    const high = sameCell(floorDef.highs, run.x, run.y) && !sameCell(floorDef.highs, foe.x, foe.y);
    if (high) blow += 1;
    foe.hp -= blow;
    next.slash = { x: nx, y: ny };
    const lit = ignite(floorDef, next, foe.x, foe.y);
    if (lit) {
      foe.hp -= next.spark;
      next.note = `Удар с высоты масла. Искра ${next.spark}.`;
    }
    if (foe.hp <= 0) {
      next.enemies = next.enemies.filter((enemy) => enemy.hp > 0);
      next.note = `${next.note} ${foe.name} рассеяна.`.trim();
    } else if (!lit) {
      next.note = `${high ? 'Удар сверху. ' : ''}У цели ${foe.hp}.`.trim();
    } else {
      next.note = `${next.note} У цели ${foe.hp}.`.trim();
    }
  } else if (floorDef.gate.x === nx && floorDef.gate.y === ny) {
    if (next.enemies.length) {
      next.note = 'Врата закрыты, пока живы тени.';
    } else {
      next.x = nx;
      next.y = ny;
      next.note = 'Врата открыты.';
      return { run: next, status: 'clear' };
    }
  } else {
    next.x = nx;
    next.y = ny;
    const coinIndex = next.coins.findIndex((coin) => coin.x === nx && coin.y === ny);
    if (coinIndex >= 0) {
      next.coins.splice(coinIndex, 1);
      const before = next.hp;
      next.hp = Math.min(next.maxHp, next.hp + 3);
      next.note = next.hp > before ? `Кристалл. +${next.hp - before} HP.` : 'Кристалл уже не лечит.';
    }
  }

  return { run: next, status: enemyPhase(floorDef, walls, next) };
}
