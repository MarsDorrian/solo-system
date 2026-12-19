/** Песочница полигона. Код игрока видит только объект hero и не имеет доступа к сохранению. */

const DIRS = ['up', 'right', 'down', 'left'];
const DELTA = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};
const STEP_CAP = 800;

function key(x, y) {
  return `${x},${y}`;
}

function goalReason(sim) {
  const { goals, hero, exit } = sim;
  if (goals.enemies && sim.enemies.some((e) => e.alive)) return 'На поле ещё есть враги.';
  if (goals.coins && sim.coins.some((c) => !c.taken)) return 'На поле ещё осталась добыча.';
  if (goals.runes && sim.runes.some((r) => !r.solved)) return 'Печать ещё закрыта.';
  if (goals.exit && (hero.x !== exit.x || hero.y !== exit.y)) return 'Охотник не дошёл до выхода.';
  return null;
}

export function simulate(mission, code) {
  const walls = new Set((mission.walls || []).map(([x, y]) => key(x, y)));
  const sim = {
    goals: mission.goals || { exit: true, coins: false, enemies: false, runes: false },
    exit: mission.exit,
    hero: { x: mission.hero.x, y: mission.hero.y, dir: mission.hero.dir || 'right' },
    enemies: (mission.enemies || []).map((e) => ({ x: e.x, y: e.y, hp: e.hp || 1, alive: true })),
    coins: (mission.coins || []).map((c) => ({ x: c.x, y: c.y, taken: false })),
    doors: (mission.doors || []).map((d) => ({ x: d.x, y: d.y, id: d.id, open: false })),
    runes: (mission.runes || []).map((r) => ({
      x: r.x, y: r.y, id: r.id, text: r.text, accept: r.accept || r.text, solved: false,
    })),
    plates: mission.plates || [],
    route: mission.route || [],
  };

  const frames = [];
  const log = [];
  let steps = 0;
  const source = String(code ?? '');

  const snap = (action, say = null) => {
    frames.push({
      action,
      say,
      hero: { ...sim.hero },
      enemies: sim.enemies.filter((e) => e.alive).map((e) => ({ x: e.x, y: e.y, hp: e.hp })),
      coins: sim.coins.filter((c) => !c.taken).map((c) => ({ x: c.x, y: c.y })),
      doors: sim.doors.map((d) => ({ x: d.x, y: d.y, open: d.open })),
      runes: sim.runes.map((r) => ({ x: r.x, y: r.y, text: r.text, solved: r.solved })),
    });
  };

  const guard = () => {
    steps += 1;
    if (steps > STEP_CAP) {
      throw new Error('Слишком много шагов. Похоже, цикл не заканчивается.');
    }
  };

  const closedDoorAt = (x, y) => sim.doors.find((d) => !d.open && d.x === x && d.y === y);
  const runeAt = (x, y) => sim.runes.find((r) => !r.solved && r.x === x && r.y === y);

  const kindAt = (x, y) => {
    if (walls.has(key(x, y))) return 'wall';
    if (x < 0 || y < 0 || x >= mission.grid.w || y >= mission.grid.h) return 'wall';
    if (closedDoorAt(x, y)) return 'door';
    if (sim.enemies.some((e) => e.alive && e.x === x && e.y === y)) return 'enemy';
    if (sim.coins.some((c) => !c.taken && c.x === x && c.y === y)) return 'coin';
    if (runeAt(x, y)) return 'rune';
    if (sim.exit && sim.exit.x === x && sim.exit.y === y) return 'exit';
    return 'empty';
  };

  const front = () => {
    const [dx, dy] = DELTA[sim.hero.dir];
    return { x: sim.hero.x + dx, y: sim.hero.y + dy };
  };

  const openId = (id) => {
    sim.doors.forEach((door) => {
      if (door.id === id) door.open = true;
    });
  };

  const step = (dx, dy, dir) => {
    guard();
    sim.hero.dir = dir;
    const nx = sim.hero.x + dx;
    const ny = sim.hero.y + dy;
    const kind = kindAt(nx, ny);
    if (kind === 'wall') throw new Error('Стена. Сюда нельзя пройти.');
    if (kind === 'door') throw new Error('Дверь закрыта. Сначала открой её.');
    if (kind === 'enemy') throw new Error('Впереди враг. Сначала hero.attack().');
    sim.hero.x = nx;
    sim.hero.y = ny;
    if (kind === 'coin') {
      const coin = sim.coins.find((c) => !c.taken && c.x === nx && c.y === ny);
      if (coin) coin.taken = true;
    }
    const plate = sim.plates.find((p) => p.x === nx && p.y === ny);
    if (plate) openId(plate.id);
    snap('move');
  };

  const repeat = (count, fn) => {
    const n = count == null ? 1 : Number(count);
    if (!Number.isInteger(n) || n < 1 || n > 30) {
      throw new Error('Число шагов должно быть целым от 1 до 30.');
    }
    for (let i = 0; i < n; i += 1) fn();
  };

  const hero = {
    get x() { return sim.hero.x; },
    get y() { return sim.hero.y; },
    moveRight(n) { repeat(n, () => step(1, 0, 'right')); },
    moveLeft(n) { repeat(n, () => step(-1, 0, 'left')); },
    moveUp(n) { repeat(n, () => step(0, -1, 'up')); },
    moveDown(n) { repeat(n, () => step(0, 1, 'down')); },
    moveForward(n) {
      repeat(n, () => {
        const [dx, dy] = DELTA[sim.hero.dir];
        step(dx, dy, sim.hero.dir);
      });
    },
    turnLeft() {
      guard();
      const i = DIRS.indexOf(sim.hero.dir);
      sim.hero.dir = DIRS[(i + 3) % 4];
      snap('turn');
    },
    turnRight() {
      guard();
      const i = DIRS.indexOf(sim.hero.dir);
      sim.hero.dir = DIRS[(i + 1) % 4];
      snap('turn');
    },
    look() {
      guard();
      const cell = front();
      return kindAt(cell.x, cell.y);
    },
    enemyAhead() {
      guard();
      return kindAt(front().x, front().y) === 'enemy';
    },
    coinsLeft() {
      guard();
      return sim.coins.filter((c) => !c.taken).length;
    },
    coinSpots() {
      guard();
      return sim.coins.filter((c) => !c.taken).map((c) => ({ x: c.x, y: c.y }));
    },
    route() {
      guard();
      return sim.route.slice();
    },
    mark() {
      guard();
      return { x: sim.exit.x, y: sim.exit.y };
    },
    inspect() {
      guard();
      const cell = front();
      const enemy = sim.enemies.find((e) => e.alive && e.x === cell.x && e.y === cell.y);
      if (enemy) return { kind: 'enemy', hp: enemy.hp, x: enemy.x, y: enemy.y };
      const rune = runeAt(cell.x, cell.y);
      if (rune) return { kind: 'rune', text: rune.text, x: rune.x, y: rune.y };
      return { kind: kindAt(cell.x, cell.y), x: cell.x, y: cell.y };
    },
    read() {
      guard();
      const cell = front();
      const rune = runeAt(cell.x, cell.y) || runeAt(sim.hero.x, sim.hero.y);
      return rune ? rune.text : '';
    },
    answer(word) {
      guard();
      const cell = front();
      const rune = runeAt(cell.x, cell.y) || runeAt(sim.hero.x, sim.hero.y);
      if (!rune) throw new Error('Рядом нет печати.');
      const given = String(word ?? '');
      if (given !== rune.accept) throw new Error(`Печать не приняла слово «${given}».`);
      rune.solved = true;
      if (rune.id) openId(rune.id);
      snap('answer');
    },
    attack() {
      guard();
      const cell = front();
      const enemy = sim.enemies.find((e) => e.alive && e.x === cell.x && e.y === cell.y);
      if (!enemy) throw new Error('Атаковать некого. Враг должен стоять прямо по курсу.');
      enemy.hp -= 1;
      if (enemy.hp <= 0) enemy.alive = false;
      snap('attack');
    },
    say(text) {
      guard();
      const msg = String(text ?? '').slice(0, 80);
      log.push(msg);
      snap('say', msg);
    },
  };

  snap('start');

  let error = null;
  try {
    if (source.length > 8000) throw new Error('Код длиннее 8000 символов.');
    const run = new Function('hero', `"use strict";\n${source}`);
    run(hero);
  } catch (err) {
    const msg = err && err.message ? err.message : 'Код остановился с ошибкой.';
    error = err instanceof SyntaxError ? `Синтаксис: ${msg}` : msg;
  }

  let reason = error || goalReason(sim);
  if (!reason && Array.isArray(mission.require)) {
    const missing = mission.require.find((token) => !source.includes(token));
    if (missing) reason = `Урок не засчитан: в коде нужен фрагмент «${missing}».`;
  }

  return {
    ok: !reason,
    victory: !reason,
    error: reason,
    frames,
    log,
  };
}

const inWorker = typeof WorkerGlobalScope !== 'undefined'
  && typeof self !== 'undefined'
  && self instanceof WorkerGlobalScope;

if (inWorker) {
  self.fetch = () => { throw new Error('Сеть в полигоне отключена.'); };
  self.importScripts = () => { throw new Error('Внешние скрипты в полигоне отключены.'); };
  self.onmessage = (event) => {
    const { mission, code, nonce } = event.data || {};
    let result;
    try {
      result = simulate(mission, code);
    } catch (err) {
      result = {
        ok: false,
        victory: false,
        error: err && err.message ? err.message : 'Полигон не смог прочитать миссию.',
        frames: [],
        log: [],
      };
    }
    self.postMessage({ ...result, nonce });
  };
}
