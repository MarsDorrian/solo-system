import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Brain, Flame, Zap, Shield, Wind, BookOpen, Pencil, Check, Lock, Plus, RotateCcw, Gem, ScrollText } from 'lucide-react';
import { Panel, StatBar, Chip } from './ui';
import { rankForLevel, equippedTitle, TITLES, STAT_META, playerStats, statBonus, STAT_CAP } from '../game/constants';
import { auraColor } from '../game/shop';

/** Силуэт охотника в капюшоне со светящимися глазами. */
function HunterAvatar({ aura }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <defs>
        <linearGradient id="cloak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#131a2c" />
          <stop offset="1" stopColor="#05060c" />
        </linearGradient>
        <filter id="eyeGlow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <path d="M50 10 C31 10 22 28 22 45 L22 63 C22 70 28 76 36 78 L30 92 L70 92 L64 78 C72 76 78 70 78 63 L78 45 C78 28 69 10 50 10 Z" fill="url(#cloak)" stroke={aura} strokeOpacity="0.5" strokeWidth="1.2" />
      <path d="M50 20 C38 20 31 32 31 45 L31 56 C36 62 44 65 50 65 C56 65 64 62 69 56 L69 45 C69 32 62 20 50 20 Z" fill="#04050a" />
      <g filter="url(#eyeGlow)" fill={aura}>
        <path d="M36 47 L46 44.5 L46 49 L36 50.5 Z" />
        <path d="M64 47 L54 44.5 L54 49 L64 50.5 Z" />
      </g>
      <path d="M36 78 L64 78 L70 92 L30 92 Z" fill="#0a0f1c" stroke={aura} strokeOpacity="0.25" strokeWidth="1" />
    </svg>
  );
}

export default function Sidebar({ state, derived, dispatch }) {
  const { level, xp, need, hp, hpMax } = derived;
  const rank = rankForLevel(level);
  const title = equippedTitle(state);
  const aura = auraColor(state) || title?.aura || rank.color;
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(state.name);

  const nextTitle = TITLES.find((t) => !state.unlockedTitles.includes(t.id));
  const stats = playerStats(state);
  const statTotal = STAT_META.reduce((sum, s) => sum + (Number(stats[s.key]) || 0), 0);
  const bonus = statBonus(stats);
  const icons = { str: Zap, agi: Wind, int: BookOpen, wil: Shield };
  const flavor = STAT_META.map((s) => ({ key: s.key, icon: icons[s.key], label: s.label, value: stats[s.key] }));

  const commitName = () => {
    dispatch({ type: 'SET_NAME', name: nameDraft });
    setEditing(false);
  };

  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-[300px]">
      <Panel className="holo-flicker p-5">
        {/* Аватар с аурой титула */}
        <div className="relative mx-auto mb-4 h-36 w-36">
          <motion.div
            className="absolute inset-0 rounded-full"
            animate={{ boxShadow: [`0 0 26px ${aura}44`, `0 0 52px ${aura}88`, `0 0 26px ${aura}44`] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="spin-slow absolute -inset-2 rounded-full border border-dashed" style={{ borderColor: `${aura}55` }} />
          <div className="spin-slower absolute -inset-4 rounded-full border border-dotted opacity-40" style={{ borderColor: `${aura}44` }} />
          <div className="hex-clip absolute inset-0 bg-black/70 p-2" style={{ boxShadow: `inset 0 0 30px ${aura}22` }}>
            <HunterAvatar aura={aura} />
          </div>
          {/* Бейдж ранга */}
          <div className="absolute -bottom-2 -right-2">
            <div
              className="hex-clip flex h-12 w-11 items-center justify-center font-display text-2xl font-bold"
              style={{ background: `linear-gradient(160deg, ${rank.color}33, #050508)`, color: rank.color, textShadow: `0 0 14px ${rank.color}`, border: `1px solid ${rank.color}` }}
            >
              {rank.rank}
            </div>
          </div>
        </div>

        {/* Имя и титул */}
        <div className="text-center">
          <div className="font-mono text-[10px] tracking-[0.4em] text-ghost">ИГРОК</div>
          {editing ? (
            <div className="mt-1 flex items-center justify-center gap-2">
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && commitName()}
                className="w-36 border border-neon/40 bg-black/60 px-2 py-1 text-center font-display text-lg font-semibold text-frost"
                maxLength={20}
              />
              <button onClick={commitName} className="text-vital"><Check size={16} /></button>
            </div>
          ) : (
            <button
              onClick={() => { setNameDraft(state.name); setEditing(true); }}
              className="group mt-0.5 inline-flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wider text-frost"
              title="Изменить имя"
            >
              {state.name}
              <Pencil size={12} className="text-ghost opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          )}
          <div className="mt-1 font-mono text-[11px]" style={{ color: aura, textShadow: `0 0 10px ${aura}88` }}>
            {title ? `Титул: «${title.name}»` : 'Титул не надет'}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <Chip color={rank.color}>РАНГ {rank.rank} · {rank.label}</Chip>
            {title && title.mult > 1 && <Chip color="#ffb020">×{title.mult.toFixed(2)} EXP</Chip>}
            <Chip color="#b026ff"><Gem size={11} /> {state.shards || 0}</Chip>
          </div>
          {((state.buffs?.xpScroll || 0) > 0 || state.buffs?.streakShield) && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {(state.buffs?.xpScroll || 0) > 0 && (
                <span className="inline-flex items-center gap-1 border border-gold/40 bg-gold/10 px-1.5 py-px font-mono text-[9px] tracking-wider text-gold">
                  <ScrollText size={9} /> ×2 XP · {state.buffs.xpScroll}
                </span>
              )}
              {state.buffs?.streakShield && (
                <span className="inline-flex items-center gap-1 border border-vital/40 bg-vital/10 px-1.5 py-px font-mono text-[9px] tracking-wider text-vital">
                  <Shield size={9} /> ЩИТ СЕРИИ
                </span>
              )}
            </div>
          )}
        </div>

        {/* Уровень и опыт */}
        <div className="mt-5">
          <div className="mb-1 flex items-end justify-between">
            <span className="font-display text-sm font-bold uppercase tracking-[0.2em] text-frost">
              Уровень <span className="text-2xl text-neon glow-text">{level}</span>
            </span>
            <span className="font-mono text-[10px] text-ghost">{xp} / {need} EXP</span>
          </div>
          <div className="relative h-3 overflow-hidden rounded-sm border border-neon/25 bg-black/70">
            <motion.div
              className="relative h-full overflow-hidden bg-gradient-to-r from-neon/40 via-neon to-[#7df9ff]"
              style={{ boxShadow: '0 0 16px rgba(0,240,255,0.7)' }}
              animate={{ width: `${(xp / need) * 100}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 20 }}
            >
              <div className="bar-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            </motion.div>
          </div>
          <div className="mt-1 text-right font-mono text-[9px] tracking-widest text-ghost/70">
            ДО СЛЕДУЮЩЕГО УРОВНЯ: {need - xp} EXP
          </div>
        </div>

        {/* HP / MP */}
        <div className="mt-4 space-y-3">
          <StatBar label="HP · ЗДОРОВЬЕ / ПРИВЫЧКИ" value={hp} max={hpMax || 100} color="#00ff9d" icon={Heart} />
          <StatBar label="MP · ФОКУС / ЭНЕРГИЯ" value={state.mp} max={100} color="#4d7cff" icon={Brain} />
        </div>

        {/* Характеристики */}
        <div className="mt-5 flex items-center justify-between">
          <span className="font-mono text-[9px] tracking-[0.22em] text-ghost">ХАРАКТЕРИСТИКИ</span>
          <span className={`font-mono text-[10px] ${state.statPoints > 0 ? 'text-gold' : 'text-ghost'}`}>
            свободно {state.statPoints || 0}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {flavor.map(({ icon: Icon, label, value, key }) => (
            <div key={label} className="relative border border-white/8 bg-black/40 px-1 py-2 text-center">
              <Icon size={12} className="mx-auto mb-1 text-neon/70" />
              <div className="font-mono text-sm font-bold text-frost">{value}</div>
              <div className="font-mono text-[8px] tracking-widest text-ghost">{label}</div>
              {state.statPoints > 0 && value < STAT_CAP && (
                <button
                  type="button"
                  title={`Вложить очко в ${label}`}
                  onClick={() => dispatch({ type: 'ALLOCATE_STAT', key })}
                  className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center border border-gold/50 bg-black text-gold hover:bg-gold/20"
                >
                  <Plus size={10} />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-center font-mono text-[9px] leading-relaxed tracking-wide text-ghost">
          Сумма {statTotal}. 1 очко за каждый уровень после 1-го.
          <span className="mt-0.5 block text-neon/70">
            HP +{bonus.hp} · EXP +{Math.round((bonus.xpRate - 1) * 100)}% · фокус +{bonus.focusFlat} · день +{bonus.dayMp} MP
          </span>
        </p>
        {statTotal > 20 && (
          <button
            type="button"
            onClick={() => dispatch({ type: 'RESET_STATS' })}
            className="mt-2 flex w-full items-center justify-center gap-1 font-mono text-[9px] tracking-widest text-ghost hover:text-gold"
          >
            <RotateCcw size={10} /> СБРОСИТЬ РАСПРЕДЕЛЕНИЕ
          </button>
        )}
      </Panel>

      {/* Серия */}
      <Panel className="p-4" tone={state.streak >= 7 ? 'arcane' : 'neon'}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <motion.div
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              className="text-gold"
              style={{ filter: 'drop-shadow(0 0 8px rgba(255,176,32,0.8))' }}
            >
              <Flame size={22} />
            </motion.div>
            <div>
              <div className="font-display text-sm font-bold uppercase tracking-widest text-frost">Серия</div>
              <div className="font-mono text-[10px] text-ghost">рекорд: {state.bestStreak} дн.</div>
            </div>
          </div>
          <div className="font-display text-3xl font-bold text-gold" style={{ textShadow: '0 0 16px rgba(255,176,32,0.6)' }}>
            {state.streak}<span className="ml-1 text-xs text-ghost">дн.</span>
          </div>
        </div>
        {nextTitle && (
          <div className="mt-3 flex items-start gap-2 border-t border-white/5 pt-3 font-mono text-[10px] leading-relaxed text-ghost">
            <Lock size={11} className="mt-0.5 shrink-0 text-arcane" />
            <span>Следующий титул «{nextTitle.name}»: {nextTitle.condition}</span>
          </div>
        )}
      </Panel>
    </aside>
  );
}
