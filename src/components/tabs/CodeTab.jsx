import { useEffect, useMemo, useRef, useState } from 'react';
import { Code2, Play, RotateCcw, Check, Swords } from 'lucide-react';
import RaidGame from './RaidGame';
import { Panel, SectionTitle, Chip } from '../ui';
import { HunterModel, ShadeModel, CrystalModel, GateModel, SlashArc, AshBurst } from '../arena/models';
import { MISSIONS, courseChapters } from '../../game/missions';
import { runMission } from '../../game/runMission';
import { xpGain } from '../../game/constants';
import { ding } from '../../game/sound';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const DRAFT_KEY = 'solo-code-drafts';
const STEP_MS = 420;

const FACE = { up: -90, right: 0, down: 90, left: 180 };
const FACE_LABEL = { up: 'ВВЕРХ', right: 'ВПРАВО', down: 'ВНИЗ', left: 'ВЛЕВО' };

function loadDrafts() {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function saveDraft(id, code) {
  const all = loadDrafts();
  all[id] = code;
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(all)); } catch { /* noop */ }
}

function clearDraft(id) {
  const all = loadDrafts();
  delete all[id];
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(all)); } catch { /* noop */ }
}

function boardOf(mission, frame) {
  if (frame) {
    return {
      hero: frame.hero,
      enemies: frame.enemies || [],
      coins: frame.coins || [],
      doors: frame.doors || [],
      runes: frame.runes || [],
      say: frame.say,
    };
  }
  return {
    hero: mission.hero,
    enemies: (mission.enemies || []).map((e) => ({ ...e, hp: e.hp || 1 })),
    coins: mission.coins || [],
    doors: (mission.doors || []).map((d) => ({ ...d, open: false })),
    runes: (mission.runes || []).map((r) => ({ ...r, solved: false })),
    say: null,
  };
}

export default function CodeTab({ state, dispatch, notify }) {
  const reduced = useReducedMotion();
  const cleared = state.clearedMissions || [];
  const chapters = useMemo(() => courseChapters(), []);
  const [chapterId, setChapterId] = useState(MISSIONS[0].chapter);
  const [missionId, setMissionId] = useState(MISSIONS[0].id);
  const mission = MISSIONS.find((m) => m.id === missionId) || MISSIONS[0];
  const [code, setCode] = useState(() => loadDrafts()[MISSIONS[0].id] ?? MISSIONS[0].starter);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [frames, setFrames] = useState([]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [report, setReport] = useState(null);
  const [hintOn, setHintOn] = useState(false);
  const [mode, setMode] = useState('course');
  const runSeq = useRef(0);
  const editorRef = useRef(null);
  const gutterRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const wallSet = useMemo(
    () => new Set(mission.walls.map(([x, y]) => `${x},${y}`)),
    [mission],
  );

  const frame = frames[frameIndex];
  const board = boardOf(mission, frame);
  const reward = xpGain(state, mission.xp);
  const done = cleared.includes(mission.id);

  const pick = (id) => {
    if (id === mission.id) return;
    const next = MISSIONS.find((m) => m.id === id);
    if (!next) return;
    setChapterId(next.chapter);
    setMissionId(id);
    setCode(loadDrafts()[id] ?? next.starter);
    setFrames([]);
    setFrameIndex(0);
    setPlaying(false);
    setReport(null);
    setHintOn(false);
    runSeq.current += 1;
  };

  const onCode = (value) => {
    setCode(value);
    saveDraft(mission.id, value);
  };

  const resetCode = () => {
    clearDraft(mission.id);
    setCode(mission.starter);
    setFrames([]);
    setFrameIndex(0);
    setPlaying(false);
    setReport(null);
  };

  const finishRun = (seq, result) => {
    if (seq !== runSeq.current) return;
    setPlaying(false);
    if (!result?.victory) return;
    const already = (stateRef.current.clearedMissions || []).includes(mission.id);
    if (already) return;
    dispatch({ type: 'CLAIM_MISSION', id: mission.id });
    ding();
    notify(`Миссия «${mission.title}» зачтена. +${xpGain(stateRef.current, mission.xp)} Опыта.`, 'success', { silent: true });
  };

  useEffect(() => {
    if (!playing) return undefined;
    const seq = runSeq.current;
    if (reduced || frameIndex >= frames.length - 1) {
      finishRun(seq, report);
      return undefined;
    }
    const timer = setTimeout(() => setFrameIndex((i) => i + 1), STEP_MS);
    return () => clearTimeout(timer);
    // finishRun читает актуальные refs; кадры крутятся, пока playing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, frameIndex, frames.length, reduced]);

  const execute = async () => {
    if (busy || playing) return;
    const seq = ++runSeq.current;
    setBusy(true);
    setReport(null);
    setPlaying(false);
    const result = await runMission(mission, code);
    if (seq !== runSeq.current) return;
    setBusy(false);
    const nextFrames = result.frames?.length ? result.frames : [];
    setFrames(nextFrames);
    setFrameIndex(0);
    setReport(result);
    if (nextFrames.length > 1) setPlaying(true);
    else finishRun(seq, result);
  };

  const insertAtCursor = (snippet) => {
    const el = editorRef.current;
    const start = el ? el.selectionStart : code.length;
    const end = el ? el.selectionEnd : code.length;
    const chunk = snippet.endsWith('\n') ? snippet : `${snippet}\n`;
    const next = `${code.slice(0, start)}${chunk}${code.slice(end)}`;
    onCode(next);
    requestAnimationFrame(() => {
      if (!el) return;
      const pos = start + chunk.length;
      el.focus();
      el.selectionStart = pos;
      el.selectionEnd = pos;
    });
  };

  const onKeyDown = (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const el = event.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      onCode(next);
      requestAnimationFrame(() => {
        el.selectionStart = start + 2;
        el.selectionEnd = start + 2;
      });
    } else if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      execute();
    }
  };

  const prev = frameIndex > 0 ? frames[frameIndex - 1] : null;
  const fadingEnemies = prev
    ? prev.enemies.filter((e) => !board.enemies.some((n) => n.x === e.x && n.y === e.y))
    : [];
  const fadingCoins = prev
    ? prev.coins.filter((c) => !board.coins.some((n) => n.x === c.x && n.y === c.y))
    : [];
  const stepping = playing && frame?.action === 'move';
  const attacking = frame?.action === 'attack';
  const { w, h } = mission.grid;
  const lines = code.split('\n');

  const cells = [];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const id = `${x},${y}`;
      const isWall = wallSet.has(id);
      const isExit = mission.exit.x === x && mission.exit.y === y;
      const enemy = (board.enemies || []).find((e) => e.x === x && e.y === y);
      const coin = (board.coins || []).some((c) => c.x === x && c.y === y);
      const door = (board.doors || []).find((d) => d.x === x && d.y === y);
      const rune = (board.runes || []).find((r) => r.x === x && r.y === y);
      const plate = (mission.plates || []).some((p) => p.x === x && p.y === y);
      const ash = fadingEnemies.some((e) => e.x === x && e.y === y);
      const spark = fadingCoins.some((c) => c.x === x && c.y === y);
      const seed = (x * 17 + y * 31) % 5;
      const floor = (x + y) % 2 === 0 ? '#10192c' : '#0c1526';
      cells.push(
        <div
          key={id}
          className="relative flex aspect-square items-center justify-center"
          style={{ background: isWall ? '#121826' : floor }}
        >
          {isWall ? (
            <div
              className="absolute inset-[3px] rounded-[2px]"
              style={{
                background: `linear-gradient(155deg, #33425e 0%, #1a2438 ${36 + seed * 8}%, #0e1422 100%)`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -3px 0 rgba(0,0,0,0.45)',
              }}
            >
              {seed % 2 === 0 && <div className="absolute left-[18%] top-1/2 h-px w-[55%] bg-white/15" />}
              {seed === 3 && <div className="absolute left-1/2 top-[20%] h-[46%] w-px bg-black/40" />}
            </div>
          ) : (
            <>
              <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 0 1px rgba(0,240,255,0.16)' }} />
              {plate && (
                <div className="absolute inset-[28%] rounded-full border border-gold/80 bg-gold/20" />
              )}
              {door && !door.open && (
                <div className="absolute inset-[8%] border-2 border-danger/80 bg-danger/20" style={{ boxShadow: 'inset 0 0 8px rgba(255,45,85,0.45)' }} />
              )}
              {door && door.open && (
                <div className="absolute inset-[18%] border border-vital/40 bg-vital/10" />
              )}
              {rune && (
                <div className={`absolute inset-[12%] flex items-center justify-center font-mono text-[8px] font-bold uppercase ${rune.solved ? 'text-vital' : 'text-gold'}`}>
                  {rune.solved ? 'ок' : rune.text}
                </div>
              )}
              {isExit && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <GateModel />
                </div>
              )}
              {coin && (
                <div className="crystal-bob absolute inset-[10%] flex items-center justify-center">
                  <CrystalModel />
                </div>
              )}
              {enemy && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <ShadeModel />
                  {enemy.hp > 1 && (
                    <span className="absolute bottom-0 font-mono text-[8px] font-bold text-danger">{enemy.hp}</span>
                  )}
                </div>
              )}
              {ash && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <AshBurst key={`ash-${frameIndex}-${id}`} />
                </div>
              )}
              {spark && (
                <span key={`spark-${frameIndex}-${id}`} className="ash-burst absolute font-display text-sm text-gold">+1</span>
              )}
            </>
          )}
        </div>,
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode('course')}
          className={`inline-flex items-center gap-2 border px-3 py-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] ${mode === 'course' ? 'border-neon/60 bg-neon/10 text-neon' : 'border-white/10 text-ghost'}`}
        >
          <Code2 size={14} /> Курс
        </button>
        <button
          type="button"
          onClick={() => setMode('raid')}
          className={`inline-flex items-center gap-2 border px-3 py-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] ${mode === 'raid' ? 'border-neon/60 bg-neon/10 text-neon' : 'border-white/10 text-ghost'}`}
        >
          <Swords size={14} /> Рейд
        </button>
      </div>
      {mode === 'raid' && <RaidGame state={state} dispatch={dispatch} notify={notify} />}
      {mode === 'course' && (
      <Panel className="p-4 sm:p-5">
        <SectionTitle
          icon={Code2}
          right={(
            <Chip color="#00ff9d">
              {cleared.length}/{MISSIONS.length} ЗАЧТЕНО
            </Chip>
          )}
        >
          Полигон
        </SectionTitle>
        <p className="mb-4 max-w-3xl font-mono text-[11px] leading-relaxed text-ghost">
          Курс JavaScript из {MISSIONS.length} миссий: команды, условия, циклы, функции, массивы, объекты и строки.
          Охотник выполняет только команды hero. Опыт — один раз за миссию, с учётом титула и интеллекта.
        </p>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {chapters.map((chapter) => {
            const solved = chapter.missions.filter((item) => cleared.includes(item.id)).length;
            const active = chapter.id === chapterId;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => {
                  setChapterId(chapter.id);
                  if (!chapter.missions.some((item) => item.id === mission.id)) pick(chapter.missions[0].id);
                }}
                className={`border px-2.5 py-1 font-mono text-[10px] tracking-wide ${active ? 'border-neon/60 bg-neon/10 text-neon' : 'border-white/10 text-ghost hover:text-frost'}`}
              >
                {chapter.title} {solved}/{chapter.missions.length}
              </button>
            );
          })}
        </div>

        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {(chapters.find((chapter) => chapter.id === chapterId)?.missions || []).map((item) => {
            const active = item.id === mission.id;
            const solved = cleared.includes(item.id);
            const index = MISSIONS.findIndex((entry) => entry.id === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => pick(item.id)}
                className={`flex shrink-0 items-center gap-2 border px-3 py-2 text-left ${active ? 'border-neon/60 bg-neon/10' : 'border-white/10 bg-black/40 hover:border-white/25'}`}
              >
                <span className="font-mono text-[10px] text-ghost">{index + 1}</span>
                <span className="font-display text-xs font-bold uppercase tracking-wide text-frost">{item.title}</span>
                {solved && <Check size={12} className="text-vital" />}
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Chip>{mission.rank}-РАНГ</Chip>
              <Chip color="#ffb020">{done ? 'ЗАЧТЕНО' : `+${reward} EXP`}</Chip>
            </div>
            <div className="border border-neon/25 bg-[#070b14] p-2 shadow-[0_0_24px_rgba(0,240,255,0.08)]" style={{ width: 'min(100%, 520px)' }}>
              <div className="relative">
                <div className="grid" style={{ gridTemplateColumns: `repeat(${w}, minmax(0, 1fr))` }}>
                  {cells}
                </div>
                <div
                  className="arena-actor pointer-events-none absolute z-10"
                  style={{
                    left: `${(board.hero.x / w) * 100}%`,
                    top: `${(board.hero.y / h) * 100}%`,
                    width: `${100 / w}%`,
                    height: `${100 / h}%`,
                  }}
                >
                  {board.say && (
                    <div className="absolute bottom-[92%] left-1/2 z-20 max-w-[140px] -translate-x-1/2 truncate border border-neon/40 bg-black/85 px-1.5 py-0.5 font-mono text-[9px] text-frost">
                      {board.say}
                    </div>
                  )}
                  <div
                    key={stepping || attacking ? frameIndex : 'idle'}
                    className={`hunter-face ${stepping ? 'is-stepping' : ''}`}
                    style={{ '--face': `${FACE[board.hero.dir] || 0}deg` }}
                  >
                    <HunterModel />
                    {attacking && <SlashArc />}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-2 flex max-w-[520px] flex-wrap items-center gap-2 font-mono text-[10px] tracking-wide text-ghost">
              <span>КЛЕТКА {board.hero.x},{board.hero.y}</span>
              <span className="text-neon">КУРС {FACE_LABEL[board.hero.dir] || 'ВПРАВО'}</span>
              <span>ШАГ {frames.length ? frameIndex : 0}{frames.length ? `/${frames.length - 1}` : ''}</span>
            </div>
            <div className="mt-2 min-h-[2.5rem] max-w-[520px] font-mono text-[11px] leading-relaxed">
              {report?.error && !playing && <div className="text-danger">{report.error}</div>}
              {report?.victory && !playing && <div className="text-vital">Миссия выполнена. Охотник на месте.</div>}
              {!report && <div className="text-ghost">{mission.brief}</div>}
            </div>
          </div>

          <div className="min-w-0">
            <div className="mb-2 border border-neon/20 bg-neon/5 p-2.5 font-mono text-[11px] leading-relaxed text-frost/90">
              <span className="text-neon">УРОК. </span>{mission.teach}
            </div>
            <div className="mb-2 font-mono text-[11px] leading-relaxed text-ghost">{mission.brief}</div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {mission.api.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => insertAtCursor(cmd)}
                  className="border border-white/10 bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-neon/90 hover:border-neon/40"
                >
                  {cmd}
                </button>
              ))}
            </div>
            <div className="overflow-hidden border border-white/10 bg-black/70">
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-ghost">
                <span>mission.js</span>
                <span>JAVASCRIPT</span>
              </div>
              <div className="flex h-64">
                <pre
                  ref={gutterRef}
                  aria-hidden
                  className="w-9 shrink-0 select-none overflow-hidden border-r border-white/10 py-3 text-right font-mono text-[13px] leading-relaxed text-ghost/70"
                >
                  {lines.map((_, i) => (
                    <div key={i} className="pr-2">{i + 1}</div>
                  ))}
                </pre>
                <textarea
                  ref={editorRef}
                  value={code}
                  spellCheck={false}
                  onChange={(e) => onCode(e.target.value)}
                  onKeyDown={onKeyDown}
                  onScroll={(e) => {
                    if (gutterRef.current) gutterRef.current.scrollTop = e.target.scrollTop;
                  }}
                  className="h-full min-w-0 flex-1 resize-none bg-transparent px-3 py-3 font-mono text-[13px] leading-relaxed text-frost outline-none"
                  aria-label="Код миссии"
                />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={execute}
                disabled={busy || playing}
                className="inline-flex items-center gap-2 border border-neon/50 bg-neon/10 px-4 py-2 font-display text-sm font-bold uppercase tracking-[0.14em] text-neon hover:bg-neon/20 disabled:opacity-40"
              >
                <Play size={14} />
                {busy ? 'Счёт...' : 'Запуск'}
              </button>
              <button
                type="button"
                onClick={resetCode}
                className="inline-flex items-center gap-2 border border-white/15 px-3 py-2 font-mono text-[11px] text-ghost hover:text-frost"
              >
                <RotateCcw size={13} />
                Сбросить код
              </button>
              <button
                type="button"
                onClick={() => setHintOn((v) => !v)}
                className="font-mono text-[11px] text-gold/90 hover:text-gold"
              >
                {hintOn ? 'Скрыть подсказку' : 'Подсказка'}
              </button>
              <span className="font-mono text-[10px] text-ghost">Ctrl+Enter</span>
            </div>
            {hintOn && (
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-gold/90">{mission.hint}</p>
            )}
            {report?.log?.length > 0 && (
              <div className="mt-3 border border-white/10 bg-black/50 p-2 font-mono text-[11px] text-frost/80">
                {report.log.map((line, i) => (
                  <div key={`${i}-${line}`}>{line}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Panel>
      )}
    </div>
  );
}
