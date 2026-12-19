/** Разлом: бой в реальном времени. Тело охотника снимается со статов Системы в момент входа. */

import { levelFromXp, playerStats, rankForLevel } from './constants';

export const ARENA = { w: 960, h: 540 };

const RANK_MUL = { E: 1, D: 1.2, C: 1.45, B: 1.75, A: 2.15 };

const KINDS = {
  shade: { r: 16, hp: 46, speed: 98, atk: 11, range: 30, cd: 0.78, color: '#ff2d78' },
  dart: { r: 12, hp: 24, speed: 156, atk: 8, range: 26, cd: 0.62, color: '#ffb020' },
  brute: { r: 24, hp: 96, speed: 58, atk: 16, range: 38, cd: 1.05, color: '#ff2d55' },
  boss: { r: 40, hp: 210, speed: 50, atk: 22, range: 78, cd: 1.45, color: '#b026ff', slam: true },
};

export const RIFT_CONTRACTS = [
  {
    id: 'rift-e', title: 'Трещина', rank: 'E', needLevel: 1, waves: 3, xp: 28,
    brief: 'Две тени, потом рой, потом страж. Учись бить и уходить.',
  },
  {
    id: 'rift-d', title: 'Рой', rank: 'D', needLevel: 3, waves: 4, xp: 40,
    brief: 'Быстрые иглы режут тех, кто стоит. Ловкость здесь важнее запаса жизни.',
  },
  {
    id: 'rift-c', title: 'Страж врат', rank: 'C', needLevel: 6, waves: 4, xp: 58, boss: true,
    brief: 'В конце зала — страж. Его удар по кругу читается заранее: рывок выносит из кольца.',
  },
  {
    id: 'rift-b', title: 'Колосс', rank: 'B', needLevel: 10, waves: 5, xp: 80, boss: true,
    brief: 'Плотный зал. Воля режет входящий урон, интеллект закрывает толпу искрой.',
  },
  {
    id: 'rift-a', title: 'Монарх щели', rank: 'A', needLevel: 15, waves: 5, xp: 110, boss: true,
    brief: 'Полное тело Системы. Слабый охотник здесь не проходит.',
  },
];

export const riftById = (id) => RIFT_CONTRACTS.find((item) => item.id === id);

/**
 * Сила — жизнь и удар клинком.
 * Ловкость — скорость, частота удара и рывок.
 * Интеллект — урон искры.
 * Воля — запас маны, восстановление и срез урона.
 * Уровень и текущая MP Системы входят в тело до старта зала.
 */
export function riftProfile(state) {
  const stats = playerStats(state);
  const { level } = levelFromXp(state?.totalXp || 0);
  const mp = Math.max(0, Number(state?.mp) || 0);
  const rank = rankForLevel(level);
  return {
    level,
    rank: rank.rank,
    rankColor: rank.color,
    name: state?.name || 'Охотник',
    stats,
    maxHp: Math.round(72 + stats.str * 9 + (level - 1) * 3),
    melee: Math.round(11 + stats.str * 2.1),
    speed: Math.round(160 + stats.agi * 7),
    slashCd: Math.max(0.26, 0.64 - stats.agi * 0.012),
    slashRange: 48 + Math.min(16, Math.floor(stats.str / 2)),
    dashCd: Math.max(0.65, 1.65 - stats.agi * 0.03),
    dashTime: 0.12 + Math.min(0.08, stats.agi * 0.003),
    dashSpeed: 480 + stats.agi * 7,
    bolt: Math.round(14 + stats.int * 3.4),
    boltCd: Math.max(0.42, 1.4 - stats.int * 0.028),
    boltCost: 16,
    manaMax: Math.round(48 + stats.wil * 5 + mp * 0.3),
    manaRegen: 5 + stats.wil * 0.5,
    dr: Math.min(0.42, stats.wil * 0.012),
    waveHeal: 2 + stats.wil * 2,
  };
}

function randOf(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function edgePoint(rand) {
  const side = Math.floor(rand() * 4);
  const t = 0.1 + rand() * 0.8;
  if (side === 0) return { x: ARENA.w * t, y: 46 };
  if (side === 1) return { x: ARENA.w - 46, y: ARENA.h * t };
  if (side === 2) return { x: ARENA.w * t, y: ARENA.h - 46 };
  return { x: 46, y: ARENA.h * t };
}

function compose(contract, wave) {
  const kinds = [];
  const count = wave + (contract.rank === 'E' ? 1 : 2);
  for (let i = 0; i < count; i += 1) {
    if (wave >= 2 && i % 3 === 2) kinds.push('dart');
    else kinds.push('shade');
  }
  if (wave >= 2) kinds.push(wave >= 4 ? 'brute' : 'shade');
  if (wave >= 3 && contract.rank !== 'E') kinds.push('dart');
  if (contract.boss && wave === contract.waves) kinds.push('boss');
  else if (wave === contract.waves && contract.rank !== 'E') kinds.push('brute');
  return kinds;
}

function spawnWave(sim) {
  const mul = RANK_MUL[sim.contract.rank] * (1 + (sim.wave - 1) * 0.08);
  compose(sim.contract, sim.wave).forEach((kind) => {
    const base = KINDS[kind];
    const at = edgePoint(sim.rand);
    sim.enemies.push({
      id: sim.nextId++,
      kind,
      x: at.x,
      y: at.y,
      r: base.r,
      hp: Math.round(base.hp * mul),
      maxHp: Math.round(base.hp * mul),
      speed: base.speed,
      atk: Math.max(1, Math.round(base.atk * RANK_MUL[sim.contract.rank])),
      range: base.range,
      attackCd: 0.35 + sim.rand() * 0.4,
      cd: base.cd,
      color: base.color,
      slam: Boolean(base.slam),
      windup: 0,
      flash: 0,
    });
  });
}

export function createRift(contract, profile) {
  const sim = {
    contract,
    profile,
    rand: randOf((Date.now() ^ (profile.level * 997)) >>> 0),
    nextId: 1,
    phase: 'fight',
    wave: 1,
    gap: 0,
    time: 0,
    shake: 0,
    player: {
      x: ARENA.w / 2,
      y: ARENA.h / 2,
      hp: profile.maxHp,
      mana: profile.manaMax,
      angle: 0,
      slashCd: 0,
      boltCd: 0,
      dashCd: 0,
      iframe: 0,
      slash: 0,
      slashId: 0,
      hit: new Set(),
      dash: 0,
      dashX: 1,
      dashY: 0,
      hurt: 0,
      trail: [],
    },
    enemies: [],
    bolts: [],
    fx: [],
    floats: [],
    events: [],
  };
  spawnWave(sim);
  return sim;
}

function emit(sim, type, extra = {}) {
  sim.events.push({ type, ...extra });
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function hurtPlayer(sim, amount) {
  const p = sim.player;
  if (p.iframe > 0 || p.hp <= 0) return;
  const dealt = Math.max(1, Math.round(amount * (1 - sim.profile.dr)));
  p.hp = Math.max(0, p.hp - dealt);
  p.hurt = 0.18;
  sim.shake = Math.min(14, sim.shake + 7);
  sim.floats.push({ x: p.x, y: p.y - 24, text: `-${dealt}`, color: '#ff5d7a', life: 0.7, vy: -36 });
  emit(sim, 'hurt', { dealt });
  if (p.hp <= 0) {
    sim.phase = 'dead';
    emit(sim, 'dead');
  }
}

function hurtEnemy(sim, enemy, amount, color) {
  const dealt = Math.max(1, Math.round(amount));
  enemy.hp -= dealt;
  enemy.flash = 0.12;
  sim.floats.push({ x: enemy.x, y: enemy.y - enemy.r - 6, text: String(dealt), color, life: 0.55, vy: -28 });
  if (enemy.hp <= 0) {
    sim.fx.push({ kind: 'burst', x: enemy.x, y: enemy.y, color: enemy.color, life: 0.45, r: enemy.r });
    emit(sim, 'kill', { kind: enemy.kind });
    return true;
  }
  return false;
}

function inSlash(p, profile, enemy) {
  const dx = enemy.x - p.x;
  const dy = enemy.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > profile.slashRange + enemy.r) return false;
  if (dist < 20 + enemy.r * 0.3) return true;
  let delta = Math.abs(Math.atan2(dy, dx) - p.angle);
  if (delta > Math.PI) delta = Math.PI * 2 - delta;
  return delta < 1.05;
}

function trySlash(sim) {
  const p = sim.player;
  const body = sim.profile;
  if (p.slashCd > 0 || sim.phase === 'dead' || sim.phase === 'clear') return;
  p.slashCd = body.slashCd;
  p.slash = 0.16;
  p.slashId += 1;
  p.hit = new Set();
  sim.fx.push({ kind: 'slash', x: p.x, y: p.y, angle: p.angle, life: 0.16, range: body.slashRange });
  emit(sim, 'slash');
}

function tryBolt(sim) {
  const p = sim.player;
  const body = sim.profile;
  if (p.boltCd > 0 || sim.phase === 'dead' || sim.phase === 'clear') return;
  if (p.mana < body.boltCost) {
    emit(sim, 'dry');
    p.boltCd = 0.25;
    return;
  }
  p.mana -= body.boltCost;
  p.boltCd = body.boltCd;
  sim.bolts.push({
    x: p.x + Math.cos(p.angle) * 18,
    y: p.y + Math.sin(p.angle) * 18,
    vx: Math.cos(p.angle) * 460,
    vy: Math.sin(p.angle) * 460,
    r: 6,
    damage: body.bolt,
    life: 1.1,
  });
  emit(sim, 'bolt');
}

function tryDash(sim, input) {
  const p = sim.player;
  const body = sim.profile;
  if (p.dashCd > 0 || p.dash > 0 || sim.phase === 'dead' || sim.phase === 'clear') return;
  let x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (!x && !y) {
    x = Math.cos(p.angle);
    y = Math.sin(p.angle);
  }
  const len = Math.hypot(x, y) || 1;
  p.dashX = x / len;
  p.dashY = y / len;
  p.dash = body.dashTime;
  p.dashCd = body.dashCd;
  p.iframe = body.dashTime + 0.05;
  emit(sim, 'dash');
}

function separate(list) {
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const min = a.r + b.r - 2;
      if (dist >= min) continue;
      const push = (min - dist) / 2;
      const nx = dx / dist;
      const ny = dy / dist;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
    }
  }
}

function movePlayer(sim, dt, input) {
  const p = sim.player;
  const body = sim.profile;
  if (input.aim) {
    p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
  }
  if (p.dash > 0) {
    p.dash -= dt;
    p.x += p.dashX * body.dashSpeed * dt;
    p.y += p.dashY * body.dashSpeed * dt;
    p.trail.push({ x: p.x, y: p.y, life: 0.18 });
  } else if (sim.phase === 'fight' || sim.phase === 'gap') {
    let x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(x, y);
    if (len) {
      x /= len;
      y /= len;
      p.x += x * body.speed * dt;
      p.y += y * body.speed * dt;
      if (!input.aim) p.angle = Math.atan2(y, x);
    }
  }
  p.x = clamp(p.x, 24, ARENA.w - 24);
  p.y = clamp(p.y, 24, ARENA.h - 24);
  p.trail = p.trail.filter((t) => {
    t.life -= dt;
    return t.life > 0;
  }).slice(-8);
}

function tickEnemies(sim, dt) {
  const p = sim.player;
  sim.enemies.forEach((enemy) => {
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.attackCd = Math.max(0, enemy.attackCd - dt);
    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    if (enemy.slam && enemy.windup > 0) {
      enemy.windup -= dt;
      if (enemy.windup <= 0) {
        sim.fx.push({ kind: 'ring', x: enemy.x, y: enemy.y, life: 0.28, r: enemy.range, color: enemy.color });
        if (dist < enemy.range + 12) hurtPlayer(sim, enemy.atk);
        enemy.attackCd = enemy.cd;
      }
      return;
    }
    if (dist > enemy.range * 0.82) {
      enemy.x += (dx / dist) * enemy.speed * dt;
      enemy.y += (dy / dist) * enemy.speed * dt;
    }
    if (dist <= enemy.range + 8 && enemy.attackCd <= 0 && sim.phase === 'fight') {
      if (enemy.slam) enemy.windup = 0.55;
      else {
        hurtPlayer(sim, enemy.atk);
        enemy.attackCd = enemy.cd;
      }
    }
  });
  separate(sim.enemies);
  sim.enemies.forEach((enemy) => {
    enemy.x = clamp(enemy.x, enemy.r, ARENA.w - enemy.r);
    enemy.y = clamp(enemy.y, enemy.r, ARENA.h - enemy.r);
  });
}

function tickBolts(sim, dt) {
  sim.bolts.forEach((bolt) => {
    bolt.life -= dt;
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    const hit = sim.enemies.find((enemy) => Math.hypot(enemy.x - bolt.x, enemy.y - bolt.y) < enemy.r + bolt.r);
    if (hit) {
      hurtEnemy(sim, hit, bolt.damage, '#d7a6ff');
      bolt.life = 0;
      sim.fx.push({ kind: 'burst', x: bolt.x, y: bolt.y, color: '#b026ff', life: 0.25, r: 10 });
    }
  });
  sim.enemies = sim.enemies.filter((enemy) => enemy.hp > 0);
  sim.bolts = sim.bolts.filter((bolt) => bolt.life > 0 && bolt.x > -20 && bolt.y > -20 && bolt.x < ARENA.w + 20 && bolt.y < ARENA.h + 20);
}

function tickSlash(sim) {
  const p = sim.player;
  if (p.slash <= 0) return;
  sim.enemies.forEach((enemy) => {
    if (p.hit.has(enemy.id)) return;
    if (!inSlash(p, sim.profile, enemy)) return;
    p.hit.add(enemy.id);
    hurtEnemy(sim, enemy, sim.profile.melee, '#7df9ff');
  });
  sim.enemies = sim.enemies.filter((enemy) => enemy.hp > 0);
}

export function stepRift(sim, dt, input) {
  sim.events = [];
  const step = Math.max(0, Math.min(0.05, dt));
  if (!step) return sim.events;
  sim.time += step;
  sim.shake = Math.max(0, sim.shake - step * 28);
  const p = sim.player;
  const body = sim.profile;
  p.iframe = Math.max(0, p.iframe - step);
  p.hurt = Math.max(0, p.hurt - step);
  p.slash = Math.max(0, p.slash - step);
  p.slashCd = Math.max(0, p.slashCd - step);
  p.boltCd = Math.max(0, p.boltCd - step);
  p.dashCd = Math.max(0, p.dashCd - step);
  p.mana = Math.min(body.manaMax, p.mana + body.manaRegen * step);

  sim.fx = sim.fx.filter((item) => {
    item.life -= step;
    return item.life > 0;
  });
  sim.floats = sim.floats.filter((item) => {
    item.life -= step;
    item.y += item.vy * step;
    return item.life > 0;
  });

  if (sim.phase === 'dead' || sim.phase === 'clear') return sim.events;

  movePlayer(sim, step, input);
  if (input.dashPressed) {
    tryDash(sim, input);
    input.dashPressed = false;
  }
  if (input.slash) trySlash(sim);
  if (input.bolt) tryBolt(sim);

  if (sim.phase === 'gap') {
    sim.gap -= step;
    if (sim.gap <= 0) {
      sim.wave += 1;
      sim.phase = 'fight';
      spawnWave(sim);
      emit(sim, 'wave', { wave: sim.wave });
    }
    return sim.events;
  }

  tickSlash(sim);
  tickBolts(sim, step);
  if (sim.phase !== 'fight') return sim.events;
  tickEnemies(sim, step);
  if (sim.phase !== 'fight') return sim.events;

  if (sim.enemies.length === 0) {
    if (sim.wave >= sim.contract.waves) {
      sim.phase = 'clear';
      emit(sim, 'clear');
    } else {
      sim.phase = 'gap';
      sim.gap = 1.15;
      const before = p.hp;
      p.hp = Math.min(body.maxHp, p.hp + body.waveHeal);
      const healed = p.hp - before;
      if (healed > 0) {
        sim.floats.push({ x: p.x, y: p.y - 28, text: `+${healed}`, color: '#00ff9d', life: 0.7, vy: -24 });
      }
      emit(sim, 'gap', { wave: sim.wave, healed });
    }
  }
  return sim.events;
}
