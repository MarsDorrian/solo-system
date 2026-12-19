// ─── СИСТЕМА: звуковой движок (WebAudio, без ассетов) ────────────────────────
let ctx = null;
let enabled = true;
let masterVolume = 0.8;

export const setSoundEnabled = (v) => { enabled = v; };
export const isSoundEnabled = () => enabled;
export const setMasterVolume = (v) => {
  masterVolume = Math.max(0, Math.min(1, Number(v) || 0));
};

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', at = 0, dur = 0.18, vol = 0.07, slide = 0 } = {}) {
  const c = ac();
  if (!c || !enabled) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  const peak = Math.max(0.0001, vol * masterVolume);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Фирменный «DING!» при выполнении квеста. */
export const ding = () => {
  tone(880, { dur: 0.12, vol: 0.06 });
  tone(1318.5, { at: 0.06, dur: 0.34, vol: 0.07 });
  tone(2637, { at: 0.06, dur: 0.2, vol: 0.02 });
};

export const undoSound = () => tone(520, { type: 'triangle', dur: 0.16, vol: 0.05, slide: -180 });

export const levelUpSound = () => {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.5, vol: 0.07 }));
  tone(1568, { at: 0.38, dur: 0.7, vol: 0.05 });
  tone(65.4, { type: 'sawtooth', at: 0, dur: 0.6, vol: 0.035, slide: 60 });
};

export const unlockSound = () => {
  tone(660, { dur: 0.14, vol: 0.055 });
  tone(990, { at: 0.09, dur: 0.4, vol: 0.06 });
};

export const notifySound = () => {
  tone(1046.5, { dur: 0.09, vol: 0.035 });
  tone(1568, { at: 0.07, dur: 0.14, vol: 0.03 });
};

export const warnSound = () => {
  tone(220, { type: 'sawtooth', dur: 0.35, vol: 0.045, slide: -80 });
  tone(180, { type: 'sawtooth', at: 0.3, dur: 0.45, vol: 0.045, slide: -60 });
};

export const tickSound = () => tone(1200, { dur: 0.04, vol: 0.018 });

/** Покупка в Магазине Системы: звон монет. */
export const purchaseSound = () => {
  tone(1318.5, { dur: 0.09, vol: 0.05 });
  tone(1760, { at: 0.07, dur: 0.12, vol: 0.05 });
  tone(2637, { at: 0.14, dur: 0.28, vol: 0.035 });
};

// ─── ВРАТА: боевые SFX экшен-режима (шумовой синтез, без ассетов) ────────────
function noise(dur, vol = 0.1, fc = 1200, at = 0) {
  const c = ac();
  if (!c || !enabled) return;
  const t0 = c.currentTime + at;
  const len = Math.max(1, Math.floor(dur * c.sampleRate));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  src.buffer = buf;
  filter.type = 'bandpass';
  filter.frequency.value = fc;
  filter.Q.value = 0.8;
  const peak = Math.max(0.0001, vol * masterVolume);
  gain.gain.setValueAtTime(peak, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t0);
}

export const huntSfx = {
  swing: () => noise(0.09, 0.05, 2400),
  heavySwing: () => { noise(0.16, 0.07, 900); tone(90, { dur: 0.15, vol: 0.06, slide: -40 }); },
  hit: () => { noise(0.06, 0.11, 700); tone(140, { type: 'triangle', dur: 0.08, vol: 0.09, slide: -60 }); },
  heavyHit: () => { noise(0.12, 0.14, 400); tone(70, { dur: 0.18, vol: 0.14, slide: -30 }); },
  parryTry: () => tone(600, { dur: 0.05, vol: 0.04 }),
  parry: () => {
    tone(1250, { type: 'square', dur: 0.22, vol: 0.06, slide: -200 });
    tone(1870, { dur: 0.3, vol: 0.08, slide: -300 });
    noise(0.08, 0.08, 4000);
  },
  hurt: () => { tone(160, { type: 'sawtooth', dur: 0.2, vol: 0.09, slide: -90 }); noise(0.12, 0.1, 300); },
  kill: () => { noise(0.18, 0.11, 500); tone(220, { type: 'triangle', dur: 0.25, vol: 0.08, slide: -160 }); },
  dodge: () => noise(0.1, 0.04, 3000),
  dash: () => { noise(0.14, 0.07, 1800); tone(320, { type: 'sawtooth', dur: 0.16, vol: 0.05, slide: 240 }); },
  nova: () => { tone(80, { type: 'sawtooth', dur: 0.4, vol: 0.12, slide: -40 }); noise(0.35, 0.12, 600); tone(440, { dur: 0.3, vol: 0.05, slide: -200, at: 0.03 }); },
  bolt: () => tone(720, { type: 'sawtooth', dur: 0.14, vol: 0.045, slide: -320 }),
  extract: () => {
    tone(110, { type: 'sawtooth', dur: 0.5, vol: 0.06, slide: 60 });
    tone(220, { dur: 0.4, vol: 0.07, slide: 110, at: 0.1 });
    noise(0.4, 0.05, 200, 0.05);
  },
  order: () => { tone(520, { type: 'square', dur: 0.06, vol: 0.045 }); tone(700, { type: 'square', dur: 0.08, vol: 0.045, at: 0.06 }); },
  coin: () => { tone(1500, { dur: 0.06, vol: 0.04 }); tone(2000, { dur: 0.08, vol: 0.04, at: 0.05 }); },
  pickup: () => tone(900, { dur: 0.1, vol: 0.05 }),
  stagger: () => tone(300, { type: 'sawtooth', dur: 0.3, vol: 0.07, slide: -180 }),
  death: () => { tone(220, { type: 'sawtooth', dur: 0.8, vol: 0.1, slide: -180 }); noise(0.6, 0.08, 250); },
  wave: () => { tone(392, { type: 'triangle', dur: 0.15, vol: 0.08 }); tone(523, { type: 'triangle', dur: 0.2, vol: 0.08, at: 0.12 }); },
  reward: () => { tone(660, { dur: 0.1, vol: 0.07 }); tone(880, { dur: 0.1, vol: 0.07, at: 0.09 }); tone(1100, { dur: 0.16, vol: 0.08, at: 0.18 }); },
  rankUp: (rank = 0) => tone(500 + rank * 160, { type: 'triangle', dur: 0.12, vol: 0.06 }),
  soldierHit: () => tone(300, { type: 'triangle', dur: 0.05, vol: 0.03, slide: -80 }),
  levelup: () => levelUpSound(),
};
