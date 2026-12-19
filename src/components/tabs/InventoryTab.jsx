import { motion } from 'framer-motion';
import { Backpack, Lock, Check, Sparkles, Swords, Flame, Shield, Target, Crosshair, Zap, TrendingUp, Trophy, Brain, Crown, ShoppingBag, CalendarCheck, Gem, Ghost, DoorOpen } from 'lucide-react';
import { Panel, SectionTitle, Chip } from '../ui';
import { TITLES, ACHIEVEMENTS, equippedTitle } from '../../game/constants';
import { unlockSound, undoSound } from '../../game/sound';

const ICONS = { Swords, Flame, Shield, Target, Crosshair, Zap, TrendingUp, Trophy, Brain, Crown, ShoppingBag, CalendarCheck, Gem, Ghost, DoorOpen };

export default function InventoryTab({ state, dispatch, notify }) {
  const equipped = equippedTitle(state);

  const equip = (t) => {
    dispatch({ type: 'EQUIP_TITLE', id: t.id });
    unlockSound();
    notify(`Титул экипирован: «${t.name}». Множитель опыта: ×${t.mult.toFixed(2)}. Аура активна.`, 'rare', { silent: true });
  };

  const unequip = () => {
    if (!equipped) return;
    const name = equipped.name;
    dispatch({ type: 'UNEQUIP_TITLE' });
    undoSound();
    notify(`Титул «${name}» снят. Множитель титула больше не действует.`, 'info', { silent: true });
  };

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle
          icon={Crown}
          right={equipped
            ? <Chip color={equipped.aura}>АКТИВЕН: ×{equipped.mult.toFixed(2)} EXP</Chip>
            : <Chip color="#7a8aa0">ТИТУЛ СНЯТ</Chip>}
        >
          Титулы
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {TITLES.map((t) => {
            const unlocked = state.unlockedTitles.includes(t.id);
            const active = state.titleId === t.id;
            return (
              <motion.div key={t.id} layout whileHover={unlocked ? { y: -3 } : {}}>
                <Panel
                  className={`relative h-full overflow-hidden p-4 ${unlocked ? 'holo-hover' : 'opacity-55'}`}
                  tone={t.rare ? 'arcane' : 'neon'}
                  style={active ? { borderColor: `${t.aura}99`, boxShadow: `inset 0 0 30px ${t.aura}14, 0 0 26px ${t.aura}44` } : undefined}
                >
                  {active && (
                    <motion.div
                      className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full"
                      style={{ background: `radial-gradient(circle, ${t.aura}33, transparent 70%)` }}
                      animate={{ scale: [1, 1.25, 1], opacity: [0.7, 1, 0.7] }}
                      transition={{ duration: 3, repeat: Infinity }}
                    />
                  )}
                  <div className="flex items-start gap-3">
                    <div className="relative h-10 w-10 shrink-0">
                      <div className="spin-slow absolute inset-0 rounded-full border border-dashed" style={{ borderColor: `${t.aura}66` }} />
                      <div className="absolute inset-1.5 rounded-full" style={{ background: `radial-gradient(circle, ${t.aura}66, transparent 70%)`, boxShadow: unlocked ? `0 0 14px ${t.aura}88` : 'none' }} />
                      {!unlocked && <Lock size={13} className="absolute inset-0 m-auto text-ghost" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-[15px] font-bold uppercase tracking-wide" style={{ color: unlocked ? t.aura : '#6b7a94', textShadow: unlocked ? `0 0 10px ${t.aura}66` : 'none' }}>
                        {t.name}
                      </div>
                      <div className="mt-1 font-mono text-[10px] leading-relaxed text-ghost">{t.condition}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
                    <Chip color={t.mult > 1 ? '#ffb020' : '#6b7a94'}>×{t.mult.toFixed(2)} EXP</Chip>
                    {active ? (
                      <button
                        type="button"
                        onClick={unequip}
                        className="border px-2.5 py-1 font-mono text-[10px] tracking-widest transition-all hover:bg-white/5"
                        style={{ borderColor: `${t.aura}66`, color: t.aura }}
                      >
                        <span className="inline-flex items-center gap-1"><Check size={12} /> СНЯТЬ</span>
                      </button>
                    ) : unlocked ? (
                      <button
                        onClick={() => equip(t)}
                        className="border px-2.5 py-1 font-mono text-[10px] tracking-widest transition-all hover:bg-white/5"
                        style={{ borderColor: `${t.aura}66`, color: t.aura }}
                      >
                        ЭКИПИРОВАТЬ
                      </button>
                    ) : (
                      <span className="flex items-center gap-1 font-mono text-[10px] tracking-widest text-ghost/70">
                        <Lock size={10} /> ЗАБЛОКИРОВАН
                      </span>
                    )}
                  </div>
                </Panel>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div>
        <SectionTitle
          icon={Backpack}
          right={<Chip color="#b026ff">{state.unlockedAchievements.length}/{ACHIEVEMENTS.length} ОТКРЫТО</Chip>}
        >
          Достижения
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {ACHIEVEMENTS.map((a) => {
            const unlocked = state.unlockedAchievements.includes(a.id);
            const Icon = ICONS[a.icon] || Sparkles;
            const color = a.rare ? '#b026ff' : '#00f0ff';
            return (
              <motion.div key={a.id} whileHover={unlocked ? { y: -2 } : {}}>
                <Panel className={`flex h-full items-center gap-3 p-3.5 ${unlocked ? '' : 'opacity-50'}`} tone={a.rare ? 'arcane' : 'neon'}>
                  <div
                    className="hex-clip flex h-11 w-10 shrink-0 items-center justify-center"
                    style={{
                      background: unlocked ? `${color}1f` : 'rgba(255,255,255,0.03)',
                      color: unlocked ? color : '#6b7a94',
                      border: `1px solid ${unlocked ? `${color}66` : 'rgba(255,255,255,0.08)'}`,
                      filter: unlocked ? `drop-shadow(0 0 8px ${color}66)` : 'none',
                    }}
                  >
                    {unlocked ? <Icon size={17} /> : <Lock size={15} />}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-display text-[14px] font-bold uppercase tracking-wide" style={{ color: unlocked ? color : '#6b7a94' }}>
                      {a.name}
                    </div>
                    <div className="font-mono text-[10px] leading-snug text-ghost">{a.desc}</div>
                    {a.rare && unlocked && <div className="mt-0.5 font-mono text-[9px] tracking-widest text-arcane">РЕДКОЕ</div>}
                  </div>
                </Panel>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
