import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DoorOpen, Skull, Ghost, Lock, Check, ArrowLeft, Crosshair, Zap,
  Shield, Heart, Coins, Play, Pause, Flame,
} from 'lucide-react';
import { Panel, SectionTitle, Chip } from '../ui';
import { GATES, gateById, gateWaveTotal, huntProfile, SKILLS, emptyHunter } from '../../game/hunt';
import { createHunt, runStats } from '../../game/huntEngine';
import { SHADOWS, STARTER_COLLECTION } from '../../game/shadows';
import { STAT_META, STAT_CAP, xpGain, TITLES } from '../../game/constants';
import { huntSfx } from '../../game/sound';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ShadowArt } from './ShadowArt';
import HuntCanvas from './HuntCanvas';

const NOTIFY_KIND = { info: 'info', reward: 'success', shadow: 'rare', danger: 'warning' };
const stripHtml = (s) => String(s).replace(/<[^>]+>/g, '');
let bannerSeq = 0;

const CONTROLS = [
  ['WASD', 'движение'], ['Мышь', 'прицел'],
  ['ЛКМ', 'удар по дуге (комбо ×3)'], ['ПКМ', 'прямой удар-выпад'],
  ['Space', 'уклонение (i-frames)'], ['Q', 'парирование'],
  ['Shift', 'Теневой рывок'], ['C', 'Теневой взрыв'],
  ['E', 'восстать (тень из трупа)'], ['T', 'призвать тень из отряда'],
  ['F / R', 'приказы: фокус / защита'], ['Tab', 'окно статуса'],
  ['Esc / P', 'пауза'], ['H', 'скрыть подсказки'],
  ['M', 'звук вкл/выкл'],
];

export default function HuntTab({ state, dispatch, notify }) {
  const reduced = useReducedMotion();
  const stateRef = useRef(state);
  stateRef.current = state;
  const profile = useMemo(() => huntProfile(state), [state]);
  const collection = state.shadowCollection || STARTER_COLLECTION;
  const cleared = new Set(state.clearedGates || []);
  const hunter = { ...emptyHunter(), ...(state.hunter || {}) };

  const [screen, setScreen] = useState('select');
  const [gateId, setGateId] = useState(null);
  const [loadout, setLoadout] = useState([]);
  const [paused, setPaused] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [hud, setHud] = useState(null);
  const [banner, setBanner] = useState(null);
  const [hurt, setHurt] = useState(false);
  const [hintHidden, setHintHidden] = useState(false);
  const [result, setResult] = useState(null);
  const huntRef = useRef(null);
  const activeGateRef = useRef(null);
  const statusOpenRef = useRef(false);
  statusOpenRef.current = statusOpen;
  const timers = useRef([]);
  const later = (fn, ms) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);

  // Уход с вкладки посреди забега фиксирует результат как поражение, чтобы XP/золото не пропали.
  const screenRef = useRef(screen);
  screenRef.current = screen;
  useEffect(() => () => {
    const G = huntRef.current;
    if (screenRef.current === 'run' && G && G.state === 'playing' && activeGateRef.current) {
      dispatch({ type: 'HUNT_RESULT', gateId: activeGateRef.current.id, result: 'death', stats: runStats(G) });
    }
  }, [dispatch]);

  useEffect(() => {
    if (!banner) return undefined;
    const t = window.setTimeout(() => setBanner(null), 2200);
    return () => window.clearTimeout(t);
  }, [banner]);

  const gate = gateById(gateId);

  const toggleLoadout = (id) => {
    setLoadout((l) => {
      if (l.includes(id)) return l.filter((x) => x !== id);
      if (l.length >= profile.armyCap) return l;
      return [...l, id];
    });
  };

  const startRun = useCallback((g) => {
    const G = createHunt(huntProfile(stateRef.current), g, loadout);
    huntRef.current = G;
    activeGateRef.current = g;
    setHud(null);
    setPaused(false);
    setStatusOpen(false);
    setResult(null);
    setBanner(null);
    setHintHidden(false);
    setScreen('run');
    later(() => notify('Инициализация завершена. Добро пожаловать, охотник.', 'info'), 400);
    later(() => notify(`Врата открыты: ${g.title}. Волн: ${gateWaveTotal(g)}. Система выбрала тебя.`, 'info'), 1800);
    later(() => notify(`Квест получен: ${G.quests[0].n} — ${G.quests[0].desc}`, 'success'), 3200);
  }, [loadout, notify]);

  const finishRun = useCallback((ev) => {
    const st = stateRef.current;
    const g = activeGateRef.current;
    if (!g) return;
    const firstClear = ev.result === 'clear' && !(st.clearedGates || []).includes(g.id);
    const baseXp = Math.max(0, Math.round(ev.stats.runXp || 0)) + (ev.result === 'clear' ? g.xp : 0);
    const xp = xpGain(st, baseXp);
    const shards = firstClear ? g.shards : ev.result === 'clear' ? 2 : 0;
    dispatch({ type: 'HUNT_RESULT', gateId: g.id, result: ev.result, stats: ev.stats });
    setResult({ result: ev.result, stats: ev.stats, gate: g, xp, shards, firstClear });
    setScreen('result');
    if (ev.result === 'clear') {
      notify(`ВРАТА ЗАКРЫТЫ: ${g.title}. Награда: +${xp} XP, +${shards} осколков маны.`, 'rare');
    } else {
      notify(`Охотник пал на волне ${ev.stats.wave}. Система фиксирует результат: +${xp} XP.`, 'warning');
    }
  }, [dispatch, notify]);

  const handleEvents = useCallback((events) => {
    for (const ev of events) {
      if (ev.type === 'sfx') huntSfx[ev.name]?.();
      else if (ev.type === 'notify') notify(stripHtml(ev.msg), NOTIFY_KIND[ev.kind] || 'info');
      else if (ev.type === 'banner') setBanner({ txt: ev.txt, sub: ev.sub, id: ++bannerSeq });
      else if (ev.type === 'hurt') { setHurt(true); later(() => setHurt(false), 200); }
      else if (ev.type === 'rank-up') huntSfx.rankUp(ev.rank);
      else if (ev.type === 'extract') dispatch({ type: 'EXTRACT_SHADOW', id: ev.shadowId });
      else if (ev.type === 'end') finishRun(ev);
    }
  }, [notify, dispatch, finishRun]);

  const onPauseToggle = useCallback(() => {
    if (statusOpenRef.current) { setStatusOpen(false); return; }
    setPaused((p) => !p);
  }, []);
  const onStatusToggle = useCallback(() => {
    setStatusOpen((o) => !o);
  }, []);
  const onToggleHint = useCallback(() => setHintHidden((h) => !h), []);
  const onToggleSound = useCallback(() => {
    const next = !stateRef.current.settings?.soundOn;
    dispatch({ type: 'UPDATE_SETTINGS', patch: { soundOn: next } });
    notify(next ? 'Звук включён' : 'Звук выключен', 'info');
  }, [dispatch, notify]);

  // ── экран выбора врат ──
  if (screen === 'select') {
    return (
      <div className="space-y-5">
        <SectionTitle
          icon={DoorOpen}
          right={(
            <div className="flex flex-wrap gap-2">
              <Chip color="#ffb020"><Coins size={11} /> {hunter.gold} ◈</Chip>
              <Chip color="#00f0ff"><Flame size={11} /> рекорд волны: {hunter.bestWave}</Chip>
              <Chip color="#ff2d78"><Skull size={11} /> убийств: {hunter.totalKills}</Chip>
            </div>
          )}
        >
          Врата // Shadow Ascension
        </SectionTitle>

        <Panel className="p-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] text-ghost">
            <span className="text-frost">ОХОТНИК: <b style={{ color: profile.rankColor }}>{profile.name} · LV {profile.level} · {profile.rank}</b></span>
            <span>урон ×{profile.dmgMul.toFixed(2)}</span>
            <span>скорость атаки ×{profile.atkSpd.toFixed(2)}</span>
            <span>крит {(profile.critCh * 100).toFixed(1)}% / ×{profile.critDm.toFixed(2)}</span>
            <span>парирование {Math.round(profile.parryWin * 1000)} мс</span>
            <span className="text-arcane">лимит армии: {profile.armyCap}</span>
            <span className="ml-auto text-[10px] tracking-[0.2em] text-neon/70">ПРОКАЧКА — ВКЛАДКА «СТАТ» ИЛИ TAB В БОЮ</span>
          </div>
        </Panel>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {GATES.map((g) => {
            const locked = profile.level < g.needLevel;
            const done = cleared.has(g.id);
            const active = gateId === g.id;
            return (
              <button
                key={g.id}
                type="button"
                disabled={locked}
                onClick={() => setGateId(g.id)}
                className={`holo-panel corners relative p-3.5 text-left transition-all ${locked ? 'opacity-45' : 'hover:border-neon/60'} ${active ? 'border-neon/80' : ''}`}
                style={active ? { boxShadow: `0 0 22px ${g.color}44, inset 0 0 26px ${g.color}11` } : undefined}
              >
                <div className="mb-2 flex items-center justify-between">
                  <Chip color={g.color}>РАНГ {g.rank}</Chip>
                  {done && <Check size={15} className="text-mint" />}
                  {locked && <Lock size={14} className="text-ghost" />}
                </div>
                <div className="font-display text-[14px] font-bold uppercase tracking-wider text-frost">{g.title}</div>
                <p className="mt-1.5 min-h-[54px] text-[11px] leading-relaxed text-ghost">{g.brief}</p>
                <div className="mt-2 flex -space-x-3">
                  {g.bosses.map((b) => (
                    <div key={b.shadowId} className="h-16 w-11 overflow-hidden rounded-sm border border-white/10 bg-black/60" title={b.name}>
                      <ShadowArt art={b.shadowId} />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-ghost">
                  <span>волн: {gateWaveTotal(g)}</span>
                  <span className="text-neon">+{g.xp} XP</span>
                  <span className="text-arcane">+{g.shards} 💎</span>
                  {locked && <span className="text-danger">нужен LV {g.needLevel}</span>}
                </div>
              </button>
            );
          })}
        </div>

        {gate && (
          <Panel tone="arcane" className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-display text-[13px] font-bold uppercase tracking-[0.18em] text-arcane">
                <Ghost size={16} /> Отряд теней · выбрано {loadout.length}/{profile.armyCap}
              </div>
              <span className="font-mono text-[10px] text-ghost">В бою: T — призвать ({30} MP). E — поднять тень из трупа. Босс даёт тень в коллекцию навсегда.</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-10">
              {SHADOWS.map((s) => {
                const owned = collection.includes(s.id);
                const picked = loadout.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!owned}
                    onClick={() => toggleLoadout(s.id)}
                    title={owned ? `${s.name} · ${s.epithet}` : 'Не извлечена — закрой врата с этим боссом'}
                    className={`relative overflow-hidden rounded-sm border bg-black/60 transition-all ${picked ? 'border-arcane' : 'border-white/10'} ${owned ? 'hover:border-neon/50' : 'opacity-30'}`}
                    style={picked ? { boxShadow: `0 0 14px ${s.color}66` } : undefined}
                  >
                    <div className="aspect-[2/3] w-full"><ShadowArt art={s.id} /></div>
                    <div className="truncate px-1 py-0.5 font-mono text-[9px]" style={{ color: owned ? s.color : '#5f6b80' }}>{s.name}</div>
                    {picked && <div className="absolute right-0.5 top-0.5 rounded-sm bg-arcane px-1 font-mono text-[8px] text-black">В ОТРЯДЕ</div>}
                    {!owned && <Lock size={12} className="absolute left-1/2 top-1/3 -translate-x-1/2 text-ghost" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => startRun(gate)}
                className="flex items-center gap-2 border border-neon bg-neon/10 px-8 py-3 font-display text-[14px] font-bold uppercase tracking-[0.25em] text-neon transition-all hover:bg-neon/25"
                style={{ boxShadow: '0 0 18px rgba(0,240,255,.35)' }}
              >
                <Play size={16} /> Войти во врата
              </button>
              <span className="font-mono text-[10px] text-ghost">Боссы: {gate.bosses.map((b) => b.name).join(' → ')}</span>
            </div>
          </Panel>
        )}

        <Panel className="p-4">
          <div className="mb-2 flex items-center gap-2 font-mono text-[10px] tracking-[0.25em] text-neon">
            <Crosshair size={13} /> УПРАВЛЕНИЕ
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] text-ghost sm:grid-cols-3 lg:grid-cols-4">
            {CONTROLS.map(([k, v]) => (
              <div key={k}><b className="mr-2 inline-block min-w-[52px] font-mono text-frost">{k}</b>{v}</div>
            ))}
          </div>
          <p className="mt-3 font-mono text-[10px] leading-relaxed text-ghost">
            Оранжевый телеграф — можно парировать (Q). Красный — только уклонение (Space).
            Стиль D→SS растёт за комбо и падает от пропущенных ударов. Смерть завершает забег: золото и опыт уходят в Систему.
          </p>
        </Panel>
      </div>
    );
  }

  // ── экран результатов ──
  if (screen === 'result' && result) {
    const win = result.result === 'clear';
    const s = result.stats;
    return (
      <div className="flex min-h-[480px] items-center justify-center">
        <Panel tone={win ? 'arcane' : 'danger'} className="w-full max-w-xl p-8 text-center">
          <div className={`font-display text-3xl font-bold uppercase tracking-[0.2em] ${win ? 'text-mint' : 'text-danger'}`} style={{ textShadow: win ? '0 0 26px #00ff9d' : '0 0 26px #ff2d55' }}>
            {win ? 'Врата закрыты' : '[Система] Вы погибли'}
          </div>
          <div className="mt-2 font-mono text-[11px] tracking-[0.25em] text-ghost">
            {result.gate.title.toUpperCase()} · {win ? 'ПРОТОКОЛ ЗАВЕРШЕНИЯ' : 'ПРОТОКОЛ ВОЗРОЖДЕНИЯ'}
          </div>
          <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-x-8 gap-y-2 text-left font-mono text-[12px] text-ghost sm:grid-cols-3">
            <span>Волна: <b className="text-frost">{s.wave}</b></span>
            <span>Убийств: <b className="text-frost">{s.kills}</b></span>
            <span>Стиль: <b className="text-arcane">{s.style}</b></span>
            <span>Золото: <b className="text-neon">{s.gold} ◈</b></span>
            <span>Теней: <b className="text-arcane">{s.extracts}</b></span>
            <span>XP забега: <b className="text-frost">{s.runXp}</b></span>
          </div>
          <div className="mt-6 space-y-1 font-mono text-[12px]">
            <div className="text-mint">+{result.xp} XP → в профиль Системы</div>
            {result.shards > 0 && <div className="text-arcane">+{result.shards} 💎 осколков маны{result.firstClear ? ' (первое закрытие)' : ''}</div>}
            <div className="text-neon">+{s.gold} ◈ золота → копилка охотника</div>
            {(s.titles || []).length > 0 && (
              <div className="text-arcane">Титулы забега: {(s.titles || []).join(', ')}</div>
            )}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => startRun(result.gate)}
              className="flex items-center gap-2 border border-neon bg-neon/10 px-6 py-2.5 font-display text-[13px] font-bold uppercase tracking-[0.2em] text-neon hover:bg-neon/25"
            >
              <Play size={14} /> Ещё раз
            </button>
            <button
              type="button"
              onClick={() => { setScreen('select'); setResult(null); }}
              className="flex items-center gap-2 border border-white/20 px-6 py-2.5 font-display text-[13px] font-bold uppercase tracking-[0.2em] text-ghost hover:text-frost"
            >
              <ArrowLeft size={14} /> К вратам
            </button>
          </div>
        </Panel>
      </div>
    );
  }

  // ── экран боя ──
  return (
    <div className="relative h-[calc(100vh-235px)] min-h-[540px] overflow-hidden rounded-sm border border-neon/25 bg-[#04060f]">
      {huntRef.current && (
        <HuntCanvas
          hunt={huntRef.current}
          paused={paused || statusOpen}
          reduced={reduced}
          onEvents={handleEvents}
          onHud={setHud}
          onPauseToggle={onPauseToggle}
          onStatusToggle={onStatusToggle}
          onToggleHint={onToggleHint}
          onToggleSound={onToggleSound}
        />
      )}
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(2,4,12,.7) 100%)' }} />
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ background: 'repeating-linear-gradient(0deg, #9fc6ff 0 1px, transparent 1px 4px)' }} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 40%, rgba(255,45,85,.5) 100%)',
          opacity: hurt ? 0.9 : 0,
          transition: 'opacity .25s',
        }}
      />

      {hud && (
        <div className="pointer-events-none absolute inset-0 font-mono">
          {/* квест */}
          <div className="holo-panel absolute left-3 top-3 w-[270px] p-2.5">
            <div className="text-[9px] tracking-[0.25em] text-neon">[СИСТЕМА] КВЕСТ ЗАБЕГА</div>
            <div className="mt-0.5 text-[11px] text-frost">{hud.quest.name} — {hud.quest.desc}</div>
            <div className="mt-1.5 h-[4px] bg-neon/15">
              <div className="h-full bg-neon" style={{ width: `${(hud.quest.prog / hud.quest.need) * 100}%`, boxShadow: '0 0 8px #00f0ff' }} />
            </div>
            <div className="mt-1 text-right text-[10px] text-ghost">{hud.quest.prog}/{hud.quest.need} · волна {hud.wave}/{hud.totalWaves}</div>
          </div>

          {/* стиль */}
          <div className="absolute right-4 top-3 w-[110px] text-center">
            <motion.div
              key={hud.combo.rank}
              initial={{ scale: 1.35 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.14 }}
              className="text-[54px] font-black italic leading-none"
              style={{ color: hud.combo.color, textShadow: `0 0 18px ${hud.combo.color}` }}
            >
              {hud.combo.letter}
            </motion.div>
            <div className="text-[9px] tracking-[0.35em] text-ghost">СТИЛЬ</div>
            <div className="mt-1 h-[4px] bg-white/10">
              <div className="h-full" style={{ width: `${hud.combo.frac * 100}%`, background: hud.combo.color, boxShadow: `0 0 8px ${hud.combo.color}` }} />
            </div>
          </div>

          {/* босс */}
          {hud.boss && (
            <div className="absolute left-1/2 top-3 w-[min(480px,60%)] -translate-x-1/2">
              <div className="flex items-center justify-between text-[10px] tracking-[0.2em]">
                <span className="flex items-center gap-1.5 text-frost"><Skull size={12} style={{ color: hud.boss.color }} /> {hud.boss.name}</span>
                {hud.boss.enraged && <span className="animate-pulse text-danger">ЯРОСТЬ</span>}
              </div>
              <div className="mt-1 h-[7px] border border-white/15 bg-black/60">
                <div className="h-full" style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%`, background: `linear-gradient(90deg, ${hud.boss.color}88, ${hud.boss.color})`, boxShadow: `0 0 10px ${hud.boss.color}` }} />
              </div>
            </div>
          )}

          {/* виталы */}
          <div className="holo-panel absolute bottom-3 left-3 w-[300px] p-2.5">
            {[
              ['HP', hud.hp, hud.maxHp, '#ff2d55', Heart],
              ['MP', hud.mp, hud.maxMp, '#818cf8', Zap],
              ['ST', hud.sta, hud.maxSta, '#2dd4bf', Shield],
            ].map(([label, v, max, color, Icon]) => (
              <div key={label} className="mb-1 flex items-center gap-2">
                <Icon size={11} style={{ color }} />
                <span className="w-6 text-[9px] text-ghost">{label}</span>
                <div className="h-[7px] flex-1 bg-white/8">
                  <div className="h-full" style={{ width: `${Math.max(0, (v / max) * 100)}%`, background: color, boxShadow: `0 0 8px ${color}88`, transition: 'width .12s' }} />
                </div>
                <span className="w-[64px] text-right text-[10px] text-frost">{Math.ceil(v)}/{max}</span>
              </div>
            ))}
            <div className="mt-1 flex items-center justify-between text-[10px]">
              <span className="text-neon">◈ {hud.gold}</span>
              <span className="text-ghost">убийств: {hud.kills}</span>
              <span className="text-mint">+{hud.runXp} XP</span>
            </div>
          </div>

          {/* армия + скиллы */}
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-end gap-3">
            <div className="holo-panel p-2.5">
              <div className="mb-1.5 flex items-center gap-2 text-[9px] tracking-[0.25em] text-arcane">
                <Ghost size={11} /> АРМИЯ {hud.army.length}/{hud.armyCap}
                {hud.loadoutLeft > 0 && <span className="text-neon">[T] призвать: {hud.loadoutLeft}</span>}
              </div>
              <div className="flex gap-1.5">
                {Array.from({ length: hud.armyCap }).map((_, i) => {
                  const s = hud.army[i];
                  return (
                    <div key={i} className="w-[76px] border px-1.5 py-1" style={{ borderColor: s ? `${s.color}88` : 'rgba(255,255,255,.1)' }}>
                      {s ? (
                        <>
                          <div className="truncate text-[9px]" style={{ color: s.color }}>{s.name}</div>
                          <div className="mt-0.5 h-[3px] bg-white/10">
                            <div className="h-full" style={{ width: `${(s.hp / s.maxHp) * 100}%`, background: s.color }} />
                          </div>
                          <div className="text-[8px] text-ghost">{s.role === 'tank' ? 'ТАНК' : 'ДАМАГ'}</div>
                        </>
                      ) : <div className="py-1 text-center text-[10px] text-white/15">♟</div>}
                    </div>
                  );
                })}
              </div>
              <div className="mt-1 text-[9px] text-ghost">ПРИКАЗ: {hud.order === 'focus' ? 'ФОКУС' : hud.order === 'guard' ? 'ЗАЩИТА' : 'СВОБОДНАЯ ОХОТА'}</div>
            </div>
            <div className="holo-panel flex gap-2 p-2.5">
              {SKILLS.map((sk) => {
                const cd = hud.skillCd[sk.id];
                const ready = cd <= 0;
                return (
                  <div key={sk.id} className="relative w-[70px] border px-1.5 py-1 text-center" style={{ borderColor: ready ? 'rgba(0,240,255,.5)' : 'rgba(255,255,255,.1)' }} title={sk.desc}>
                    <div className="text-[9px] text-frost">{sk.name.split(' ')[1] || sk.name}</div>
                    <div className="text-[9px] text-neon">[{sk.key}]</div>
                    <div className="text-[8px] text-ghost">{sk.mp} MP</div>
                    {!ready && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-[13px] text-neon">
                        {cd.toFixed(1)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* подсказка E */}
          {hud.hintE && (
            <div className="absolute bottom-[110px] left-1/2 -translate-x-1/2 animate-pulse text-[12px] tracking-[0.2em]" style={{ color: hud.hintE.boss ? '#ffb020' : '#c4b5fd', textShadow: '0 0 10px currentColor' }}>
              [E] {hud.hintE.boss ? `ВОССТАНЬ: ${hud.hintE.name} → В КОЛЛЕКЦИЮ` : 'ВОССТАТЬ'}
            </div>
          )}

          {/* подсказки клавиш */}
          {!hintHidden && (
            <div className="holo-panel absolute bottom-3 right-3 p-2.5 text-right text-[9px] leading-[1.7] text-ghost">
              <b className="text-frost">ЛКМ</b> дуга · <b className="text-frost">ПКМ</b> прямой · <b className="text-frost">Space</b> уклон · <b className="text-frost">Q</b> парирование<br />
              <b className="text-frost">Shift/C</b> скиллы · <b className="text-frost">E/T</b> тени · <b className="text-frost">F/R</b> приказы<br />
              <b className="text-frost">Tab</b> статус · <b className="text-frost">Esc/P</b> пауза · <b className="text-frost">H</b> скрыть · <b className="text-frost">M</b> звук
            </div>
          )}

          {/* баннер волны */}
          <AnimatePresence>
            {banner && (
              <motion.div
                key={banner.id}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute left-1/2 top-[36%] -translate-x-1/2 text-center"
              >
                <div className="font-display text-3xl font-black uppercase tracking-[0.3em] text-frost" style={{ textShadow: '0 0 24px #00f0ff' }}>{banner.txt}</div>
                {banner.sub && <div className="mt-1 text-[11px] tracking-[0.3em] text-neon">{banner.sub}</div>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* пауза */}
      {paused && !statusOpen && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#030610]/85 backdrop-blur-sm">
          <Panel className="p-8 text-center">
            <Pause size={26} className="mx-auto text-neon" />
            <div className="mt-3 font-display text-xl font-bold uppercase tracking-[0.3em] text-frost">Пауза</div>
            <div className="mt-1 font-mono text-[10px] tracking-[0.25em] text-ghost">ESC — ПРОДОЛЖИТЬ ОХОТУ</div>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="mt-5 border border-neon bg-neon/10 px-6 py-2 font-display text-[12px] font-bold uppercase tracking-[0.2em] text-neon hover:bg-neon/25"
            >
              Продолжить
            </button>
          </Panel>
        </div>
      )}

      {/* окно статуса */}
      {statusOpen && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#030610]/85 backdrop-blur-sm">
          <Panel className="max-h-[90%] w-[min(560px,94%)] overflow-y-auto p-6">
            <div className="text-center font-display text-[15px] font-bold uppercase tracking-[0.3em] text-neon" style={{ textShadow: '0 0 14px #00f0ff' }}>
              [Система] Окно статуса
            </div>
            <div className="mt-1 text-center font-mono text-[11px] text-neon">
              {state.statPoints > 0 ? `Свободные очки: ${state.statPoints}` : 'Свободных очков нет — получай XP в Системе'}
            </div>
            <div className="mt-4 space-y-1">
              {STAT_META.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-3 border-b border-neon/10 py-1.5">
                  <span className="w-[110px] text-[12px] text-frost">{label}</span>
                  <span className="w-8 text-center font-mono text-[15px] text-neon">{profile.stats[key]}</span>
                  <span className="flex-1 font-mono text-[10px] text-ghost">
                    {key === 'str' && '+HP, +3% урона за очко'}
                    {key === 'agi' && '+скорость атаки, +крит, +скорость бега'}
                    {key === 'int' && '+MP, +3% урона теней, лимит армии 15/25'}
                    {key === 'wil' && '+стамина, +окно парирования, +реген'}
                  </span>
                  <button
                    type="button"
                    disabled={state.statPoints <= 0 || profile.stats[key] >= STAT_CAP}
                    onClick={() => dispatch({ type: 'ALLOCATE_STAT', key })}
                    className="border border-neon/50 px-2.5 font-mono text-[14px] text-neon disabled:opacity-25"
                  >
                    +
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-[11px] text-ghost">
              <span>Урон: <b className="text-frost">×{profile.dmgMul.toFixed(2)}</b></span>
              <span>Скорость атаки: <b className="text-frost">×{profile.atkSpd.toFixed(2)}</b></span>
              <span>Крит: <b className="text-frost">{(profile.critCh * 100).toFixed(1)}% / ×{profile.critDm.toFixed(2)}</b></span>
              <span>Парирование: <b className="text-frost">{Math.round(profile.parryWin * 1000)} мс</b></span>
              <span>Урон теней: <b className="text-frost">×{profile.shadowMul.toFixed(2)}</b></span>
              <span>Лимит армии: <b className="text-arcane">{profile.armyCap}</b></span>
            </div>
            <div className="mt-4">
              <div className="mb-1 font-mono text-[10px] tracking-[0.25em] text-arcane">ТИТУЛЫ</div>
              <div className="flex flex-wrap gap-1.5">
                {TITLES.filter((t) => (state.unlockedTitles || []).includes(t.id)).map((t) => (
                  <span key={t.id} className="border border-arcane/40 px-2 py-0.5 font-mono text-[10px] text-arcane" title={t.condition}>{t.name}</span>
                ))}
                {(hud?.titles || []).map((t) => (
                  <span key={t} className="border border-neon/40 px-2 py-0.5 font-mono text-[10px] text-neon">{t} · забег</span>
                ))}
                {!(state.unlockedTitles || []).length && !(hud?.titles || []).length && (
                  <span className="font-mono text-[10px] text-ghost">Пока нет</span>
                )}
              </div>
            </div>
            <p className="mt-3 font-mono text-[10px] text-ghost">Изменения характеристик вступят в силу в следующем забеге.</p>
            <button
              type="button"
              onClick={() => setStatusOpen(false)}
              className="mx-auto mt-4 block border border-neon bg-neon/10 px-6 py-2 font-display text-[12px] font-bold uppercase tracking-[0.2em] text-neon hover:bg-neon/25"
            >
              Закрыть [Tab]
            </button>
          </Panel>
        </div>
      )}
    </div>
  );
}
