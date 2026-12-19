import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Swords, ScrollText, Backpack, BarChart3, Volume2, VolumeX, FlaskConical, Download, Upload, Settings, Keyboard } from 'lucide-react';

const TAB_ICONS = { daily: Swords, main: ScrollText, inventory: Backpack, stats: BarChart3 };

function match(query, ...parts) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return parts.some((p) => String(p).toLowerCase().includes(q));
}

export default function CommandPalette({
  open,
  onClose,
  tabs,
  tab,
  setTab,
  soundOn,
  setSoundOn,
  demoPenalty,
  setDemoPenalty,
  state,
  onCompleteDaily,
  onExport,
  onImportClick,
  onOpenSettings,
  onOpenHelp,
}) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);

  const items = useMemo(() => {
    const list = [];
    tabs.forEach((t) => {
      if (match(q, t.label, t.id)) {
        list.push({
          id: `tab-${t.id}`,
          label: t.label,
          hint: 'Перейти к разделу',
          icon: t.icon || TAB_ICONS[t.id] || Swords,
          run: () => setTab(t.id),
        });
      }
    });
    if (match(q, 'звук', 'sound')) {
      list.push({
        id: 'sound',
        label: soundOn ? 'Выключить звук' : 'Включить звук',
        hint: 'Аудио Системы',
        icon: soundOn ? VolumeX : Volume2,
        run: () => setSoundOn(!soundOn),
      });
    }
    if (match(q, 'штраф', 'демо', 'penalty')) {
      list.push({
        id: 'penalty',
        label: demoPenalty ? 'Выключить демо штрафной зоны' : 'Демо: штрафная зона',
        hint: 'Симуляция warning после 21:00',
        icon: FlaskConical,
        run: () => setDemoPenalty(!demoPenalty),
      });
    }
    if (match(q, 'экспорт', 'бэкап', 'export')) {
      list.push({
        id: 'export',
        label: 'Экспортировать сохранение',
        hint: 'JSON-файл на диск',
        icon: Download,
        run: onExport,
      });
    }
    if (match(q, 'импорт', 'import')) {
      list.push({
        id: 'import',
        label: 'Импортировать сохранение',
        hint: 'Восстановить из JSON',
        icon: Upload,
        run: onImportClick,
      });
    }
    if (match(q, 'настройки', 'settings', 'громкость', 'имя')) {
      list.push({
        id: 'settings',
        label: 'Настройки Системы',
        hint: 'Звук, частицы, штрафная зона, профиль',
        icon: Settings,
        run: onOpenSettings,
      });
    }
    if (match(q, 'клавиши', 'хоткеи', 'справка', 'help', 'shortcuts')) {
      list.push({
        id: 'help',
        label: 'Горячие клавиши',
        hint: 'Справка по управлению',
        icon: Keyboard,
        run: onOpenHelp,
      });
    }
  state.dailies
      .filter((d) => !d.done && match(q, d.text, 'квест', 'quest'))
      .slice(0, 6)
      .forEach((d) => {
        list.push({
          id: `quest-${d.id}`,
          label: `Выполнить: «${d.text}»`,
          hint: `+${d.xp} EXP`,
          icon: Swords,
          run: () => {
            setTab('daily');
            onCompleteDaily(d.id);
          },
        });
      });
    return list;
  }, [q, tabs, setTab, soundOn, setSoundOn, demoPenalty, setDemoPenalty, state.dailies, onCompleteDaily, onExport, onImportClick, onOpenSettings, onOpenHelp]);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setIdx((i) => Math.min(i, Math.max(0, items.length - 1)));
  }, [items.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => (i + 1) % Math.max(1, items.length)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => (i - 1 + items.length) % Math.max(1, items.length)); }
      if (e.key === 'Enter' && items[idx]) {
        e.preventDefault();
        items[idx].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, idx, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[180] flex items-start justify-center bg-black/75 p-4 pt-[12vh] backdrop-blur-sm sm:pt-[15vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="holo-panel corners w-full max-w-lg overflow-hidden shadow-[0_0_60px_rgba(0,240,255,0.12)]"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-white/8 px-3 py-2.5">
              <Search size={16} className="shrink-0 text-neon" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Команда Системы — вкладки, квесты, звук…"
                className="min-w-0 flex-1 bg-transparent font-mono text-[12px] text-frost placeholder:text-ghost/50"
              />
              <kbd className="hidden rounded border border-white/15 px-1.5 py-0.5 font-mono text-[9px] text-ghost sm:inline">ESC</kbd>
            </div>
            <ul className="max-h-[min(50vh,360px)] overflow-y-auto p-1.5">
              {items.length === 0 && (
                <li className="px-3 py-6 text-center font-mono text-[11px] text-ghost">Ничего не найдено</li>
              )}
              {items.map((item, i) => {
                const Icon = item.icon;
                const active = i === idx;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setIdx(i)}
                      onClick={() => { item.run(); onClose(); }}
                      className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left transition-colors ${active ? 'bg-neon/12 text-frost' : 'text-frost/90 hover:bg-white/[0.04]'}`}
                    >
                      <Icon size={16} className={active ? 'text-neon' : 'text-ghost'} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-[13px] font-bold uppercase tracking-wide">{item.label}</div>
                        <div className="font-mono text-[9px] text-ghost">{item.hint}</div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-white/5 px-3 py-2 font-mono text-[9px] tracking-wider text-ghost">
              ↑↓ выбор · Enter выполнить · Ctrl+K закрыть · 1–9 вкладки · ? справка
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}