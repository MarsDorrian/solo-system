import { useEffect, useRef } from 'react';
import {
  stepHunt, hudSnapshot, pressLight, pressHeavy, tryDodge, tryParry,
  tryExtract, orderFocus, orderGuard, useSkill, summonLoadout,
} from '../../game/huntEngine';
import { ARENA, PILLARS } from '../../game/hunt';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);

// ─── рендер (Canvas 2D, неон Системы: циан #00f0ff + фиолет #b026ff) ─────────
function drawArena(ctx, G) {
  const g = ctx.createRadialGradient(ARENA.w / 2, ARENA.h / 2, 100, ARENA.w / 2, ARENA.h / 2, 1200);
  g.addColorStop(0, '#0a0f22');
  g.addColorStop(1, '#05070f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.strokeStyle = 'rgba(0,240,255,.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= ARENA.w; x += 100) { ctx.moveTo(x, 0); ctx.lineTo(x, ARENA.h); }
  for (let y = 0; y <= ARENA.h; y += 100) { ctx.moveTo(0, y); ctx.lineTo(ARENA.w, y); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(176,38,255,.14)';
  ctx.lineWidth = 1.5;
  for (const r of G.runes) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.a);
    ctx.strokeRect(-r.s / 2, -r.s / 2, r.s, r.s);
    ctx.beginPath();
    ctx.moveTo(-r.s / 2, 0); ctx.lineTo(r.s / 2, 0);
    ctx.moveTo(0, -r.s / 2); ctx.lineTo(0, r.s / 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(0,240,255,.5)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 18;
  ctx.strokeRect(ARENA.margin, ARENA.margin, ARENA.w - ARENA.margin * 2, ARENA.h - ARENA.margin * 2);
  ctx.shadowBlur = 0;
}
function drawPillars(ctx) {
  for (const c of PILLARS) {
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath();
    ctx.ellipse(c.x + 6, c.y + 10, c.r, c.r * 0.5, 0, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(c.x - c.r * 0.3, c.y - c.r * 0.4, 4, c.x, c.y, c.r);
    g.addColorStop(0, '#1b2340');
    g.addColorStop(1, '#0b0f20');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(176,38,255,.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 0.65, 0, TAU);
    ctx.stroke();
  }
}
function drawTelegraphs(ctx, G) {
  for (const e of G.enemies) {
    if (e.state !== 'windup') continue;
    const A = e.atkDef;
    const prog = clamp(e.atk.t / (A.windup * e.windupMul), 0, 1);
    const col = A.parryable ? '255,176,32' : '255,45,85';
    ctx.save();
    ctx.translate(e.x, e.y);
    if (A.kind === 'slam') {
      ctx.fillStyle = `rgba(${col},${0.1 + prog * 0.18})`;
      ctx.beginPath(); ctx.arc(0, 0, A.radius, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(${col},${0.5 + prog * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, A.radius * prog, 0, TAU); ctx.stroke();
    } else if (A.kind === 'lunge') {
      ctx.rotate(e.face);
      ctx.fillStyle = `rgba(${col},${0.1 + prog * 0.2})`;
      ctx.fillRect(0, -e.r * 0.9, A.speed * A.dur + 40, e.r * 1.8);
      ctx.strokeStyle = `rgba(${col},${0.5 + prog * 0.5})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(0, -e.r * 0.9, (A.speed * A.dur + 40) * prog, e.r * 1.8);
    } else if (A.kind === 'bolt') {
      ctx.rotate(e.face);
      ctx.strokeStyle = `rgba(${col},${0.35 + prog * 0.5})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(A.trigger * 1.4 * prog, 0); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.rotate(e.face);
      ctx.fillStyle = `rgba(${col},${0.1 + prog * 0.2})`;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, A.range, -A.arc / 2, A.arc / 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(${col},${0.5 + prog * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, A.range * prog, -A.arc / 2, A.arc / 2); ctx.stroke();
    }
    ctx.restore();
  }
}
function drawShadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.75, r * 1.1, r * 0.42, 0, 0, TAU);
  ctx.fill();
}
function drawCorpses(ctx, G) {
  for (const c of G.corpses) {
    const a = clamp(c.t / 12, 0, 1);
    ctx.globalAlpha = a * 0.7;
    ctx.fillStyle = '#12081f';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.r * 1.3, c.r * 0.7, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = c.boss ? 'rgba(255,176,32,.75)' : 'rgba(176,38,255,.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 0.8, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
function drawPickups(ctx, G) {
  for (const pk of G.pickups) {
    const bob = Math.sin(G.time * 5 + pk.x) * 3;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    if (pk.kind === 'gold') {
      ctx.fillStyle = '#ffb020';
      ctx.shadowColor = '#ffb020';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(5, 0); ctx.lineTo(0, 6); ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pk.kind === 'hp' ? '#00ff9d' : '#818cf8';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, TAU);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }
}
function drawShots(ctx, G) {
  for (const s of G.shots) {
    ctx.fillStyle = s.color;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}
function drawPlayer(ctx, G) {
  const p = G.player;
  // масштаб новой модельки (авторский размер ~70px) под хитбокс охотника
  const k = p.r / 26;
  for (const g of p.ghosts) {
    ctx.globalAlpha = (g.t / 0.3) * 0.35;
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(g.x, g.y, p.r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawShadow(ctx, p.x, p.y, p.r);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.atk) {
    const a = p.atk;
    const prog = clamp(a.t / a.dur, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (a.base.thrust) {
      // прямой удар: линейный шлейф-выпад вдоль прицела
      ctx.rotate(a.dir);
      const len = a.base.range * Math.min(1, prog * 1.8);
      const grad = ctx.createLinearGradient(0, 0, Math.max(1, len), 0);
      grad.addColorStop(0, 'rgba(176,38,255,0)');
      grad.addColorStop(0.6, 'rgba(192,132,252,.35)');
      grad.addColorStop(1, 'rgba(233,213,255,.6)');
      ctx.fillStyle = grad;
      ctx.fillRect(p.r * 0.5, -7, len, 14);
      ctx.strokeStyle = 'rgba(233,213,255,.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.r * 0.5, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
    } else {
      // удар по дуге: сектор-шлейф разворачивается по ходу замаха
      const sweep = a.base.arc;
      const start = a.dir - sweep / 2;
      const end = start + sweep * Math.min(1, prog * 1.6);
      const heavy = a.kind === 'heavy';
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, a.base.range);
      grad.addColorStop(0, 'rgba(176,38,255,0)');
      grad.addColorStop(0.7, heavy ? 'rgba(192,132,252,.4)' : 'rgba(0,240,255,.28)');
      grad.addColorStop(1, 'rgba(233,213,255,.55)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, a.base.range, start, end);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = heavy ? 'rgba(233,213,255,.9)' : 'rgba(0,240,255,.8)';
      ctx.lineWidth = heavy ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, a.base.range - 4, Math.max(start, end - 0.5), end);
      ctx.stroke();
    }
    ctx.restore();
  }
  // неоновое кольцо (бирюза во время i-frames)
  const ringColor = p.inv > 0 ? '#2dd4bf' : '#b026ff';
  ctx.shadowBlur = 20;
  ctx.shadowColor = ringColor;
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.r + 8, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  const hurt = p.hurtT > 0;
  // корпус брони
  ctx.fillStyle = hurt ? '#5a1d2a' : '#2a2a3e';
  ctx.beginPath();
  ctx.ellipse(0, 5 * k, 22 * k, 26 * k, 0, 0, TAU);
  ctx.fill();
  // наплечники
  ctx.fillStyle = hurt ? '#6b2432' : '#3a3a52';
  ctx.beginPath();
  ctx.ellipse(-16 * k, -2 * k, 9 * k, 7 * k, -0.3, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(16 * k, -2 * k, 9 * k, 7 * k, 0.3, 0, TAU);
  ctx.fill();
  // нагрудник
  ctx.fillStyle = hurt ? '#40151f' : '#1a1a2e';
  ctx.beginPath();
  ctx.ellipse(0, 5 * k, 18 * k, 22 * k, 0, 0, TAU);
  ctx.fill();
  // шлем
  ctx.fillStyle = hurt ? '#7f1d1d' : '#3a3a52';
  ctx.beginPath();
  ctx.arc(0, -8 * k, 14 * k, 0, TAU);
  ctx.fill();
  // светящийся V-визор
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-8 * k, -8 * k);
  ctx.lineTo(8 * k, -8 * k);
  ctx.lineTo(0, -2 * k);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // меч: в покое к прицелу, в ударе проходит по дуге взмаха синхронно со шлейфом
  ctx.save();
  const swing = p.atk && !p.atk.base.thrust
    ? p.atk.dir - p.atk.base.arc / 2 + p.atk.base.arc * Math.min(1, (p.atk.t / p.atk.dur) * 1.6)
    : p.face;
  ctx.rotate(swing);
  const bladeLen = p.atk ? (p.atk.base.thrust ? p.r + 55 : p.r + 30) : 55 * k;
  ctx.fillStyle = '#4a4a62';
  ctx.fillRect(15 * k, -3 * k, 10 * k, 6 * k);
  ctx.fillStyle = '#6a6a82';
  ctx.fillRect(22 * k, -6 * k, 4 * k, 12 * k);
  ctx.fillStyle = hurt ? '#5a1d2a' : '#2a2a3e';
  ctx.beginPath();
  ctx.arc(14 * k, 0, 4 * k, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 15;
  ctx.shadowColor = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(26 * k, -4 * k);
  ctx.lineTo(bladeLen, 0);
  ctx.lineTo(26 * k, 4 * k);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
  if (p.parryT > 0) {
    ctx.save();
    ctx.rotate(p.face);
    ctx.strokeStyle = '#ffb020';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ffb020';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 12, -1.1, 1.1);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }
  ctx.restore();
}
function drawEnemy(ctx, G, e) {
  if (e.state === 'spawn') {
    const prog = 1 - e.t / (e.boss ? 1.0 : 0.7);
    ctx.globalAlpha = prog;
    ctx.strokeStyle = e.boss ? e.def.color : '#b026ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 10 * (1 - prog), 0, TAU);
    ctx.stroke();
  }
  drawShadow(ctx, e.x, e.y, e.r);
  ctx.save();
  ctx.translate(e.x, e.y);
  const stag = e.state === 'stagger';
  if (stag) ctx.scale(1, 0.8);
  const sq = (e.squash || 0) / 0.18;
  if (sq > 0) ctx.scale(1 + 0.25 * sq, 1 - 0.25 * sq);
  ctx.rotate(e.face);
  const wind = e.state === 'windup';
  ctx.fillStyle = e.flash > 0 ? '#f8fafc' : e.def.color;
  ctx.strokeStyle = e.boss ? e.def.color : e.def.elite ? '#ffb020' : 'rgba(0,0,0,.5)';
  ctx.lineWidth = e.boss ? 3 : e.def.elite ? 2.5 : 1.5;
  if (e.type === 'wolf' || e.type === 'boss') {
    ctx.beginPath();
    ctx.ellipse(0, 0, e.r * 1.35, e.r * 0.85, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, e.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  if (e.def.elite) {
    ctx.strokeStyle = e.enraged ? 'rgba(255,45,85,.8)' : 'rgba(255,176,32,.5)';
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.65, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = stag ? '#ffb020' : e.def.eye;
  ctx.shadowColor = e.def.eye;
  ctx.shadowBlur = e.boss ? 10 : 6;
  ctx.beginPath();
  ctx.arc(e.r * 0.55, -e.r * 0.3, e.boss ? 3.2 : 2.4, 0, TAU);
  ctx.arc(e.r * 0.55, e.r * 0.3, e.boss ? 3.2 : 2.4, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  const wl = e.def.elite ? e.r + 26 : e.r + 14;
  ctx.save();
  ctx.rotate(wind ? -1.2 : 0.4);
  ctx.strokeStyle = wind ? (e.atkDef.parryable ? '#ffb020' : '#ff2d55') : '#94a3b8';
  ctx.lineWidth = e.def.elite ? 5 : 3;
  ctx.beginPath();
  ctx.moveTo(e.r * 0.6, 0);
  ctx.lineTo(wl, 0);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.globalAlpha = 1;
  if (e.enraged) {
    ctx.strokeStyle = `rgba(255,45,85,${0.35 + Math.sin(G.time * 8) * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 8, 0, TAU);
    ctx.stroke();
  }
  if (e.def.elite && e.state !== 'spawn' && !e.boss) {
    const w = 54;
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(e.x - w / 2, e.y - e.r - 14, w, 4);
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(e.x - w / 2, e.y - e.r - 14, w * clamp(e.poise / e.def.poiseMax, 0, 1), 4);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(e.x - w / 2, e.y - e.r - 20, w, 4);
    ctx.fillStyle = '#ff2d55';
    ctx.fillRect(e.x - w / 2, e.y - e.r - 20, w * clamp(e.hp / e.maxHp, 0, 1), 4);
  }
  if (stag) {
    ctx.font = 'bold 11px Consolas,monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb020';
    ctx.fillText('✦ СТАГГЕР ✦', e.x, e.y - e.r - (e.boss ? 34 : 26));
  }
}
function drawSoldier(ctx, G, s) {
  const mat = s.mat > 0 ? 1 - s.mat / 0.6 : 1;
  drawShadow(ctx, s.x, s.y, s.r);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(mat, mat);
  ctx.shadowColor = s.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = s.flash > 0 ? '#4c1d95' : '#06030d';
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, s.r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c4b5fd';
  ctx.shadowColor = s.color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(s.r * 0.4, -s.r * 0.3, 2.2, 0, TAU);
  ctx.arc(s.r * 0.4, s.r * 0.3, 2.2, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (s.role === 'tank') {
    ctx.strokeStyle = `${s.color}88`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, s.r + 7, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  if (s.hp < s.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(s.x - 18, s.y - s.r - 10, 36, 3);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 18, s.y - s.r - 10, 36 * clamp(s.hp / s.maxHp, 0, 1), 3);
  }
}
function drawParticles(ctx, G) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of G.parts) {
    const a = 1 - pt.t / pt.life;
    if (pt.type === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.globalAlpha = a * 0.8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.maxR * (pt.t / pt.life), 0, TAU);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = a * (pt.type === 'wisp' ? 0.5 : 0.9);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (pt.type === 'wisp' ? 1 + pt.t : 1), 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
function drawTexts(ctx, G) {
  ctx.textAlign = 'center';
  for (const t of G.texts) {
    ctx.globalAlpha = 1 - t.t;
    ctx.font = (t.big ? 'bold 20px' : 'bold 14px') + ' Consolas,monospace';
    ctx.fillStyle = t.color;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 6;
    ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}
function draw(ctx, G, cw, ch, reduced) {
  ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, cw, ch);
  G.cam.shake = Math.max(0, G.cam.shake - 40 * (1 / 60));
  const shake = reduced ? 0 : G.cam.shake;
  G.cam.sx = rand(-1, 1) * shake;
  G.cam.sy = rand(-1, 1) * shake;
  ctx.save();
  ctx.translate(cw / 2 - G.cam.x + G.cam.sx, ch / 2 - G.cam.y + G.cam.sy);
  drawArena(ctx, G);
  drawTelegraphs(ctx, G);
  drawCorpses(ctx, G);
  drawPickups(ctx, G);
  drawPillars(ctx);
  const ents = [
    ...G.enemies.filter((e) => e.state !== 'dead'),
    ...G.soldiers,
    { player: true, x: G.player.x, y: G.player.y },
  ];
  ents.sort((a, b) => a.y - b.y);
  for (const o of ents) {
    if (o.player) drawPlayer(ctx, G);
    else if (o.name && o.maxHp && o.cdMax != null) drawSoldier(ctx, G, o);
    else drawEnemy(ctx, G, o);
  }
  drawShots(ctx, G);
  drawParticles(ctx, G);
  drawTexts(ctx, G);
  if (G.hintE && G.state === 'playing') {
    const c = G.hintE;
    ctx.font = 'bold 12px Consolas,monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = c.boss ? '#ffb020' : '#c4b5fd';
    ctx.shadowColor = c.boss ? '#ffb020' : '#b026ff';
    ctx.shadowBlur = 8;
    ctx.fillText(c.boss ? '[E] ВОССТАНЬ (В КОЛЛЕКЦИЮ)' : '[E] ВОССТАТЬ', c.x, c.y - c.r - 16);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

// ─── компонент: цикл, ввод, события ─────────────────────────────────────────
export default function HuntCanvas({ hunt, paused, reduced, onEvents, onHud, onPauseToggle, onStatusToggle, onToggleHint, onToggleSound }) {
  const canvasRef = useRef(null);
  const cbRef = useRef({ onEvents, onHud, onPauseToggle, onStatusToggle, onToggleHint, onToggleSound });
  cbRef.current = { onEvents, onHud, onPauseToggle, onStatusToggle, onToggleHint, onToggleSound };
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    const G = hunt;
    const cv = canvasRef.current;
    const ctx = cv.getContext('2d');
    G.dpr = 1;
    G.runes = [];
    for (let i = 0; i < 26; i += 1) {
      G.runes.push({ x: rand(150, ARENA.w - 150), y: rand(150, ARENA.h - 150), a: rand(0, TAU), s: rand(14, 30) });
    }
    const resize = () => {
      const rect = cv.getBoundingClientRect();
      G.dpr = Math.min(window.devicePixelRatio || 1, 2);
      G.input.cw = rect.width;
      G.input.ch = rect.height;
      cv.width = Math.max(1, Math.round(rect.width * G.dpr));
      cv.height = Math.max(1, Math.round(rect.height * G.dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    const onKeyDown = (e) => {
      if (isTyping(e.target)) return;
      if (e.code === 'Tab') {
        e.preventDefault();
        cbRef.current.onStatusToggle();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        cbRef.current.onPauseToggle();
        return;
      }
      if (e.code === 'KeyH') { cbRef.current.onToggleHint(); return; }
      if (e.code === 'KeyM') { cbRef.current.onToggleSound(); return; }
      G.input.keys[e.code] = true;
      if (pausedRef.current || G.state !== 'playing') return;
      if (e.code === 'Space') { e.preventDefault(); tryDodge(G); }
      if (e.code === 'KeyQ') tryParry(G);
      if (e.code === 'KeyE') tryExtract(G);
      if (e.code === 'KeyF') orderFocus(G);
      if (e.code === 'KeyR') orderGuard(G);
      if (e.code === 'KeyT') summonLoadout(G);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') useSkill(G, 'dash');
      if (e.code === 'KeyC') useSkill(G, 'nova');
    };
    const onKeyUp = (e) => { G.input.keys[e.code] = false; };
    const onMouseMove = (e) => {
      const rect = cv.getBoundingClientRect();
      G.input.mouse.x = e.clientX - rect.left;
      G.input.mouse.y = e.clientY - rect.top;
    };
    const onMouseDown = (e) => {
      if (pausedRef.current || G.state !== 'playing') return;
      if (e.button === 0) pressLight(G);
      if (e.button === 2) pressHeavy(G);
    };
    const onContext = (e) => e.preventDefault();
    const onBlur = () => {
      G.input.keys = {};
      if (!pausedRef.current && G.state === 'playing') cbRef.current.onPauseToggle();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    cv.addEventListener('mousemove', onMouseMove);
    cv.addEventListener('mousedown', onMouseDown);
    cv.addEventListener('contextmenu', onContext);

    let last = performance.now();
    let hudAt = 0;
    let raf = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const raw = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pausedRef.current && G.state === 'playing') {
        if (G.freeze > 0) {
          G.freeze -= raw;
        } else {
          let dt = raw;
          if (G.slowT > 0) { G.slowT -= raw; dt *= G.slowScale; }
          stepHunt(G, dt);
        }
        if (G.events.length) {
          const events = G.events.splice(0, G.events.length);
          cbRef.current.onEvents(events);
        }
        if (now - hudAt > 100) {
          hudAt = now;
          cbRef.current.onHud(hudSnapshot(G));
        }
      }
      draw(ctx, G, G.input.cw, G.input.ch, reducedRef.current);
    };
    raf = requestAnimationFrame(loop);
    cbRef.current.onHud(hudSnapshot(G));

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      cv.removeEventListener('mousemove', onMouseMove);
      cv.removeEventListener('mousedown', onMouseDown);
      cv.removeEventListener('contextmenu', onContext);
    };
  }, [hunt]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full cursor-crosshair" />;
}
