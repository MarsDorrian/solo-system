// ─── ВРАТА: движок симуляции (чистый JS, без DOM) ───────────────────────────
// Порт боевого прототипа SHADOW ASCENSION + боссы с фазами, скиллы, снаряды,
// армия теней из коллекции Системы. Рендер — HuntCanvas, интеграция — HuntTab.
// События для React копятся в G.events и вычерпываются каждый кадр.

import { ARENA, PILLARS, ETYPES, HUNT_QUESTS, STYLE_RANKS, gateWaveTotal, skillById } from './hunt';
import { shadowById, actionStats } from './shadows';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

const LIGHT = [
  { dmg: 14, range: 108, arc: 1.95, dur: 0.30, hitAt: 0.13, sta: 6, knock: 120, stop: 0.055, poise: 10, shake: 2.5 },
  { dmg: 16, range: 112, arc: 2.10, dur: 0.29, hitAt: 0.12, sta: 6, knock: 140, stop: 0.06, poise: 12, shake: 3 },
  { dmg: 24, range: 128, arc: 2.60, dur: 0.40, hitAt: 0.17, sta: 9, knock: 300, stop: 0.11, poise: 22, shake: 5 },
];
// тяжёлая = прямой удар-выпад: узкий конус, дальше дистанция, сильнее шаг вперёд
const HEAVY = { dmg: 42, range: 175, arc: 0.6, dur: 0.62, hitAt: 0.38, sta: 18, knock: 360, stop: 0.14, poise: 38, shake: 8, thrust: true };

const EXTRACT_MP = 25;
const SUMMON_MP = 30;

// ─── события / звук / уведомления ───────────────────────────────────────────
function ev(G, type, data = {}) { G.events.push({ type, ...data }); }
function sfx(G, name) { ev(G, 'sfx', { name }); }
function notify(G, msg, kind = 'info') { ev(G, 'notify', { msg, kind }); }
const hasTitle = (G, id) => G.titles.some((t) => t.id === id);
function addRunTitle(G, id, name, desc) {
  if (hasTitle(G, id)) return;
  G.titles.push({ id, name, desc });
  sfx(G, 'reward');
  notify(G, `Получен титул: <b style="color:#c4b5fd">«${name}»</b> — ${desc}`, 'shadow');
}

function spark(G, x, y, color, n, spd, life) {
  for (let i = 0; i < n; i += 1) {
    if (G.parts.length > 500) G.parts.shift();
    const a = rand(0, TAU);
    const v = rand(spd * 0.3, spd);
    G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(life * 0.5, life), color, r: rand(1.5, 3.5), type: 'spark' });
  }
}
function ring(G, x, y, color, maxR) { G.parts.push({ x, y, t: 0, life: 0.4, color, maxR, type: 'ring' }); }
function wisp(G, x, y, color) {
  if (G.parts.length > 500) G.parts.shift();
  G.parts.push({ x: x + rand(-6, 6), y: y + rand(-6, 6), vx: rand(-12, 12), vy: rand(-45, -20), t: 0, life: rand(0.5, 1), color, r: rand(2, 4), type: 'wisp' });
}
function floatText(G, x, y, txt, color, big = false) {
  if (G.texts.length > 40) G.texts.shift();
  G.texts.push({ x: x + rand(-8, 8), y, txt: String(txt), color, t: 0, big });
}

// ─── создание забега ────────────────────────────────────────────────────────
export function createHunt(profile, gate, loadout = []) {
  return {
    state: 'playing', time: 0, freeze: 0, slowT: 0, slowScale: 1,
    profile, gate, loadout: [...loadout], summonIdx: 0,
    input: { keys: {}, mouse: { x: 0, y: 0 }, cw: 800, ch: 600 },
    mouseWorld: { x: ARENA.w / 2, y: ARENA.h / 2 },
    cam: { x: ARENA.w / 2, y: ARENA.h / 2, shake: 0, sx: 0, sy: 0 },
    player: {
      x: ARENA.w / 2, y: ARENA.h / 2 + 240, r: 15, face: -Math.PI / 2,
      hp: profile.maxHp, mp: profile.maxMp, sta: profile.maxSta,
      atk: null, buffer: null, bufT: 0, dodge: null, skillDash: null, dashHits: null,
      inv: 0, dodgeCd: 0, parryT: 0, parryCd: 0, lock: 0, hurtT: 0, ghosts: [],
    },
    skillCd: { dash: 0, nova: 0 },
    enemies: [], soldiers: [], corpses: [], pickups: [], parts: [], texts: [], shots: [],
    wave: 0, intermission: 2.2, waveActive: false,
    combo: { score: 0, rank: 0, lastStep: -1, decay: 0, maxRank: 0 },
    questIdx: 0, questProg: 0, loopCount: 0,
    quests: [
      { ...HUNT_QUESTS[0] },
      {
        id: 'kill_type', n: 'Ежедневная тренировка', need: 6,
        desc: `Убей 6: ${ETYPES[gate.types[0]].name}`, xp: 70, gold: 45, ev: `kill_${gate.types[0]}`,
      },
      ...HUNT_QUESTS.slice(1).map((q) => ({ ...q })),
    ],
    order: { mode: 'hunt', t: 0, focus: null },
    kills: 0, runXp: 0, gold: 0, extracts: 0, titles: [],
    events: [], hintE: null,
  };
}

const P = (G) => G.player;
const totalWaves = (G) => gateWaveTotal(G.gate);

export function runStats(G) {
  return {
    wave: G.wave, kills: G.kills, runXp: G.runXp, gold: G.gold,
    extracts: G.extracts, maxRank: G.combo.maxRank, style: STYLE_RANKS[G.combo.maxRank].n,
    titles: G.titles.map((t) => t.name),
  };
}

// ─── бой: игрок ─────────────────────────────────────────────────────────────
export function pressLight(G) {
  const p = P(G);
  if (p.dodge || p.skillDash || p.lock > 0) return;
  if (!p.atk) startAttack(G, 'light', 0);
  else if (p.atk.kind === 'light' && p.atk.t >= p.atk.hitAt && p.atk.step < 2) { p.buffer = 'light'; p.bufT = 0.35; }
  else if (p.atk && p.atk.t < p.atk.hitAt) { p.buffer = 'light'; p.bufT = 0.35; }
}
export function pressHeavy(G) {
  const p = P(G);
  if (p.dodge || p.skillDash || p.lock > 0) return;
  if (!p.atk) startAttack(G, 'heavy', 0);
  else { p.buffer = 'heavy'; p.bufT = 0.4; }
}
function startAttack(G, kind, step) {
  const p = P(G);
  const base = kind === 'light' ? LIGHT[step] : HEAVY;
  if (p.sta < base.sta) { floatText(G, p.x, p.y - 26, 'НЕТ СТАМИНЫ', '#2dd4bf'); return; }
  p.sta -= base.sta;
  const dir = Math.atan2(G.mouseWorld.y - p.y, G.mouseWorld.x - p.x);
  p.face = dir;
  p.atk = { kind, step, t: 0, dur: base.dur / G.profile.atkSpd, hitAt: base.hitAt / G.profile.atkSpd, hitDone: false, dir, base };
  p.buffer = null;
  sfx(G, kind === 'light' ? 'swing' : 'heavySwing');
}
export function tryDodge(G) {
  const p = P(G);
  const keys = G.input.keys;
  if (p.dodge || p.skillDash || p.dodgeCd > 0) return;
  if (p.sta < 22) { floatText(G, p.x, p.y - 26, 'НЕТ СТАМИНЫ', '#2dd4bf'); return; }
  p.sta -= 22;
  const dx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const dy = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  const dir = (dx || dy) ? Math.atan2(dy, dx) : p.face;
  p.atk = null; p.buffer = null; p.lock = 0;
  p.dodge = { t: 0, dur: 0.3, dir }; p.inv = 0.25; p.dodgeCd = 0.45;
  sfx(G, 'dodge');
}
export function tryParry(G) {
  const p = P(G);
  if (p.parryCd > 0 || p.dodge || p.skillDash || p.lock > 0) return;
  if (p.sta < 8) { floatText(G, p.x, p.y - 26, 'НЕТ СТАМИНЫ', '#2dd4bf'); return; }
  p.sta -= 8; p.atk = null;
  p.parryT = G.profile.parryWin; p.parryCd = 0.55;
  sfx(G, 'parryTry');
}
function playerHitResolve(G) {
  const p = P(G);
  const a = p.atk;
  const b = a.base;
  a.hitDone = true;
  let hitAny = false;
  for (const e of G.enemies) {
    if (e.state === 'dead' || e.state === 'spawn') continue;
    const d = dist(p, e);
    if (d > b.range + e.r) continue;
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    if (Math.abs(angDiff(a.dir, ang)) > b.arc / 2 + 0.25) continue;
    hitAny = true;
    const crit = Math.random() < G.profile.critCh;
    const dmg = Math.round(b.dmg * G.profile.dmgMul * (crit ? G.profile.critDm : 1) * rand(0.92, 1.08));
    damageEnemy(G, e, dmg, a.dir, b, crit);
  }
  if (hitAny) {
    G.freeze = Math.max(G.freeze, b.stop);
    G.cam.shake = Math.max(G.cam.shake, b.shake);
    sfx(G, a.kind === 'heavy' ? 'heavyHit' : 'hit');
    addCombo(G, (a.kind === 'heavy' ? 25 : 10) * (G.combo.lastStep === a.kind + a.step ? 0.5 : 1));
    G.combo.lastStep = a.kind + a.step;
  }
}
function damageEnemy(G, e, dmg, dir, step, crit) {
  if ((e.def.elite || e.boss) && hasTitle(G, 'elite_slayer')) dmg = Math.round(dmg * 1.08);
  e.hp -= dmg; e.flash = 0.12;
  e.kx = (e.kx || 0) + Math.cos(dir) * step.knock * 1.6;
  e.ky = (e.ky || 0) + Math.sin(dir) * step.knock * 1.6;
  e.squash = 0.18;
  spark(G, e.x, e.y, '#8f1d2c', 6, 200, 0.35);
  spark(G, e.x, e.y, crit ? '#ffb020' : '#c084fc', crit ? 14 : 8, 240, 0.4);
  floatText(G, e.x, e.y - e.r - 8, dmg, crit ? '#ffb020' : '#eaf2ff', crit);
  if (e.def.elite) {
    e.poise -= step.poise;
    if (e.poise <= 0 && e.state !== 'stagger') {
      e.state = 'stagger'; e.t = e.boss ? 1.2 : 1.6; e.poise = e.def.poiseMax;
      floatText(G, e.x, e.y - e.r - 24, 'СТАГГЕР', '#ffb020', true);
      sfx(G, 'stagger');
    }
  } else if (e.state === 'windup' && (step.poise >= 20 || dmg >= 14)) { e.state = 'recover'; e.t = 0.35; }
  else if (e.state === 'chase') { e.state = 'recover'; e.t = 0.18; }
  if (e.boss && !e.enraged && e.hp > 0 && e.hp <= e.maxHp / 2) enrageBoss(G, e);
  if (e.hp <= 0) killEnemy(G, e, dir);
}
function enrageBoss(G, e) {
  e.enraged = true;
  e.spdMul = 1.25; e.dmgMul = 1.25; e.windupMul = 0.8;
  e.poise = e.def.poiseMax;
  ring(G, e.x, e.y, '#ff2d78', 220);
  spark(G, e.x, e.y, '#ff2d78', 26, 320, 0.7);
  G.cam.shake = Math.max(G.cam.shake, 9);
  G.slowT = 0.4; G.slowScale = 0.35;
  sfx(G, 'stagger');
  notify(G, `<b>${e.def.name}</b> в ЯРОСТИ: быстрее и сильнее. Красные телеграфы — только уклонение!`, 'danger');
}
function killEnemy(G, e, dir) {
  e.state = 'dead';
  G.kills += 1;
  addCombo(G, 30);
  spark(G, e.x, e.y, '#ff2d55', 16, 300, 0.5);
  spark(G, e.x, e.y, '#b026ff', 10, 180, 0.7);
  sfx(G, 'kill');
  G.corpses.push({ x: e.x, y: e.y, type: e.type, t: 12, r: e.def.r, boss: Boolean(e.boss), shadowId: e.shadowId || null, name: e.def.name });
  G.pickups.push({ x: e.x + rand(-14, 14), y: e.y + rand(-14, 14), kind: 'gold', v: e.goldVal, t: 20 });
  if (Math.random() < 0.14) G.pickups.push({ x: e.x + rand(-24, 24), y: e.y + rand(-24, 24), kind: 'hp', v: 20, t: 20 });
  if (Math.random() < 0.16) G.pickups.push({ x: e.x + rand(-24, 24), y: e.y + rand(-24, 24), kind: 'mp', v: 15, t: 20 });
  gainRunXp(G, e.xpVal);
  questSignal(G, 'kill');
  if (!e.boss) questSignal(G, `kill_${e.type}`);
  if (e.def.elite || e.boss) {
    questSignal(G, 'kill_elite');
    addRunTitle(G, 'elite_slayer', 'Убийца элит', '+8% урона элитам и боссам');
  }
  if (e.boss) {
    G.slowT = 0.6; G.slowScale = 0.3; G.cam.shake = 12;
    ring(G, e.x, e.y, e.def.color, 260);
    notify(G, `Босс повержен: <b>${e.def.name}</b>. Подойди к телу и нажми <b>E</b> — «ВОССТАНЬ»!`, 'shadow');
    ev(G, 'boss-down', { shadowId: e.shadowId, name: e.def.name });
  } else if (e.def.elite) {
    G.slowT = 0.5; G.slowScale = 0.3; G.cam.shake = 10;
  }
}
function addCombo(G, v) {
  G.combo.score += v; G.combo.decay = 2.5;
  const old = G.combo.rank;
  let r = 0;
  for (let i = 0; i < STYLE_RANKS.length; i += 1) if (G.combo.score >= STYLE_RANKS[i].s) r = i;
  G.combo.rank = r;
  G.combo.maxRank = Math.max(G.combo.maxRank, r);
  if (r > old) { ev(G, 'rank-up', { rank: r }); sfx(G, 'rankUp'); }
}
function gainRunXp(G, v) {
  G.runXp += v;
  floatText(G, P(G).x, P(G).y - 34, `+${v} XP`, '#ffb020');
}
function resolvePlayerHit(G, dmg, parryable, src) {
  const p = P(G);
  if (p.inv > 0) { floatText(G, p.x, p.y - 26, 'УКЛОНЕНИЕ', '#2dd4bf'); return; }
  if (p.parryT > 0 && parryable) {
    addCombo(G, 40);
    G.freeze = Math.max(G.freeze, 0.2);
    G.slowT = 0.4; G.slowScale = 0.35; G.cam.shake = 9;
    ring(G, p.x, p.y, '#ffb020', 120);
    spark(G, p.x, p.y, '#fde68a', 22, 380, 0.5);
    floatText(G, p.x, p.y - 40, 'ПАРИРОВАНИЕ!', '#ffb020', true);
    sfx(G, 'parry');
    if (src && src.state !== 'dead') { src.state = 'stagger'; src.t = src.def.elite ? 1.4 : 1.8; }
    p.parryT = 0;
    p.sta = Math.min(G.profile.maxSta, p.sta + 15);
    return;
  }
  p.hp -= dmg; p.hurtT = 0.3; p.lock = 0.15;
  G.combo.score *= 0.7;
  G.cam.shake = Math.max(G.cam.shake, 6);
  ev(G, 'hurt');
  spark(G, p.x, p.y, '#ff2d55', 10, 260, 0.4);
  floatText(G, p.x, p.y - 30, `-${dmg}`, '#ff2d55', true);
  sfx(G, 'hurt');
  if (p.hp <= 0) { p.hp = 0; die(G); }
}
function die(G) {
  G.state = 'dead';
  sfx(G, 'death');
  ev(G, 'end', { result: 'death', stats: runStats(G) });
}
function victory(G) {
  G.state = 'clear';
  sfx(G, 'levelup');
  ev(G, 'end', { result: 'clear', stats: runStats(G) });
}

// ─── скиллы ─────────────────────────────────────────────────────────────────
export function useSkill(G, id) {
  const p = P(G);
  const sk = skillById(id);
  if (!sk || G.skillCd[id] > 0 || p.dodge || p.lock > 0) return;
  if (p.mp < sk.mp) { floatText(G, p.x, p.y - 26, `НЕТ МАНЫ (${sk.mp})`, '#818cf8'); return; }
  p.mp -= sk.mp;
  G.skillCd[id] = sk.cd;
  if (id === 'dash') {
    const dir = Math.atan2(G.mouseWorld.y - p.y, G.mouseWorld.x - p.x);
    p.face = dir;
    p.atk = null; p.buffer = null;
    p.skillDash = { t: 0, dur: 0.22, dir };
    p.dashHits = new Set();
    p.inv = 0.32;
    sfx(G, 'dash');
  } else if (id === 'nova') {
    ring(G, p.x, p.y, '#b026ff', 190);
    ring(G, p.x, p.y, '#00f0ff', 150);
    spark(G, p.x, p.y, '#b026ff', 30, 360, 0.6);
    G.cam.shake = Math.max(G.cam.shake, 8);
    G.freeze = Math.max(G.freeze, 0.08);
    sfx(G, 'nova');
    for (const e of G.enemies) {
      if (e.state === 'dead' || e.state === 'spawn') continue;
      if (dist(p, e) > 190 + e.r) continue;
      const dir = Math.atan2(e.y - p.y, e.x - p.x);
      const dmg = Math.round(sk.dmg * G.profile.dmgMul * rand(0.92, 1.08));
      damageEnemy(G, e, dmg, dir, { knock: 320, poise: 25 }, false);
    }
  }
}
function skillDashStep(G, dt) {
  const p = P(G);
  const d = p.skillDash;
  d.t += dt;
  p.x += Math.cos(d.dir) * 950 * dt;
  p.y += Math.sin(d.dir) * 950 * dt;
  p.ghosts.push({ x: p.x, y: p.y, face: p.face, t: 0.3 });
  const sk = skillById('dash');
  for (const e of G.enemies) {
    if (e.state === 'dead' || e.state === 'spawn' || p.dashHits.has(e)) continue;
    if (dist(p, e) < 46 + e.r) {
      p.dashHits.add(e);
      const dmg = Math.round(sk.dmg * G.profile.dmgMul * rand(0.92, 1.08));
      damageEnemy(G, e, dmg, d.dir, { knock: 200, poise: 14 }, false);
      G.freeze = Math.max(G.freeze, 0.04);
    }
  }
  if (d.t >= d.dur) { p.skillDash = null; p.dashHits = null; }
}

// ─── армия теней ────────────────────────────────────────────────────────────
export function tryExtract(G) {
  const p = P(G);
  let best = null;
  let bd = 110;
  for (const c of G.corpses) {
    const d = dist(p, c);
    if (d < bd) { bd = d; best = c; }
  }
  if (!best) { floatText(G, p.x, p.y - 26, 'НЕТ ТРУПА РЯДОМ', '#b026ff'); return; }
  if (G.soldiers.length >= G.profile.armyCap) { notify(G, `Лимит армии: ${G.profile.armyCap}/${G.profile.armyCap}. ИНТ 15/25 расширяет лимит.`, 'danger'); return; }
  if (p.mp < EXTRACT_MP) { floatText(G, p.x, p.y - 26, `НЕТ МАНЫ (${EXTRACT_MP})`, '#818cf8'); return; }
  p.mp -= EXTRACT_MP;
  G.corpses.splice(G.corpses.indexOf(best), 1);
  if (best.boss && best.shadowId && shadowById(best.shadowId)) {
    const sh = shadowById(best.shadowId);
    const st = actionStats(sh);
    spawnSoldier(G, best.x, best.y, {
      name: sh.name, color: sh.color, behavior: sh.behavior, permanent: true,
      role: st.role, dmg: st.dmg, hp: st.hp, spd: st.spd, cd: st.cd, r: st.role === 'tank' ? 18 : 14,
    });
    G.extracts += 1;
    ev(G, 'extract', { shadowId: sh.id, name: sh.name });
    notify(G, `ВОССТАНЬ! <b style="color:${sh.color}">${sh.name}</b> восстал из босса и пополнил коллекцию Системы.`, 'shadow');
  } else {
    const sh = ETYPES[best.type].shadow;
    spawnSoldier(G, best.x, best.y, {
      name: sh.name, color: '#b026ff', behavior: null, permanent: false,
      role: sh.role, dmg: sh.dmg, hp: sh.hp, spd: sh.spd, cd: 0.85, r: sh.role === 'tank' ? 18 : 13,
    });
    G.extracts += 1;
    notify(G, `Тень извлечена: <b style="color:#c4b5fd">${sh.name}</b> · ${sh.role === 'tank' ? 'ТАНК' : 'ДАМАГЕР'} (до конца забега)`, 'shadow');
  }
  spark(G, best.x, best.y, '#b026ff', 24, 220, 0.8);
  ring(G, best.x, best.y, '#b026ff', 90);
  sfx(G, 'extract');
  G.cam.shake = 4;
  questSignal(G, 'extract');
  if (G.soldiers.length >= G.profile.armyCap) addRunTitle(G, 'shadow_commander', 'Теневой командир', '+10% урона теней');
}
export function summonLoadout(G) {
  const p = P(G);
  if (G.summonIdx >= G.loadout.length) { notify(G, 'Все тени из отряда уже призваны. Извлекай новых клавишей E.', 'info'); return; }
  if (G.soldiers.length >= G.profile.armyCap) { notify(G, `Лимит армии: ${G.profile.armyCap}/${G.profile.armyCap}.`, 'danger'); return; }
  if (p.mp < SUMMON_MP) { floatText(G, p.x, p.y - 26, `НЕТ МАНЫ (${SUMMON_MP})`, '#818cf8'); return; }
  const sh = shadowById(G.loadout[G.summonIdx]);
  if (!sh) { G.summonIdx += 1; return; }
  p.mp -= SUMMON_MP;
  G.summonIdx += 1;
  const st = actionStats(sh);
  spawnSoldier(G, p.x + rand(-40, 40), p.y + rand(-40, 40), {
    name: sh.name, color: sh.color, behavior: sh.behavior, permanent: true,
    role: st.role, dmg: st.dmg, hp: st.hp, spd: st.spd, cd: st.cd, r: st.role === 'tank' ? 18 : 14,
  });
  spark(G, p.x, p.y, sh.color, 20, 220, 0.7);
  ring(G, p.x, p.y, sh.color, 80);
  sfx(G, 'extract');
  notify(G, `Призыв: <b style="color:${sh.color}">${sh.name}</b> встал в строй.`, 'shadow');
  if (G.soldiers.length >= G.profile.armyCap) addRunTitle(G, 'shadow_commander', 'Теневой командир', '+10% урона теней');
}
function spawnSoldier(G, x, y, def) {
  G.soldiers.push({
    x, y, r: def.r, name: def.name, color: def.color, behavior: def.behavior, permanent: def.permanent,
    role: def.role, dmg: def.dmg, hp: def.hp, maxHp: def.hp, spd: def.spd, cdMax: def.cd,
    t: 0, mat: 0.6, cd: 0, flash: 0, focus: null, wispT: 0, slot: G.soldiers.length,
  });
}
export function orderFocus(G) {
  let best = null;
  let bd = 1e9;
  for (const e of G.enemies) {
    if (e.state === 'dead' || e.state === 'spawn') continue;
    const d = Math.hypot(e.x - G.mouseWorld.x, e.y - G.mouseWorld.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) { notify(G, 'Приказ ФОКУС: нет цели под курсором', 'danger'); return; }
  G.order = { mode: 'focus', t: 8, focus: best };
  for (const s of G.soldiers) s.focus = best;
  sfx(G, 'order');
  notify(G, `Приказ армии: <b>ФОКУС</b> — ${best.def.name}`, 'shadow');
}
export function orderGuard(G) {
  G.order = { mode: 'guard', t: 8, focus: null };
  for (const s of G.soldiers) s.focus = null;
  sfx(G, 'order');
  notify(G, 'Приказ армии: <b>ЗАЩИТА</b> — кольцо вокруг охотника', 'shadow');
}
function updateSoldier(G, s, dt) {
  if (s.mat > 0) { s.mat -= dt; wisp(G, s.x, s.y, s.color); return; }
  s.cd -= dt;
  s.flash = Math.max(0, s.flash - dt);
  s.wispT -= dt;
  if (s.wispT <= 0) { s.wispT = 0.12; wisp(G, s.x, s.y + 4, '#7c3aed'); }
  const p = P(G);
  let target = s.focus && s.focus.state !== 'dead' ? s.focus : null;
  if (!target) {
    let bd = G.order.mode === 'guard' ? 150 : 480;
    for (const e of G.enemies) {
      if (e.state === 'dead' || e.state === 'spawn') continue;
      const anchor = G.order.mode === 'guard' ? p : s;
      const d = Math.hypot(e.x - anchor.x, e.y - anchor.y);
      if (d < bd) { bd = d; target = e; }
    }
  }
  if (target) {
    const d = dist(s, target);
    if (d > target.r + s.r + 8) moveToward(s, target, s.spd, dt);
    else if (s.cd <= 0) {
      s.cd = s.cdMax;
      const dmg = Math.round(s.dmg * G.profile.shadowMul * (hasTitle(G, 'shadow_commander') ? 1.1 : 1) * rand(0.9, 1.1));
      target.hp -= dmg; target.flash = 0.1;
      spark(G, target.x, target.y, s.color, 5, 180, 0.3);
      floatText(G, target.x, target.y - target.r - 6, dmg, '#c4b5fd');
      sfx(G, 'soldierHit');
      if (s.behavior === 'frost') { target.slowT = 1.2; }
      if (s.behavior === 'blast') { p.mp = Math.min(G.profile.maxMp, p.mp + 2); }
      if (s.behavior === 'monarch') { p.hp = Math.min(G.profile.maxHp, p.hp + 2); }
      if (target.boss && !target.enraged && target.hp > 0 && target.hp <= target.maxHp / 2) enrageBoss(G, target);
      if (target.hp <= 0) killEnemy(G, target, Math.atan2(target.y - s.y, target.x - s.x));
    }
  } else {
    const a = -Math.PI / 2 + s.slot * (TAU / Math.max(1, G.soldiers.length)) + G.time * 0.3;
    const anchor = G.order.mode === 'guard' ? 55 : 85;
    const tx = p.x + Math.cos(a) * anchor;
    const ty = p.y + Math.sin(a) * anchor;
    if (Math.hypot(tx - s.x, ty - s.y) > 20) moveToward(s, { x: tx, y: ty }, s.spd, dt);
  }
  collideWorld(s);
}
function soldierHit(G, s, dmg) {
  if (s.behavior === 'fly' && Math.random() < 0.3) {
    floatText(G, s.x, s.y - s.r - 8, 'ПРОМАХ', '#ffd700');
    return;
  }
  s.hp -= dmg; s.flash = 0.15;
  spark(G, s.x, s.y, '#7c3aed', 6, 200, 0.3);
  if (s.hp <= 0) {
    spark(G, s.x, s.y, s.color, 20, 240, 0.7);
    G.soldiers.splice(G.soldiers.indexOf(s), 1);
    G.soldiers.forEach((x, i) => { x.slot = i; });
    notify(G, `Тень развеялась: ${s.name}${s.permanent ? '. Вернётся в следующий забег.' : '.'}`, 'danger');
  }
}

// ─── враги ──────────────────────────────────────────────────────────────────
function spawnEnemy(G, type, x, y, scale = 1) {
  const def = ETYPES[type];
  G.enemies.push({
    type, def, x, y, r: def.r,
    hp: Math.round(def.hp * scale), maxHp: Math.round(def.hp * scale),
    dmgVal: Math.round(def.dmg * scale), xpVal: Math.round(def.xp * scale), goldVal: Math.round(def.gold * scale),
    state: 'spawn', t: 0.7, face: 0, cd: rand(0.3, 1),
    poise: def.poiseMax || 0, flash: 0, atk: null, atkDef: null, hitOnce: false,
    orbit: rand(0, TAU), slowT: 0, spdMul: 1, dmgMul: 1, windupMul: 1, boss: false, enraged: false,
  });
  ring(G, x, y, '#b026ff', 60);
  spark(G, x, y, '#7c3aed', 12, 160, 0.6);
}
function spawnBoss(G, b, x, y) {
  const sh = shadowById(b.shadowId);
  const color = sh ? sh.color : '#ff2d78';
  const def = {
    name: b.name, r: b.r, hp: b.hp, spd: b.spd, dmg: b.dmg, color, eye: '#ffb02e',
    elite: true, boss: true, poiseMax: 140,
    atk: { kind: 'swing', windup: 0.8, trigger: 150, arc: 2.5, range: 150, recover: 0.85, parryable: true },
    atk2: { kind: 'slam', windup: 1.0, trigger: 135, radius: 190, dmg: b.dmg + 8, recover: 1.2, parryable: false },
    atk3: { kind: 'lunge', windup: 0.5, trigger: 280, speed: 720, dur: 0.24, recover: 0.7, parryable: true },
  };
  G.enemies.push({
    type: 'boss', def, x, y, r: def.r, shadowId: b.shadowId,
    hp: b.hp, maxHp: b.hp, dmgVal: b.dmg, xpVal: Math.round(b.hp / 8), goldVal: Math.round(b.hp / 6),
    state: 'spawn', t: 1.0, face: 0, cd: 1,
    poise: def.poiseMax, flash: 0, atk: null, atkDef: null, hitOnce: false,
    orbit: rand(0, TAU), slowT: 0, spdMul: 1, dmgMul: 1, windupMul: 1, boss: true, enraged: false,
  });
  ring(G, x, y, color, 140);
  spark(G, x, y, color, 26, 240, 0.8);
  G.cam.shake = Math.max(G.cam.shake, 6);
  sfx(G, 'wave');
}
function pickTarget(G, e) {
  const p = P(G);
  let tank = null;
  let td = 180;
  for (const s of G.soldiers) {
    if (s.role !== 'tank' || s.mat > 0) continue;
    const d = dist(e, s);
    if (d < td) { td = d; tank = s; }
  }
  if (tank) return tank;
  if (G.order.mode === 'guard') {
    let near = null;
    let nd = 130;
    for (const s of G.soldiers) {
      if (s.mat > 0) continue;
      const d = dist(e, s);
      if (d < nd) { nd = d; near = s; }
    }
    if (near && dist(e, p) < 220) return near;
  }
  let best = p;
  let bd = dist(e, p) * 0.85;
  for (const s of G.soldiers) {
    if (s.mat > 0) continue;
    const d = dist(e, s);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}
function heroHit(G, hero, dmg, parryable, src) {
  if (hero === P(G)) resolvePlayerHit(G, dmg, parryable, src);
  else soldierHit(G, hero, dmg);
}
function moveToward(o, t, spd, dt) {
  const a = Math.atan2(t.y - o.y, t.x - o.x);
  o.x += Math.cos(a) * spd * dt;
  o.y += Math.sin(a) * spd * dt;
  o.face = a;
}
function heroes(G) { return [P(G), ...G.soldiers.filter((s) => s.mat <= 0)]; }
function updateEnemy(G, e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  e.slowT = Math.max(0, e.slowT - dt);
  e.squash = Math.max(0, (e.squash || 0) - dt);
  if (e.kx || e.ky) {
    e.x += (e.kx || 0) * dt;
    e.y += (e.ky || 0) * dt;
    const decay = Math.max(0, 1 - 10 * dt);
    e.kx = (e.kx || 0) * decay;
    e.ky = (e.ky || 0) * decay;
  }
  if (e.state === 'dead') return;
  if (e.state === 'spawn') { e.t -= dt; if (e.t <= 0) e.state = 'chase'; return; }
  if (e.state === 'stagger') {
    e.t -= dt;
    wisp(G, e.x, e.y - e.r, '#ffb020');
    if (e.t <= 0) { e.state = 'chase'; e.cd = 0.4; }
    return;
  }
  const tgt = pickTarget(G, e);
  const d = dist(e, tgt);
  const A = e.atkDef || e.def.atk;
  const spd = e.def.spd * e.spdMul * (e.slowT > 0 ? 0.6 : 1);
  if (e.state === 'chase') {
    e.cd -= dt;
    if (e.type === 'wolf' && d < 200 && e.cd > 0) {
      e.orbit += dt * 2.2;
      moveToward(e, { x: tgt.x + Math.cos(e.orbit) * 130, y: tgt.y + Math.sin(e.orbit) * 130 }, spd, dt);
    } else if (A.kind === 'bolt' && d < A.trigger * 0.7) {
      moveToward(e, { x: e.x * 2 - tgt.x, y: e.y * 2 - tgt.y }, spd * 0.7, dt);
    } else moveToward(e, tgt, spd, dt);
    if (d < A.trigger && e.cd <= 0) {
      let use = e.def.atk;
      if (e.boss && e.enraged && e.def.atk3 && d < e.def.atk3.trigger && Math.random() < 0.35) use = e.def.atk3;
      else if (e.def.atk2 && d < e.def.atk2.trigger && Math.random() < 0.45) use = e.def.atk2;
      e.atkDef = use;
      e.atk = { t: 0, dir: Math.atan2(tgt.y - e.y, tgt.x - e.x) };
      e.state = 'windup'; e.hitOnce = false;
    }
  } else if (e.state === 'windup') {
    e.atk.t += dt;
    const want = Math.atan2(tgt.y - e.y, tgt.x - e.x);
    const turn = (e.boss ? 1.9 : 1.6) * dt;
    e.face += clamp(angDiff(e.face, want), -turn, turn);
    e.atk.dir = e.face;
    if (e.atk.t >= A.windup * e.windupMul) {
      e.state = 'strike'; e.atk.t = 0;
      const dmg = Math.round((A.dmg || e.dmgVal) * e.dmgMul);
      if (A.kind === 'lunge') { e.atk.dir = e.face; sfx(G, 'swing'); }
      else if (A.kind === 'bite' || A.kind === 'swing') {
        sfx(G, 'swing');
        for (const h of heroes(G)) {
          if (dist(e, h) < A.range + h.r && Math.abs(angDiff(e.face, Math.atan2(h.y - e.y, h.x - e.x))) < A.arc / 2) {
            heroHit(G, h, dmg, A.parryable, e);
          }
        }
        e.state = 'recover'; e.t = A.recover; e.cd = rand(0.7, 1.4);
      } else if (A.kind === 'slam') {
        G.cam.shake = Math.max(G.cam.shake, 7);
        ring(G, e.x, e.y, '#ff2d55', A.radius);
        spark(G, e.x, e.y, '#ff2d55', 20, 320, 0.5);
        sfx(G, 'heavyHit');
        for (const h of heroes(G)) if (dist(e, h) < A.radius + h.r) heroHit(G, h, dmg, false, e);
        e.state = 'recover'; e.t = A.recover; e.cd = rand(0.9, 1.6);
      } else if (A.kind === 'bolt') {
        const a = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        G.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * A.speed, vy: Math.sin(a) * A.speed, dmg, r: 6, t: 3.2, color: '#b026ff' });
        sfx(G, 'bolt');
        e.state = 'recover'; e.t = A.recover; e.cd = rand(1.4, 2.2);
      }
    }
  } else if (e.state === 'strike') {
    e.atk.t += dt;
    e.x += Math.cos(e.atk.dir) * A.speed * dt;
    e.y += Math.sin(e.atk.dir) * A.speed * dt;
    if (!e.hitOnce) {
      for (const h of heroes(G)) {
        if (dist(e, h) < e.r + h.r + 4) {
          e.hitOnce = true;
          heroHit(G, h, Math.round(e.dmgVal * e.dmgMul), A.parryable, e);
        }
      }
    }
    if (e.atk.t >= A.dur) { e.state = 'recover'; e.t = A.recover; e.cd = rand(0.8, 1.5); }
  } else if (e.state === 'recover') {
    e.t -= dt;
    if (e.t <= 0) { e.state = 'chase'; e.atkDef = null; }
  }
  collideWorld(e);
}
function collideWorld(o) {
  o.x = clamp(o.x, ARENA.margin + o.r, ARENA.w - ARENA.margin - o.r);
  o.y = clamp(o.y, ARENA.margin + o.r, ARENA.h - ARENA.margin - o.r);
  for (const c of PILLARS) {
    const d = dist(o, c);
    const min = c.r + o.r;
    if (d < min && d > 0) {
      const a = Math.atan2(o.y - c.y, o.x - c.x);
      o.x = c.x + Math.cos(a) * min;
      o.y = c.y + Math.sin(a) * min;
    }
  }
}

// ─── волны и квесты ─────────────────────────────────────────────────────────
function startWave(G) {
  G.wave += 1;
  G.waveActive = true;
  const gate = G.gate;
  const n = G.wave;
  if (n <= gate.mobWaves) {
    const comp = [];
    const count = gate.baseCount + n;
    for (let i = 0; i < count; i += 1) comp.push(gate.types[Math.floor(Math.random() * gate.types.length)]);
    if (n % gate.eliteEvery === 0) comp.push(gate.types.includes('guardian') ? 'guardian' : 'brute');
    const scale = gate.scale * (1 + (n - 1) * 0.06);
    for (const type of comp) {
      let x; let y; let tries = 0;
      do {
        x = rand(150, ARENA.w - 150); y = rand(150, ARENA.h - 150); tries += 1;
      } while (dist({ x, y }, P(G)) < 380 && tries < 30);
      spawnEnemy(G, type, x, y, scale);
    }
    ev(G, 'banner', { txt: `ВОЛНА ${n}`, sub: `${gate.title.toUpperCase()} · МОНСТРОВ: ${comp.length}` });
    notify(G, `${gate.title}: волна ${n}/${totalWaves(G)}. Монстров: ${comp.length}.`, 'info');
  } else {
    const b = gate.bosses[n - gate.mobWaves - 1];
    let x; let y; let tries = 0;
    do {
      x = rand(300, ARENA.w - 300); y = rand(300, ARENA.h - 300); tries += 1;
    } while (dist({ x, y }, P(G)) < 420 && tries < 30);
    spawnBoss(G, b, x, y);
    const adds = Math.min(4, 1 + Math.floor(n / 3));
    for (let i = 0; i < adds; i += 1) {
      const type = gate.types[Math.floor(Math.random() * gate.types.length)];
      spawnEnemy(G, type, clamp(x + rand(-260, 260), 150, ARENA.w - 150), clamp(y + rand(-260, 260), 150, ARENA.h - 150), gate.scale);
    }
    ev(G, 'banner', { txt: 'БОСС', sub: b.name.toUpperCase() });
    notify(G, `БОСС ВРАТ: <b>${b.name}</b>. Оранжевый телеграф — парирование (Q), красный — уклонение (Space).`, 'danger');
  }
  sfx(G, 'wave');
  questSignal(G, 'wave', G.wave, true);
}
function questSignal(G, event, val, abs = false) {
  const q = G.quests[G.questIdx];
  if (q.ev !== event) return;
  G.questProg = abs ? val : G.questProg + 1;
  if (G.questProg >= q.need) {
    sfx(G, 'reward');
    notify(G, `Выполнено: <b>${q.n}</b> · Награда: ${q.xp} XP, ${q.gold} золота`, 'reward');
    G.gold += q.gold;
    gainRunXp(G, q.xp);
    if (q.repeat) {
      G.loopCount += 1; G.questProg = 0;
      G.quests[G.questIdx] = { ...q, need: q.need + 4, xp: q.xp + 25, gold: q.gold + 20, n: `Контракт: зачистка ${G.loopCount + 1}` };
    } else {
      G.questIdx = Math.min(G.questIdx + 1, G.quests.length - 1);
      G.questProg = 0;
      const nq = G.quests[G.questIdx];
      notify(G, `Новый квест: <b>${nq.n}</b> — ${nq.desc}`, 'info');
    }
  }
}

// ─── главный шаг симуляции ──────────────────────────────────────────────────
export function stepHunt(G, dt) {
  G.time += dt;
  const p = P(G);
  const prof = G.profile;
  const { keys, mouse, cw, ch } = G.input;
  G.mouseWorld.x = mouse.x - cw / 2 + G.cam.x;
  G.mouseWorld.y = mouse.y - ch / 2 + G.cam.y;

  p.inv = Math.max(0, p.inv - dt);
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.parryT = Math.max(0, p.parryT - dt);
  p.parryCd = Math.max(0, p.parryCd - dt);
  p.lock = Math.max(0, p.lock - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.bufT -= dt;
  if (p.bufT <= 0) p.buffer = null;
  G.skillCd.dash = Math.max(0, G.skillCd.dash - dt);
  G.skillCd.nova = Math.max(0, G.skillCd.nova - dt);
  if (G.order.t > 0) {
    G.order.t -= dt;
    if (G.order.t <= 0) {
      G.order = { mode: 'hunt', t: 0, focus: null };
      for (const s of G.soldiers) s.focus = null;
    }
  }
  p.sta = Math.min(prof.maxSta, p.sta + prof.staRegen * dt);
  p.mp = Math.min(prof.maxMp, p.mp + prof.mpRegen * dt);
  if (!G.waveActive) p.hp = Math.min(prof.maxHp, p.hp + 6 * dt);

  const dxRaw = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const dyRaw = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  const ml = Math.hypot(dxRaw, dyRaw) || 1;
  const dx = dxRaw / ml;
  const dy = dyRaw / ml;
  if (p.skillDash) {
    skillDashStep(G, dt);
  } else if (p.dodge) {
    p.dodge.t += dt;
    const sp = 860 * (1 - (p.dodge.t / p.dodge.dur) * 0.55);
    p.x += Math.cos(p.dodge.dir) * sp * dt;
    p.y += Math.sin(p.dodge.dir) * sp * dt;
    p.ghosts.push({ x: p.x, y: p.y, face: p.face, t: 0.3 });
    if (p.dodge.t >= p.dodge.dur) p.dodge = null;
  } else {
    const spd = prof.moveSpd * (p.atk ? 0.35 : 1) * (p.parryT > 0 ? 0.4 : 1);
    p.x += dx * spd * dt;
    p.y += dy * spd * dt;
    if (!p.atk) p.face = Math.atan2(G.mouseWorld.y - p.y, G.mouseWorld.x - p.x);
  }
  p.ghosts = p.ghosts.filter((g) => { g.t -= dt; return g.t > 0; });
  collideWorld(p);

  if (p.atk) {
    p.atk.t += dt;
    // выпад вперёд в середине замаха: удар шагает в цель, а не стоит на месте
    const prog = p.atk.t / p.atk.dur;
    if (prog > 0.25 && prog < 0.65) {
      const lungeSpd = p.atk.kind === 'heavy' ? 260 : p.atk.step === 2 ? 160 : 120;
      p.x += Math.cos(p.atk.dir) * lungeSpd * dt;
      p.y += Math.sin(p.atk.dir) * lungeSpd * dt;
    }
    if (!p.atk.hitDone && p.atk.t >= p.atk.hitAt) playerHitResolve(G);
    if (p.atk && p.atk.t >= p.atk.dur) {
      const buf = p.buffer;
      const wasLight = p.atk.kind === 'light';
      const step = p.atk.step;
      p.atk = null;
      if (buf === 'heavy') startAttack(G, 'heavy', 0);
      else if (buf === 'light' && wasLight && step < 2) startAttack(G, 'light', step + 1);
    }
  }

  if (G.combo.score > 0) {
    G.combo.decay -= dt;
    if (G.combo.decay <= 0) {
      G.combo.score = Math.max(0, G.combo.score - 70 * dt);
      let r = 0;
      for (let i = 0; i < STYLE_RANKS.length; i += 1) if (G.combo.score >= STYLE_RANKS[i].s) r = i;
      G.combo.rank = r;
    }
  }

  for (const e of G.enemies) updateEnemy(G, e, dt);
  for (let i = 0; i < G.enemies.length; i += 1) {
    for (let j = i + 1; j < G.enemies.length; j += 1) {
      const a = G.enemies[i];
      const b = G.enemies[j];
      if (a.state === 'dead' || b.state === 'dead') continue;
      const d = dist(a, b);
      const min = a.r + b.r + 2;
      if (d < min && d > 0) {
        const push = (min - d) / 2;
        const ax = (a.x - b.x) / d;
        const ay = (a.y - b.y) / d;
        a.x += ax * push; a.y += ay * push;
        b.x -= ax * push; b.y -= ay * push;
      }
    }
  }
  G.enemies = G.enemies.filter((e) => e.state !== 'dead');
  for (const s of [...G.soldiers]) updateSoldier(G, s, dt);

  for (const shot of G.shots) {
    shot.t -= dt;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (Math.random() < 0.4) wisp(G, shot.x, shot.y, shot.color);
    for (const h of heroes(G)) {
      if (dist(shot, h) < shot.r + h.r) {
        shot.t = 0;
        heroHit(G, h, shot.dmg, false, null);
        spark(G, shot.x, shot.y, shot.color, 8, 200, 0.35);
        break;
      }
    }
    if (shot.x < 0 || shot.y < 0 || shot.x > ARENA.w || shot.y > ARENA.h) shot.t = 0;
  }
  G.shots = G.shots.filter((s) => s.t > 0);

  for (const c of G.corpses) {
    c.t -= dt;
    if (Math.random() < 0.15) wisp(G, c.x, c.y, c.boss ? '#ffb020' : '#7c3aed');
  }
  G.corpses = G.corpses.filter((c) => c.t > 0);
  G.hintE = null;
  for (const c of G.corpses) if (dist(p, c) < 110) { G.hintE = c; break; }
  for (const pk of G.pickups) {
    pk.t -= dt;
    const d = dist(p, pk);
    if (d < 130) {
      const a = Math.atan2(p.y - pk.y, p.x - pk.x);
      pk.x += Math.cos(a) * 380 * dt;
      pk.y += Math.sin(a) * 380 * dt;
    }
    if (d < 26) {
      pk.t = 0;
      if (pk.kind === 'gold') { G.gold += pk.v; sfx(G, 'coin'); floatText(G, p.x, p.y - 24, `+${pk.v} ◈`, '#ffb020'); }
      if (pk.kind === 'hp') { p.hp = Math.min(prof.maxHp, p.hp + pk.v); floatText(G, p.x, p.y - 24, `+${pk.v} HP`, '#00ff9d'); sfx(G, 'pickup'); }
      if (pk.kind === 'mp') { p.mp = Math.min(prof.maxMp, p.mp + pk.v); floatText(G, p.x, p.y - 24, `+${pk.v} MP`, '#818cf8'); sfx(G, 'pickup'); }
    }
  }
  G.pickups = G.pickups.filter((pk) => pk.t > 0);

  if (G.waveActive && G.enemies.length === 0) {
    G.waveActive = false;
    if (G.wave >= totalWaves(G)) { victory(G); return; }
    G.intermission = 3.5;
    ev(G, 'banner', { txt: `ВОЛНА ${G.wave} ЗАЧИЩЕНА`, sub: 'передышка · восстанавливай здоровье' });
    G.gold += 15 + G.wave * 5;
  }
  if (!G.waveActive && G.state === 'playing') {
    G.intermission -= dt;
    if (G.intermission <= 0) startWave(G);
  }

  for (const pt of G.parts) {
    pt.t += dt;
    if (pt.type !== 'ring') {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
    }
  }
  G.parts = G.parts.filter((pt) => pt.t < pt.life);
  for (const t of G.texts) { t.t += dt; t.y -= 34 * dt; }
  G.texts = G.texts.filter((t) => t.t < 1);

  const lookX = clamp(G.mouseWorld.x - p.x, -160, 160) * 0.25;
  const lookY = clamp(G.mouseWorld.y - p.y, -160, 160) * 0.25;
  G.cam.x = lerp(G.cam.x, p.x + lookX, 1 - Math.pow(0.001, dt));
  G.cam.y = lerp(G.cam.y, p.y + lookY, 1 - Math.pow(0.001, dt));
}

// ─── снимок для React-HUD ───────────────────────────────────────────────────
export function hudSnapshot(G) {
  const p = P(G);
  const prof = G.profile;
  const r = STYLE_RANKS[G.combo.rank];
  const next = STYLE_RANKS[G.combo.rank + 1];
  const boss = G.enemies.find((e) => e.boss && e.state !== 'dead');
  const q = G.quests[G.questIdx];
  return {
    hp: p.hp, maxHp: prof.maxHp, mp: p.mp, maxMp: prof.maxMp, sta: p.sta, maxSta: prof.maxSta,
    wave: G.wave, totalWaves: totalWaves(G), waveActive: G.waveActive,
    kills: G.kills, gold: G.gold, runXp: G.runXp,
    combo: { rank: G.combo.rank, letter: r.n, color: r.c, frac: next ? clamp((G.combo.score - r.s) / (next.s - r.s), 0, 1) : 1 },
    army: G.soldiers.map((s) => ({ name: s.name, color: s.color, hp: s.hp, maxHp: s.maxHp, role: s.role })),
    armyCap: prof.armyCap,
    loadoutLeft: G.loadout.length - G.summonIdx,
    order: G.order.mode,
    skillCd: { ...G.skillCd },
    quest: { name: q.n, desc: q.desc, prog: Math.min(G.questProg, q.need), need: q.need },
    boss: boss ? { name: boss.def.name, hp: boss.hp, maxHp: boss.maxHp, enraged: boss.enraged, color: boss.def.color } : null,
    hintE: G.hintE ? { boss: Boolean(G.hintE.boss), name: G.hintE.name } : null,
    titles: G.titles.map((t) => t.name),
    state: G.state,
  };
}
