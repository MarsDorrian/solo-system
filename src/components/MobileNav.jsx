import { motion } from 'framer-motion';

/** Нижняя навигация на телефонах — быстрый доступ к разделам. */
export default function MobileNav({ tabs, tab, setTab, doneToday, totalToday }) {
  const pct = totalToday ? doneToday / totalToday : 0;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-neon/20 bg-abyss/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
      aria-label="Основная навигация"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon/50 to-transparent" />
      <div className="relative mx-auto flex max-w-lg items-stretch justify-around px-1 py-1.5">
        {tabs.map(({ id, short: shortLabel, icon: Icon }) => {
          const active = tab === id;
          const short = shortLabel
            || (id === 'daily' ? 'День' : id === 'main' ? 'Квест' : id === 'inventory' ? 'Лут' : id === 'calendar' ? 'Дни' : 'Стат');
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`relative flex flex-1 flex-col items-center gap-0.5 px-1 py-1.5 font-mono text-[9px] tracking-wide transition-colors ${active ? 'text-neon' : 'text-ghost'}`}
            >
              {active && (
                <motion.div
                  layoutId="mobile-tab-glow"
                  className="absolute inset-1 rounded bg-neon/10"
                  style={{ boxShadow: '0 0 20px rgba(0,240,255,0.15)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative">
                <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                {id === 'daily' && totalToday > 0 && doneToday < totalToday && (
                  <span className="absolute -right-2 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-neon px-0.5 text-[8px] font-bold text-black">
                    {totalToday - doneToday}
                  </span>
                )}
              </span>
              <span className="relative truncate">{short}</span>
            </button>
          );
        })}
      </div>
      {totalToday > 0 && (
        <div className="h-0.5 bg-white/5">
          <motion.div
            className="h-full bg-gradient-to-r from-neon via-vital to-neon"
            animate={{ width: `${pct * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 22 }}
          />
        </div>
      )}
    </nav>
  );
}