import { useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Heart, Skull } from 'lucide-react';
import { Panel, SectionTitle, Chip } from '../ui';
import { HunterModel, ShadeModel, CrystalModel, GateModel, SlashArc, AshBurst } from '../arena/models';
import { RAID_FLOORS, createRun, applyTurn, raidProfile } from '../../game/raid';
import { xpGain } from '../../game/constants';
import { ding, tickSound, warnSound } from '../../game/sound';

const FACE = { up: -90, right: 0, down: 90, left: 180 };
const DIRS = {
  arrowup: 'up', w: 'up',
  arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left',
  arrowright: 'right', d: 'right',
  f: 'spark',
};

function HpBar({ hp, max }) {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return (
    <div className="flex items-center gap-2">
      <Heart size={14} className="text-danger" />
      <div className="h-2 w-28 overflow-hidden border border-white/15 bg-black/60">
        <div className="h-full bg-gradient-to-r from-danger to-[#ff7a93]" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-[11px] text-frost">{hp}/{max}</span>
    </div>
  );
}

function ProfileStrip({ state }) {
  const body = raidProfile(state);
  const row = [
    ['Уровень', body.level],
    ['Жизнь', body.maxHp],
    ['Удар', body.atk],
    ['Ловкость режет', body.soften],
    ['Искра', body.spark],
    ['Стойкость', body.grit],
  ];
  return (
    <div className="mb-4 border border-neon/20 bg-black/40 p-3">
      <div className="mb-2 font-mono text-[10px] tracking-[0.16em] text-neon">ТЕЛО ОХОТНИКА ИЗ СИСТЕМЫ</div>
      <div className="flex flex-wrap gap-2">
        {row.map(([label, value]) => (
          <Chip key={label}>{label} {value}</Chip>
        ))}
      </div>
      <p className="mt-2 font-mono text-[11px] leading-relaxed text-ghost">
        Сила {body.stats.str} даёт жизнь и удар. Ловкость {body.stats.agi} срезает входящий урон каждые 6 очков.
        Интеллект {body.stats.int} усиливает искру. Воля {body.stats.wil} держит удар, когда жизни меньше половины.
        Закрытые квесты и вложенные очки меняют эти числа до входа в зал.
      </p>
    </div>
  );
}

export default function RaidGame({ state, dispatch, notify }) {
  const cleared = state.clearedRaids || [];
  const [floorId, setFloorId] = useState(null);
  const [run, setRun] = useState(null);
  const [phase, setPhase] = useState('map');
  const [ash, setAsh] = useState(null);
  const [rewardNote, setRewardNote] = useState('');
  const floor = RAID_FLOORS.find((item) => item.id === floorId) || null;
  const wallSet = useMemo(() => new Set((floor?.walls || []).map(([x, y]) => `${x},${y}`)), [floor]);

  const beaten = new Set(cleared);
  if (phase === 'clear' && floorId) beaten.add(floorId);
  const unlocked = (index) => index === 0 || beaten.has(RAID_FLOORS[index - 1].id);

  const enter = (id) => {
    const next = RAID_FLOORS.find((item) => item.id === id);
    if (!next) return;
    const index = RAID_FLOORS.findIndex((item) => item.id === id);
    if (!unlocked(index)) return;
    setFloorId(id);
    setRun(createRun(next, raidProfile(state)));
    setPhase('play');
    setAsh(null);
  };

  const act = (dir) => {
    if (phase !== 'play' || !floor || !run) return;
    const before = run.hp;
    const slain = new Set(run.enemies.map((enemy) => enemy.id));
    const result = applyTurn(floor, run, dir);
    const gone = [...slain].filter((id) => !result.run.enemies.some((enemy) => enemy.id === id));
    if (gone.length) {
      const dead = run.enemies.find((enemy) => enemy.id === gone[0]);
      setAsh(dead ? { x: dead.x, y: dead.y, key: Date.now() } : null);
    } else setAsh(null);
    setRun(result.run);
    if (result.run.hp < before) warnSound();
    else tickSound();
    if (result.status === 'dead') setPhase('dead');
    if (result.status === 'clear') {
      setPhase('clear');
      const already = cleared.includes(floor.id);
      setRewardNote(already ? 'Награда за этот зал уже была получена.' : `Награда +${xpGain(state, floor.xp)} опыта.`);
      if (!already) {
        dispatch({ type: 'CLAIM_RAID', id: floor.id });
        ding();
        notify(`Зал «${floor.title}» зачищен. +${xpGain(state, floor.xp)} Опыта.`, 'success', { silent: true });
      }
    }
  };

  const actRef = useRef(act);
  actRef.current = act;
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (event) => {
      const dir = DIRS[event.key.toLowerCase()];
      if (!dir || event.repeat) return;
      event.preventDefault();
      actRef.current(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  if (phase === 'map' || !floor || !run) {
    return (
      <Panel className="p-4 sm:p-5">
        <SectionTitle icon={Swords} right={<Chip color="#00ff9d">{cleared.length}/{RAID_FLOORS.length} ЗАЛОВ</Chip>}>
          Рейд Врат
        </SectionTitle>
        <ProfileStrip state={state} />
        <p className="mb-4 max-w-3xl font-mono text-[11px] leading-relaxed text-ghost">
          Пошаговый зал. Стрелки или WASD двигают охотника. Шаг в тень — удар. Тень отвечает, если стоит рядом,
          и подходит, если ты не дальше пяти клеток. Врата открываются, когда в зале не осталось теней.
          Опыт — один раз за зал.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {RAID_FLOORS.map((item, index) => {
            const open = unlocked(index);
            const done = cleared.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={!open}
                onClick={() => enter(item.id)}
                className={`border p-3 text-left ${open ? 'border-white/15 bg-black/40 hover:border-neon/50' : 'border-white/5 bg-black/20 opacity-50'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold uppercase tracking-wide text-frost">{index + 1}. {item.title}</span>
                  <Chip color={done ? '#00ff9d' : '#ffb020'}>{done ? 'ЗАЧИЩЕН' : open ? `${item.rank} · +${item.xp}` : 'ЗАКРЫТ'}</Chip>
                </div>
                <p className="mt-2 font-mono text-[11px] leading-relaxed text-ghost">{open ? item.brief : 'Сначала зачисти предыдущий зал.'}</p>
              </button>
            );
          })}
        </div>
      </Panel>
    );
  }

  const cells = [];
  for (let y = 0; y < floor.h; y += 1) {
    for (let x = 0; x < floor.w; x += 1) {
      const isWall = wallSet.has(`${x},${y}`);
      const coin = run.coins.some((item) => item.x === x && item.y === y);
      const enemy = run.enemies.find((item) => item.x === x && item.y === y);
      const isGate = floor.gate.x === x && floor.gate.y === y;
      const seed = (x * 17 + y * 31) % 5;
      const floorColor = (x + y) % 2 === 0 ? '#10192c' : '#0c1526';
      cells.push(
        <div key={`${x},${y}`} className="relative flex aspect-square items-center justify-center" style={{ background: isWall ? '#121826' : floorColor }}>
          {isWall ? (
            <div
              className="absolute inset-[3px] rounded-[2px]"
              style={{
                background: `linear-gradient(155deg, #33425e 0%, #1a2438 ${36 + seed * 8}%, #0e1422 100%)`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -3px 0 rgba(0,0,0,0.45)',
              }}
            />
          ) : (
            <>
              <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 0 1px rgba(0,240,255,0.16)' }} />
              {isGate && (
                <div className={`absolute inset-0 flex items-center justify-center ${run.enemies.length ? 'opacity-40' : ''}`}>
                  <GateModel />
                </div>
              )}
              {floor.oils.some((item) => item.x === x && item.y === y) && !run.fires.some((item) => item.x === x && item.y === y) && (
                <div className="absolute inset-[18%] rounded-sm bg-[#6a4a16]/80" />
              )}
              {floor.waters.some((item) => item.x === x && item.y === y) && (
                <div className="absolute inset-0 bg-[#1a4c66]/70" />
              )}
              {floor.covers.some((item) => item.x === x && item.y === y) && (
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-white/20" />
              )}
              {floor.highs.some((item) => item.x === x && item.y === y) && (
                <div className="absolute inset-[4px] border border-gold/50" />
              )}
              {run.fires.some((item) => item.x === x && item.y === y) && (
                <div className="absolute inset-[8%] rounded-full bg-[#ff6a2a]/80" />
              )}
              {coin && (
                <div className="crystal-bob absolute inset-[12%] flex items-center justify-center">
                  <CrystalModel />
                </div>
              )}
              {enemy && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className={enemy.kind === 'brute' ? 'h-[120%] w-[120%]' : 'h-full w-full'}>
                    <ShadeModel />
                  </div>
                  <span className="absolute bottom-0 font-mono text-[8px] font-bold text-danger">{enemy.hp}</span>
                </div>
              )}
              {ash && ash.x === x && ash.y === y && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <AshBurst key={ash.key} />
                </div>
              )}
            </>
          )}
        </div>,
      );
    }
  }

  const pad = (dir, label) => (
    <button
      type="button"
      onClick={() => act(dir)}
      disabled={phase !== 'play'}
      className="border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-frost hover:border-neon/40 disabled:opacity-40"
    >
      {label}
    </button>
  );

  return (
    <Panel className="p-4 sm:p-5">
      <SectionTitle
        icon={Swords}
        right={(
          <button type="button" onClick={() => setPhase('map')} className="font-mono text-[11px] text-ghost hover:text-frost">
            К карте
          </button>
        )}
      >
        {floor.title}
      </SectionTitle>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <Chip>{floor.rank}-РАНГ</Chip>
            <HpBar hp={run.hp} max={run.maxHp} />
            <span className="font-mono text-[11px] text-ghost">Удар {run.atk} · Искра {run.spark} · Тени {run.enemies.length}</span>
          </div>
          <div className="border border-neon/25 bg-[#070b14] p-2" style={{ width: 'min(100%, 520px)' }}>
            <div className="relative">
              <div className="grid" style={{ gridTemplateColumns: `repeat(${floor.w}, minmax(0, 1fr))` }}>
                {cells}
              </div>
              <div
                className="arena-actor pointer-events-none absolute z-10"
                style={{
                  left: `${(run.x / floor.w) * 100}%`,
                  top: `${(run.y / floor.h) * 100}%`,
                  width: `${100 / floor.w}%`,
                  height: `${100 / floor.h}%`,
                }}
              >
                <div className="hunter-face" style={{ '--face': `${FACE[run.dir] || 0}deg` }}>
                  <HunterModel />
                  {run.slash && <SlashArc />}
                </div>
              </div>
            </div>
          </div>
          <div className="mt-2 grid w-min grid-cols-3 gap-1">
            <span />
            {pad('up', '↑')}
            <span />
            {pad('left', '←')}
            {pad('down', '↓')}
            {pad('right', '→')}
          </div>
          <button
            type="button"
            onClick={() => act('spark')}
            disabled={phase !== 'play'}
            className="mt-2 border border-gold/40 px-3 py-2 font-mono text-[11px] text-gold disabled:opacity-40"
          >
            Искра (F)
          </button>
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[11px] leading-relaxed text-ghost">{floor.brief}</p>
          <div className="mt-3 min-h-[3rem] border border-white/10 bg-black/50 p-3 font-mono text-[12px] leading-relaxed text-frost">
            {run.note}
          </div>
          {phase === 'dead' && (
            <div className="mt-4 border border-danger/40 bg-danger/10 p-4">
              <div className="flex items-center gap-2 font-display text-lg font-bold uppercase text-danger">
                <Skull size={18} /> Охотник пал
              </div>
              <p className="mt-1 font-mono text-[11px] text-ghost">Зал не зачтён. Можно войти снова.</p>
              <button type="button" onClick={() => enter(floor.id)} className="mt-3 border border-neon/50 bg-neon/10 px-4 py-2 font-display text-sm font-bold uppercase tracking-wide text-neon">
                Ещё раз
              </button>
            </div>
          )}
          {phase === 'clear' && (
            <div className="mt-4 border border-vital/40 bg-vital/10 p-4">
              <div className="font-display text-lg font-bold uppercase text-vital">Зал зачищен</div>
              <p className="mt-1 font-mono text-[11px] text-ghost">{rewardNote}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {RAID_FLOORS[RAID_FLOORS.findIndex((item) => item.id === floor.id) + 1] && (
                  <button
                    type="button"
                    onClick={() => enter(RAID_FLOORS[RAID_FLOORS.findIndex((item) => item.id === floor.id) + 1].id)}
                    className="border border-neon/50 bg-neon/10 px-4 py-2 font-display text-sm font-bold uppercase tracking-wide text-neon"
                  >
                    Дальше
                  </button>
                )}
                <button type="button" onClick={() => setPhase('map')} className="border border-white/15 px-4 py-2 font-mono text-[11px] text-ghost">
                  Карта залов
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
