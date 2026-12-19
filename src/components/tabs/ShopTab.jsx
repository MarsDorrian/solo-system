import { motion } from 'framer-motion';
import { Store, Gem, FlaskConical, ScrollText, Shield, Sparkles, Check, Lock, Zap, Palette } from 'lucide-react';
import { Panel, SectionTitle, Chip } from '../ui';
import { SHOP_ITEMS, AURAS } from '../../game/shop';
import { purchaseSound, unlockSound, ding } from '../../game/sound';

const ICONS = { FlaskConical, ScrollText, Shield };

export default function ShopTab({ state, dispatch, notify }) {
  const shards = state.shards || 0;
  const buffs = state.buffs || { xpScroll: 0, streakShield: false };

  const buy = (item) => {
    if (shards < item.cost) return;
    dispatch({ type: 'BUY_ITEM', id: item.id });
    purchaseSound();
    notify(`Магазин Системы: приобретён «${item.name}» за ${item.cost} осколков. Предмет в инвентаре.`, 'success', { silent: true });
  };

  const use = (item) => {
    if ((state.items?.[item.id] || 0) < 1) return;
    if (item.id === 'streak-shield' && buffs.streakShield) return;
    dispatch({ type: 'USE_ITEM', id: item.id });
    ding();
    const effect = item.id === 'mana-potion' ? '+30 MP' : item.id === 'xp-scroll' ? '×2 XP на 3 квеста' : 'серия под защитой';
    notify(`Предмет активирован: «${item.name}». Эффект: ${effect}.`, 'rare', { silent: true });
  };

  const buyAura = (aura) => {
    if (shards < aura.cost || state.ownedAuras.includes(aura.id)) return;
    dispatch({ type: 'BUY_AURA', id: aura.id });
    purchaseSound();
    notify(`Аура «${aura.name}» разблокирована и экипирована. Аватар Игрока преобразился.`, 'rare', { silent: true });
  };

  const equipAura = (aura) => {
    dispatch({ type: 'EQUIP_AURA', id: state.auraId === aura.id ? null : aura.id });
    unlockSound();
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        icon={Store}
        right={
          <Chip color="#b026ff" className="text-[12px]">
            <Gem size={12} /> {shards} ОСКОЛКОВ
          </Chip>
        }
      >
        Магазин Системы
      </SectionTitle>

      <Panel tone="arcane" className="flex flex-wrap items-center gap-x-6 gap-y-2 p-3.5">
        <p className="font-mono text-[11px] leading-relaxed text-frost/80">
          <span className="font-bold text-arcane">ОСКОЛКИ МАНЫ</span> — валюта Системы.
          Начисляются за квесты <span className="text-neon">+1</span>, идеальный день <span className="text-vital">+3</span>,
          уровень <span className="text-gold">+2</span>, веху серии <span className="text-gold">+5</span> и недельные испытания.
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          {buffs.xpScroll > 0 && <Chip color="#ffb020"><ScrollText size={11} /> ×2 XP · осталось {buffs.xpScroll}</Chip>}
          {buffs.streakShield && <Chip color="#00ff9d"><Shield size={11} /> ЩИТ СЕРИИ АКТИВЕН</Chip>}
        </div>
      </Panel>

      {/* Расходники */}
      <div className="grid gap-3 md:grid-cols-3">
        {SHOP_ITEMS.map((item) => {
          const Icon = ICONS[item.icon] || Sparkles;
          const owned = state.items?.[item.id] || 0;
          const affordable = shards >= item.cost;
          const shieldActive = item.id === 'streak-shield' && buffs.streakShield;
          return (
            <motion.div key={item.id} layout whileHover={{ y: -3 }}>
              <Panel className="holo-hover flex h-full flex-col p-4" style={{ borderColor: `${item.color}44` }}>
                <div className="flex items-start gap-3">
                  <div
                    className="hex-clip flex h-12 w-11 shrink-0 items-center justify-center"
                    style={{ background: `${item.color}1f`, color: item.color, border: `1px solid ${item.color}66`, filter: `drop-shadow(0 0 8px ${item.color}66)` }}
                  >
                    <Icon size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-[15px] font-bold uppercase tracking-wide" style={{ color: item.color, textShadow: `0 0 10px ${item.color}66` }}>
                      {item.name}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] tracking-wider text-gold">{item.effect}</div>
                  </div>
                </div>
                <p className="mt-3 flex-1 font-mono text-[10.5px] leading-relaxed text-ghost">{item.desc}</p>
                <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
                  <Chip color="#b026ff"><Gem size={11} /> {item.cost}</Chip>
                  <div className="flex items-center gap-1.5">
                    {owned > 0 && (
                      <button
                        type="button"
                        onClick={() => use(item)}
                        disabled={shieldActive}
                        className="border border-vital/50 bg-vital/10 px-2.5 py-1 font-mono text-[10px] tracking-widest text-vital transition-all hover:bg-vital/20 disabled:opacity-40"
                        title={shieldActive ? 'Щит уже активен' : 'Использовать предмет'}
                      >
                        {shieldActive ? 'АКТИВЕН' : `ИСПОЛЬЗОВАТЬ · ${owned}`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => buy(item)}
                      disabled={!affordable}
                      className="border px-2.5 py-1 font-mono text-[10px] tracking-widest transition-all disabled:opacity-40"
                      style={{ borderColor: `${item.color}66`, color: item.color, background: affordable ? `${item.color}14` : 'transparent' }}
                    >
                      КУПИТЬ
                    </button>
                  </div>
                </div>
              </Panel>
            </motion.div>
          );
        })}
      </div>

      {/* Ауры */}
      <div>
        <SectionTitle icon={Palette} tone="text-arcane" right={<Chip color="#7a8aa0">КОСМЕТИКА · БЕЗ БОНУСОВ</Chip>}>
          Ауры аватара
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {AURAS.map((aura) => {
            const owned = state.ownedAuras.includes(aura.id);
            const active = state.auraId === aura.id;
            const affordable = shards >= aura.cost;
            return (
              <motion.div key={aura.id} whileHover={owned ? { y: -2 } : {}}>
                <Panel
                  className={`flex h-full flex-col p-4 ${owned ? 'holo-hover' : 'opacity-70'}`}
                  style={active ? { borderColor: `${aura.color}99`, boxShadow: `inset 0 0 30px ${aura.color}14, 0 0 26px ${aura.color}44` } : undefined}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-11 w-11 shrink-0">
                      <div className="spin-slow absolute inset-0 rounded-full border border-dashed" style={{ borderColor: `${aura.color}66` }} />
                      <div
                        className="absolute inset-1.5 rounded-full"
                        style={{ background: `radial-gradient(circle, ${aura.color}66, transparent 70%)`, boxShadow: owned ? `0 0 14px ${aura.color}88` : 'none' }}
                      />
                      {!owned && <Lock size={13} className="absolute inset-0 m-auto text-ghost" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-[14px] font-bold uppercase tracking-wide" style={{ color: owned ? aura.color : '#6b7a94' }}>
                        {aura.name}
                      </div>
                      <div className="font-mono text-[9px] tracking-widest text-ghost">
                        {active ? 'ЭКИПИРОВАНА' : owned ? 'В КОЛЛЕКЦИИ' : 'ЗАБЛОКИРОВАНА'}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
                    {owned ? (
                      <>
                        <Chip color={aura.color}>{active ? 'АКТИВНА' : 'ГОТОВА'}</Chip>
                        <button
                          type="button"
                          onClick={() => equipAura(aura)}
                          className="border px-2.5 py-1 font-mono text-[10px] tracking-widest transition-all hover:bg-white/5"
                          style={{ borderColor: `${aura.color}66`, color: aura.color }}
                        >
                          {active ? 'СНЯТЬ' : 'НАДЕТЬ'}
                        </button>
                      </>
                    ) : (
                      <>
                        <Chip color="#b026ff"><Gem size={11} /> {aura.cost}</Chip>
                        <button
                          type="button"
                          onClick={() => buyAura(aura)}
                          disabled={!affordable}
                          className="border border-arcane/50 bg-arcane/10 px-2.5 py-1 font-mono text-[10px] tracking-widest text-arcane transition-all hover:bg-arcane/20 disabled:opacity-40"
                        >
                          КУПИТЬ
                        </button>
                      </>
                    )}
                  </div>
                </Panel>
              </motion.div>
            );
          })}
        </div>
        <p className="mt-3 flex items-center gap-2 font-mono text-[10px] text-ghost">
          <Zap size={12} className="text-gold" />
          Аура меняет цвет свечения аватара в профиле. Множитель опыта зависит только от титула.
        </p>
      </div>
    </div>
  );
}
