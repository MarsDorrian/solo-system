import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, ScrollText, Backpack, BarChart3, CalendarDays, Skull, Code2, Crosshair, DoorOpen, Store } from 'lucide-react';
import { reducer, loadState, saveState, derive, exportSaveBlob, parseImportedSave } from './game/reducer';
import { todayStr, TITLES, ACHIEVEMENTS, rankForLevel, xpMultiplier, focusGain, perfectDayMp } from './game/constants';
import { setSoundEnabled, setMasterVolume, levelUpSound, unlockSound, notifySound, warnSound, ding } from './game/sound';
import { useReducedMotion } from './hooks/useReducedMotion';
import ParticleField from './components/ParticleField';
import Cursor from './components/Cursor';
import BootScreen from './components/BootScreen';
import Notifications from './components/Notifications';
import LevelUpOverlay from './components/LevelUpOverlay';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import CommandPalette from './components/CommandPalette';
import MobileNav from './components/MobileNav';
import SettingsModal from './components/SettingsModal';
import Onboarding from './components/Onboarding';
import ShortcutsHelp from './components/ShortcutsHelp';

const DailyTab = lazy(() => import('./components/tabs/DailyTab'));
const MainQuestTab = lazy(() => import('./components/tabs/MainQuestTab'));
const InventoryTab = lazy(() => import('./components/tabs/InventoryTab'));
const StatsTab = lazy(() => import('./components/tabs/StatsTab'));
const CalendarTab = lazy(() => import('./components/tabs/CalendarTab'));
const CodeTab = lazy(() => import('./components/tabs/CodeTab'));
const RiftTab = lazy(() => import('./components/tabs/RiftTab'));
const HuntTab = lazy(() => import('./components/hunt/HuntTab'));
const ShopTab = lazy(() => import('./components/tabs/ShopTab'));

function TabLoader() {
  return (
    <div className="flex min-h-[200px] items-center justify-center font-mono text-[11px] tracking-[0.3em] text-neon/80">
      ЗАГРУЗКА МОДУЛЯ...
    </div>
  );
}

const TABS = [
  { id: 'daily', label: 'Ежедневные Квесты', short: 'День', icon: Swords },
  { id: 'main', label: 'Главный Квест', short: 'Квест', icon: ScrollText },
  { id: 'inventory', label: 'Инвентарь и Титулы', short: 'Лут', icon: Backpack },
  { id: 'stats', label: 'Статистика', short: 'Стат', icon: BarChart3 },
  { id: 'calendar', label: 'Календарь', short: 'Дни', icon: CalendarDays },
  { id: 'code', label: 'Полигон', short: 'Код', icon: Code2 },
  { id: 'rift', label: 'Разлом', short: 'Бой', icon: Crosshair },
  { id: 'hunt', label: 'Врата', short: 'Врата', icon: DoorOpen },
  { id: 'shop', label: 'Магазин Системы', short: 'Лавка', icon: Store },
];

const NOTIF_COLORS = { info: '#00f0ff', success: '#00ff9d', rare: '#b026ff', warning: '#ff2d55' };
let notifSeq = 0;

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const derived = useMemo(() => derive(state), [state]);
  const mult = xpMultiplier(state);
  const dailyMult = mult * ((state.buffs?.xpScroll || 0) > 0 ? 2 : 1);
  const focusXp = focusGain(state);
  const dayMp = perfectDayMp(state);

  const settings = state.settings;
  const patchSettings = useCallback((patch) => dispatch({ type: 'UPDATE_SETTINGS', patch }), []);
  const soundOn = settings.soundOn;
  const setSoundOn = useCallback((v) => patchSettings({ soundOn: v }), [patchSettings]);
  const demoPenalty = settings.demoPenalty;
  const setDemoPenalty = useCallback((v) => patchSettings({ demoPenalty: v }), [patchSettings]);

  const [tab, setTab] = useState('daily');
  const [notifs, setNotifs] = useState([]);
  const [log, setLog] = useState([]);
  const [levelUp, setLevelUp] = useState(null);
  const closeLevelUp = useCallback(() => setLevelUp(null), []);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const [, setClockTick] = useState(0);
  const importRef = useRef(null);
  const reducedMotion = useReducedMotion() || settings.reduceMotion;

  // ── уведомления ──
  const notify = useCallback((text, type = 'info', opts = {}) => {
    const id = ++notifSeq;
    const entry = {
      id, text, type,
      time: new Date().toLocaleTimeString('ru-RU'),
      color: NOTIF_COLORS[type] || NOTIF_COLORS.info,
    };
    setNotifs((n) => [entry, ...n].slice(0, 4));
    setLog((l) => [entry, ...l].slice(0, 30));
    if (!opts.silent) {
      if (type === 'warning') warnSound();
      else if (type === 'rare') unlockSound();
      else notifySound();
    }
  }, []);
  const dismiss = useCallback((id) => setNotifs((n) => n.filter((x) => x.id !== id)), []);

  const completeDailyById = useCallback((id) => {
    const q = state.dailies.find((d) => d.id === id);
    if (!q || q.done) return;
    setTab('daily');
    const gain = Math.round(q.xp * dailyMult);
    dispatch({ type: 'COMPLETE_DAILY', id });
    ding();
    notify(`Ежедневный квест выполнен: «${q.text}». Награда: +${gain} Опыта.`, 'success', { silent: true });
  }, [state.dailies, dailyMult, notify]);

  const resetProfile = useCallback(() => {
    dispatch({ type: 'RESET' });
    notify('Профиль Игрока сброшен. Система начинает отсчёт заново.', 'warning');
  }, [notify]);

  const exportSaveFile = useCallback(() => {
    const blob = exportSaveBlob(state);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solo-system-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Бэкап профиля сохранён в файл.', 'success');
  }, [state, notify]);

  const onImportFile = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      parseImportedSave(raw);
      dispatch({ type: 'IMPORT_STATE', raw });
      notify('Профиль Игрока восстановлен из бэкапа.', 'rare');
    } catch {
      notify('Импорт не удался: проверьте формат JSON.', 'warning');
    }
    e.target.value = '';
  }, [notify, dispatch]);

  // ── персистентность ──
  useEffect(() => { saveState(state); }, [state]);
  useEffect(() => {
    setSoundEnabled(settings.soundOn);
    setMasterVolume(settings.volume);
  }, [settings.soundOn, settings.volume]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
    return () => document.documentElement.classList.remove('reduce-motion');
  }, [reducedMotion]);

  useEffect(() => {
    const rank = rankForLevel(derived.level);
    document.documentElement.style.setProperty('--accent', rank.color);
    document.documentElement.style.setProperty('--accent-soft', `${rank.color}29`);
  }, [derived.level]);

  useEffect(() => {
    const typing = (el) =>
      el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (typing(e.target) || paletteOpen || settingsOpen || helpOpen) return;
      if (e.key === '?') {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= TABS.length) setTab(TABS[n - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, settingsOpen, helpOpen]);

  // ── смена суток + пересчёт штрафной зоны ──
  useEffect(() => {
    const iv = setInterval(() => {
      dispatch({ type: 'ROLLOVER' });
      setClockTick((t) => t + 1);
    }, 15000);
    return () => clearInterval(iv);
  }, []);

  // ── приветствие ──
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const t = setTimeout(() => {
      notify(`Ежедневные квесты обновлены. Выполнено: ${derived.doneToday}/${derived.totalToday}. Срок — до полуночи.`, 'info');
    }, 2600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── LEVEL UP ──
  const prevLevel = useRef(derived.level);
  useEffect(() => {
    if (derived.level > prevLevel.current) {
      setLevelUp({ level: derived.level });
      levelUpSound();
      notify(`Уровень повышен: ${derived.level}. Все характеристики увеличены. Вы стали сильнее.`, 'rare', { silent: true });
    }
    prevLevel.current = derived.level;
  }, [derived.level, notify]);

  // ── новые титулы и достижения ──
  const prevUnlocks = useRef({ t: state.unlockedTitles, a: state.unlockedAchievements });
  useEffect(() => {
    const newT = state.unlockedTitles.filter((id) => !prevUnlocks.current.t.includes(id));
    const newA = state.unlockedAchievements.filter((id) => !prevUnlocks.current.a.includes(id));
    newT.forEach((id) => {
      const t = TITLES.find((x) => x.id === id);
      if (t) notify(`НОВЫЙ ТИТУЛ ПОЛУЧЕН: «${t.name}». Экипируйте его в Инвентаре — множитель ×${t.mult.toFixed(2)}.`, 'rare');
    });
    newA.forEach((id) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (a) notify(`Достижение разблокировано: «${a.name}» — ${a.desc}.`, a.rare ? 'rare' : 'success');
    });
    prevUnlocks.current = { t: state.unlockedTitles, a: state.unlockedAchievements };
  }, [state.unlockedTitles, state.unlockedAchievements, notify]);

  // ── серия засчитана ──
  const prevStreakDate = useRef(state.streakCountedDate);
  useEffect(() => {
    if (state.streakCountedDate && state.streakCountedDate !== prevStreakDate.current) {
      notify(`Все ежедневные квесты выполнены! Серия: ${state.streak} дн. Награда: +10 MP.`, 'success');
    }
    prevStreakDate.current = state.streakCountedDate;
  }, [state.streakCountedDate, state.streak, notify]);

  // ── смена дня ──
  const prevDate = useRef(state.lastDate);
  const prevStreak = useRef(state.streak);
  useEffect(() => {
    if (state.lastDate !== prevDate.current) {
      if (state.streak === 0 && prevStreak.current > 0) {
        notify('ШТРАФ: ежедневные квесты не были выполнены вчера. Серия сброшена. −30 MP.', 'warning');
      } else {
        notify('Новый день. Ежедневные квесты обновлены. Система ожидает.', 'info');
      }
      const sudden = state.dailies.find((d) => d.bonus);
      if (sudden) {
        notify(`СИСТЕМА выдала ВНЕЗАПНЫЙ КВЕСТ: «${sudden.text}». Награда удвоена. Исчезнет в полночь.`, 'rare');
      }
    }
    prevDate.current = state.lastDate;
    prevStreak.current = state.streak;
  }, [state.lastDate, state.streak, state.dailies, notify]);

  // ── щит серии поглотил штраф ──
  const prevShieldSaves = useRef(state.shieldSaves || 0);
  useEffect(() => {
    if ((state.shieldSaves || 0) > prevShieldSaves.current) {
      notify('ЩИТ СЕРИИ поглотил штраф за пропущенный день. Серия сохранена. Система довольна.', 'rare');
    }
    prevShieldSaves.current = state.shieldSaves || 0;
  }, [state.shieldSaves, notify]);

  // ── штрафная зона: после заданного часа при незавершённых квестах, либо демо-режим ──
  const incomplete = derived.totalToday - derived.doneToday;
  const penalty = demoPenalty || (new Date().getHours() >= settings.penaltyHour && incomplete > 0);
  const prevPenalty = useRef(penalty);
  useEffect(() => {
    if (penalty && !prevPenalty.current) {
      notify('ВНИМАНИЕ: приближается ШТРАФНАЯ ЗОНА. Завершите ежедневные квесты до полуночи, иначе последует наказание.', 'warning');
    } else if (!penalty && prevPenalty.current) {
      notify('Штрафная зона деактивирована. Угроза миновала.', 'success');
    }
    prevPenalty.current = penalty;
  }, [penalty, notify]);

  const tabMotion = reducedMotion
    ? { initial: false, animate: { opacity: 1 }, transition: { duration: 0 } }
    : {
        initial: false,
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.2 },
      };

  return (
    <div className={`scanlines relative min-h-screen ${penalty ? 'penalty-zone' : ''}`}>
      <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={onImportFile} />
      {settings.particles && <ParticleField penalty={penalty} reducedMotion={reducedMotion} />}
      <Cursor />
      <BootScreen />
      <Onboarding open={!state.onboarded} dispatch={dispatch} notify={notify} />
      <Notifications items={notifs} dismiss={dismiss} />
      <LevelUpOverlay data={levelUp} onClose={closeLevelUp} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        dispatch={dispatch}
        notify={notify}
        onExport={exportSaveFile}
        onImportClick={() => importRef.current?.click()}
        onReset={resetProfile}
      />
      <ShortcutsHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        tabs={TABS}
        tab={tab}
        setTab={setTab}
        soundOn={soundOn}
        setSoundOn={setSoundOn}
        demoPenalty={demoPenalty}
        setDemoPenalty={setDemoPenalty}
        state={state}
        onCompleteDaily={completeDailyById}
        onExport={exportSaveFile}
        onImportClick={() => importRef.current?.click()}
        onOpenSettings={openSettings}
        onOpenHelp={openHelp}
      />
      {penalty && <div className="penalty-tint danger-breathe" />}

      <div className="app-shell-pb relative z-10 flex min-h-screen flex-col lg:h-screen">
        <Header
          derived={derived}
          penalty={penalty}
          demoPenalty={demoPenalty}
          setDemoPenalty={setDemoPenalty}
          soundOn={soundOn}
          setSoundOn={setSoundOn}
          log={log}
          onOpenPalette={() => setPaletteOpen(true)}
          onGoDaily={() => setTab('daily')}
          onOpenSettings={openSettings}
        />

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-6 lg:flex-row">
          <div className="lg:sticky lg:top-0 lg:self-start">
            <Sidebar state={state} derived={derived} dispatch={dispatch} />
          </div>

          <main className="min-w-0 flex-1 pb-8">
            {/* Баннер штрафной зоны */}
            <AnimatePresence>
              {penalty && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="holo-panel holo-panel--danger danger-breathe mb-5 flex items-center gap-3 p-3.5">
                    <Skull size={18} className="shrink-0 text-danger" style={{ filter: 'drop-shadow(0 0 8px #ff2d55)' }} />
                    <div className="font-mono text-[11px] leading-relaxed">
                      <span className="font-bold tracking-[0.2em] text-danger">WARNING: ПРИБЛИЖАЕТСЯ ШТРАФНАЯ ЗОНА.</span>
                      <span className="ml-2 text-frost/75">
                        Не выполнено квестов: {incomplete}. После полуночи серия будет сброшена, MP −30.
                        {demoPenalty && <span className="ml-1 text-arcane">[ДЕМО-РЕЖИМ]</span>}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Вкладки */}
            <nav className="mb-6 flex flex-wrap gap-1 border-b border-white/8">
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    onClick={() => setTab(id)}
                    className={`relative flex items-center gap-2 px-3 py-2.5 font-display text-[13px] font-bold uppercase tracking-[0.14em] transition-colors sm:px-4 ${
                      active ? 'text-neon' : 'text-ghost hover:text-frost'
                    }`}
                  >
                    <Icon size={15} strokeWidth={2.2} />
                    <span className="hidden md:inline">{label}</span>
                    <span className="md:hidden">{label.split(' ')[0]}</span>
                    {active && (
                      <motion.div
                        layoutId="tab-underline"
                        className="absolute inset-x-0 -bottom-px h-[2px] bg-neon"
                        style={{ boxShadow: '0 0 12px #00f0ff, 0 0 24px rgba(0,240,255,0.5)' }}
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <motion.div key={tab} {...tabMotion}>
                <Suspense fallback={<TabLoader />}>
                  {tab === 'daily' && <DailyTab state={state} derived={derived} dispatch={dispatch} notify={notify} mult={dailyMult} focusXp={focusXp} dayMp={dayMp} />}
                  {tab === 'main' && <MainQuestTab state={state} dispatch={dispatch} notify={notify} mult={mult} />}
                  {tab === 'inventory' && <InventoryTab state={state} dispatch={dispatch} notify={notify} />}
                  {tab === 'calendar' && <CalendarTab state={state} derived={derived} dispatch={dispatch} notify={notify} />}
                  {tab === 'code' && <CodeTab state={state} dispatch={dispatch} notify={notify} />}
                  {tab === 'rift' && <RiftTab state={state} dispatch={dispatch} notify={notify} />}
                  {tab === 'hunt' && <HuntTab state={state} dispatch={dispatch} notify={notify} />}
                  {tab === 'shop' && <ShopTab state={state} dispatch={dispatch} notify={notify} />}
                  {tab === 'stats' && (
                    <StatsTab
                      state={state}
                      derived={derived}
                      dispatch={dispatch}
                      notify={notify}
                      onExport={exportSaveFile}
                      onImport={() => importRef.current?.click()}
                    />
                  )}
                </Suspense>
            </motion.div>
          </main>
        </div>
        <MobileNav tabs={TABS} tab={tab} setTab={setTab} doneToday={derived.doneToday} totalToday={derived.totalToday} />
      </div>
    </div>
  );
}
