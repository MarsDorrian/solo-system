import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crosshair, Heart, Sparkles, Zap } from 'lucide-react';
import { Panel, SectionTitle, Chip } from '../ui';
import { ARENA, RIFT_CONTRACTS, createRift, riftProfile, stepRift } from '../../game/rift';
import { STAT_META, xpGain } from '../../game/constants';
import { ding, tickSound, unlockSound, warnSound } from '../../game/sound';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const STAT_ROLE = {
  str: 'жизнь и удар',
  agi: 'скорость, темп и рывок',
  int: 'искра',
  wil: 'мана, лечение и стойкость',
};

function draw(ctx, sim, w, h, reduced) {
  const sx = w / ARENA.w;
  const sy = h / ARENA.h;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.clearRect(0, 0, ARENA.w, ARENA.h);
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);

  const shift = reduced ? 0 : (sim.time * 18) % 48;
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.07)';
  ctx.lineWidth = 1;
  for (let x = -48 + shift; x < ARENA.w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.h);
    ctx.stroke();
  }
  for (let y = -48 + shift; y < ARENA.h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
  ctx.strokeRect(8, 8, ARENA.w - 16, ARENA.h - 16);

  const shake = reduced ? 0 : sim.shake;
  const ox = (Math.random() - 0.5) * shake;
  const oy = (Math.random() - 0.5) * shake;
  ctx.translate(ox, oy);

  sim.fx.forEach((item) => {
    if (item.kind === 'slash') {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.angle);
      ctx.strokeStyle = `rgba(125, 249, 255, ${item.life / 0.16})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, item.range * 0.72, -1.05, 1.05);
      ctx.stroke();
      ctx.restore();
    } else if (item.kind === 'ring') {
      ctx.strokeStyle = item.color;
      ctx.globalAlpha = item.life / 0.28;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.r * (1.15 - item.life), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (item.kind === 'burst') {
      ctx.fillStyle = item.color;
      ctx.globalAlpha = item.life / 0.45;
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.r * (1.4 - item.life), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  });

  sim.enemies.forEach((enemy) => {
    if (enemy.windup > 0) {
      ctx.strokeStyle = 'rgba(176, 38, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, enemy.range * (1 - enemy.windup / 0.55), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = enemy.flash > 0 ? '#fff' : enemy.color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffd0dc';
    const face = Math.atan2(sim.player.y - enemy.y, sim.player.x - enemy.x);
    ctx.beginPath();
    ctx.arc(enemy.x + Math.cos(face) * enemy.r * 0.35, enemy.y + Math.sin(face) * enemy.r * 0.35 - 2, Math.max(2, enemy.r * 0.16), 0, Math.PI * 2);
    ctx.fill();
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(enemy.x - 16, enemy.y - enemy.r - 10, 32, 4);
    ctx.fillStyle = enemy.color;
    ctx.fillRect(enemy.x - 16, enemy.y - enemy.r - 10, 32 * ratio, 4);
  });

  sim.bolts.forEach((bolt) => {
    ctx.fillStyle = '#d7a6ff';
    ctx.shadowColor = '#b026ff';
    ctx.shadowBlur = reduced ? 0 : 12;
    ctx.beginPath();
    ctx.arc(bolt.x, bolt.y, bolt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  const p = sim.player;
  p.trail.forEach((ghost) => {
    ctx.globalAlpha = ghost.life * 2;
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (p.iframe > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = sim.profile.rankColor;
  ctx.globalAlpha = (p.iframe > 0 ? 0.35 : 0.22);
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = p.iframe > 0 ? 0.55 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hurt > 0 ? '#ff8aa0' : '#1a4e73';
  ctx.strokeStyle = '#7df9ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8fdff';
  ctx.beginPath();
  ctx.arc(5, -1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e7fdff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 3);
  ctx.lineTo(34, -12);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;

  ctx.font = '700 14px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  sim.floats.forEach((item) => {
    ctx.globalAlpha = Math.min(1, item.life * 2);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
    ctx.globalAlpha = 1;
  });

  if (sim.phase === 'gap') {
    ctx.fillStyle = 'rgba(0, 240, 255, 0.85)';
    ctx.font = '700 28px Russo One, sans-serif';
    ctx.fillText(`ВОЛНА ${sim.wave + 1}`, ARENA.w / 2, 78);
  }
}

function Bar({ label, value, max, color }) {
  const pct = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="min-w-[140px]">
      <div className="mb-1 flex justify-between font-mono text-[10px] tracking-wider text-ghost">
        <span>{label}</span>
        <span style={{ color }}>{Math.round(value)}/{Math.round(max)}</span>
      </div>
      <div className="h-2 overflow-hidden border border-white/10 bg-black/60">
        <div className="h-full" style={{ width: `${pct}%`, background: color, boxShadow: `0 0 10px ${color}` }} />
      </div>
    </div>
  );
}

export default function RiftTab({ state, dispatch, notify }) {
  const reduced = useReducedMotion();
  const profile = riftProfile(state);
  const cleared = new Set(state.clearedRifts || []);
  const canvasRef = useRef(null);
  const inputRef = useRef({
    up: false, down: false, left: false, right: false,
    slash: false, bolt: false, dashPressed: false, aim: false, aimX: ARENA.w / 2, aimY: ARENA.h / 2,
  });
  const simRef = useRef(null);
  const [contractId, setContractId] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const [hud, setHud] = useState(null);
  const [banner, setBanner] = useState(null);
  const contract = RIFT_CONTRACTS.find((item) => item.id === contractId) || null;

  useEffect(() => {
    if (!contract) return undefined;
    const sim = createRift(contract, riftProfile(state));
    simRef.current = sim;
    setHud(snapshot(sim));
    setBanner(`Волна 1 / ${contract.waves}`);
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const keys = inputRef.current;
    keys.slash = false;
    keys.bolt = false;
    keys.dashPressed = false;
    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    let dryAt = 0;

    const down = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'w' || k === 'arrowup' || k === 'ц') keys.up = true;
      if (k === 's' || k === 'arrowdown' || k === 'ы') keys.down = true;
      if (k === 'a' || k === 'arrowleft' || k === 'ф') keys.left = true;
      if (k === 'd' || k === 'arrowright' || k === 'в') keys.right = true;
      if (k === 'j' || k === 'о') keys.slash = true;
      if (k === 'k' || k === 'л') keys.bolt = true;
      if (k === ' ') keys.dashPressed = true;
    };
    const up = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup' || k === 'ц') keys.up = false;
      if (k === 's' || k === 'arrowdown' || k === 'ы') keys.down = false;
      if (k === 'a' || k === 'arrowleft' || k === 'ф') keys.left = false;
      if (k === 'd' || k === 'arrowright' || k === 'в') keys.right = false;
      if (k === 'j' || k === 'о') keys.slash = false;
      if (k === 'k' || k === 'л') keys.bolt = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const current = simRef.current;
      if (current && document.visibilityState !== 'hidden') {
        const events = stepRift(current, dt, keys);
        events.forEach((event) => {
          if (event.type === 'slash' || event.type === 'kill') tickSound();
          if (event.type === 'hurt') warnSound();
          if (event.type === 'bolt') tickSound();
          if (event.type === 'dry' && now - dryAt > 600) {
            dryAt = now;
          }
          if (event.type === 'wave') setBanner(`Волна ${event.wave} / ${contract.waves}`);
          if (event.type === 'gap') setBanner('Зал пуст. Дыхание.');
          if (event.type === 'clear') {
            setBanner('Разлом закрыт');
            const already = (state.clearedRifts || []).includes(contract.id);
            if (!already) {
              dispatch({ type: 'CLAIM_RIFT', id: contract.id });
              ding();
              const gain = xpGain(state, contract.xp);
              notify(`Разлом «${contract.title}» закрыт. +${gain} опыта.`, 'success', { silent: true });
            } else {
              unlockSound();
              notify(`«${contract.title}» уже был в зачёте. Тело стало привычным.`, 'info');
            }
          }
          if (event.type === 'dead') {
            setBanner('Охотник пал');
            warnSound();
          }
        });
        if (now - hudAt > 100) {
          hudAt = now;
          setHud(snapshot(current));
        }
      }
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.max(1, Math.round(rect.width * dpr));
      const ph = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      if (simRef.current) draw(ctx, simRef.current, canvas.width, canvas.height, reduced);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      simRef.current = null;
    };
    // Контракт и тело фиксируются на входе. Новый runKey снимает свежие статы.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractId, runKey]);

  const aimFromEvent = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const point = event.touches ? event.touches[0] : event;
    inputRef.current.aim = true;
    inputRef.current.aimX = ((point.clientX - rect.left) / rect.width) * ARENA.w;
    inputRef.current.aimY = ((point.clientY - rect.top) / rect.height) * ARENA.h;
  };

  const hold = (key, value) => {
    inputRef.current[key] = value;
  };

  if (!contract) {
    return (
      <div className="space-y-5">
        <SectionTitle icon={Crosshair} right={<Chip color={profile.rankColor}>РАНГ {profile.rank}</Chip>}>
          Разлом
        </SectionTitle>
        <Panel className="p-4">
          <div className="mb-2 font-mono text-[10px] tracking-[0.18em] text-neon">ТЕЛО СНЯТО С СИСТЕМЫ</div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {STAT_META.map((meta) => (
              <div key={meta.key} className="border border-white/10 bg-black/40 p-3">
                <div className="font-mono text-[10px] tracking-[0.16em] text-ghost">{meta.label}</div>
                <div className="font-display text-2xl text-frost">{profile.stats[meta.key]}</div>
                <div className="font-mono text-[11px] text-neon/80">{STAT_ROLE[meta.key]}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip color="#ff2d78"><Heart size={11} /> {profile.maxHp} HP · удар {profile.melee}</Chip>
            <Chip>скорость {profile.speed}</Chip>
            <Chip color="#b026ff"><Sparkles size={11} /> искра {profile.bolt}</Chip>
            <Chip color="#ffb020">стойкость {Math.round(profile.dr * 100)}% · мана {profile.manaMax}</Chip>
            <Chip color="#00ff9d">ур. {profile.level} · MP системы {state.mp}</Chip>
          </div>
          <p className="mt-3 font-mono text-[11px] leading-relaxed text-ghost">
            Очки характеристик, уровень и текущая мана меняют охотника до входа в зал.
            Закрытый контракт один раз кладёт опыт в Систему. Повтор — тренировка.
          </p>
        </Panel>
        <div className="grid gap-3 md:grid-cols-2">
          {RIFT_CONTRACTS.map((item) => {
            const locked = profile.level < item.needLevel;
            const done = cleared.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => setContractId(item.id)}
                className="holo-panel corners p-4 text-left transition disabled:opacity-40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg uppercase tracking-[0.14em] text-frost">{item.title}</span>
                  <Chip color={done ? '#00ff9d' : '#00f0ff'}>{done ? 'ЗАЧТЁН' : `РАНГ ${item.rank}`}</Chip>
                </div>
                <p className="mt-2 font-mono text-[11px] leading-relaxed text-ghost">{item.brief}</p>
                <div className="mt-2 font-mono text-[10px] tracking-wider text-neon">
                  {locked ? `НУЖЕН УРОВЕНЬ ${item.needLevel}` : `${item.waves} ВОЛНЫ · +${xpGain(state, item.xp)} EXP`}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const alive = hud && hud.phase !== 'dead' && hud.phase !== 'clear';

  return (
    <div className="space-y-4">
      <SectionTitle
        icon={Crosshair}
        right={<Chip>{contract.rank} · {cleared.has(contract.id) ? 'ПОВТОР' : `+${xpGain(state, contract.xp)} EXP`}</Chip>}
      >
        {contract.title}
      </SectionTitle>
      <div className="flex flex-wrap items-end gap-4">
        <Bar label="ЖИЗНЬ" value={hud?.hp || 0} max={profile.maxHp} color="#ff2d78" />
        <Bar label="МАНА" value={hud?.mana || 0} max={profile.manaMax} color="#b026ff" />
        <div className="font-mono text-[11px] text-ghost">
          Волна {hud?.wave || 1}/{contract.waves} · теней {hud?.enemies || 0}
          <div className="text-neon/80">WASD · J удар · K искра · пробел рывок · мышь целится</div>
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-[960px] overflow-hidden border border-neon/30 bg-black">
        <canvas
          ref={canvasRef}
          className="block aspect-[960/540] h-auto w-full touch-none"
          onMouseMove={aimFromEvent}
          onMouseDown={(event) => {
            aimFromEvent(event);
            if (event.button === 0) hold('slash', true);
            if (event.button === 2) hold('bolt', true);
          }}
          onMouseUp={(event) => {
            if (event.button === 0) hold('slash', false);
            if (event.button === 2) hold('bolt', false);
          }}
          onMouseLeave={() => { hold('slash', false); hold('bolt', false); }}
          onContextMenu={(event) => event.preventDefault()}
        />
        <AnimatePresence>
          {banner && (
            <motion.div
              key={banner}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute left-3 top-3 font-display text-sm uppercase tracking-[0.18em] text-neon"
            >
              {banner}
            </motion.div>
          )}
        </AnimatePresence>
        {!alive && hud && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55">
            <div className="font-display text-2xl uppercase tracking-[0.16em] text-frost">
              {hud.phase === 'clear' ? 'Зал зачищен' : 'Связь оборвана'}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setContractId(null)} className="border border-white/20 px-3 py-2 font-mono text-[11px] text-ghost">
                К контрактам
              </button>
              <button
                type="button"
                onClick={() => setRunKey((key) => key + 1)}
                className="border border-neon/50 bg-neon/10 px-3 py-2 font-display text-sm uppercase tracking-[0.12em] text-neon"
              >
                Ещё раз
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2 md:hidden">
        <Pad label="Вверх" onDown={() => hold('up', true)} onUp={() => hold('up', false)} />
        <Pad label="Вниз" onDown={() => hold('down', true)} onUp={() => hold('down', false)} />
        <Pad label="Лево" onDown={() => hold('left', true)} onUp={() => hold('left', false)} />
        <Pad label="Право" onDown={() => hold('right', true)} onUp={() => hold('right', false)} />
        <Pad label="Удар" onDown={() => hold('slash', true)} onUp={() => hold('slash', false)} />
        <Pad label="Искра" onDown={() => hold('bolt', true)} onUp={() => hold('bolt', false)} />
        <Pad label="Рывок" onDown={() => { inputRef.current.dashPressed = true; }} onUp={() => {}} />
      </div>
      <p className="font-mono text-[11px] leading-relaxed text-ghost">
        <Zap size={12} className="mr-1 inline text-neon" />
        Сила {profile.stats.str} держит {profile.maxHp} жизни и удар {profile.melee}. Ловкость {profile.stats.agi} даёт скорость {profile.speed}.
        Интеллект {profile.stats.int} заряжает искру на {profile.bolt}. Воля {profile.stats.wil} срезает {Math.round(profile.dr * 100)}% урона и лечит между волнами.
      </p>
    </div>
  );
}

function snapshot(sim) {
  return {
    hp: sim.player.hp,
    mana: sim.player.mana,
    wave: sim.wave,
    phase: sim.phase,
    enemies: sim.enemies.length,
  };
}

function Pad({ label, onDown, onUp }) {
  return (
    <button
      type="button"
      className="border border-neon/30 px-3 py-3 font-mono text-[11px] text-neon"
      onPointerDown={(event) => { event.preventDefault(); onDown(); }}
      onPointerUp={onUp}
      onPointerLeave={onUp}
    >
      {label}
    </button>
  );
}
