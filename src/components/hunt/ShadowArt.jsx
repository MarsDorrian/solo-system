import { useId } from 'react';

// ─── Армия Теней: ornate dark-fantasy иллюстрации (холст 2:3, 120×180) ───────
// Детальная «digital painting» на чистых векторных формах: атмосферный фон,
// rim-подсветка силуэтов, туман, угли и рунический круг. Без текста внутри.
// Idle-анимации уникальны у каждой тени; все уважают reduce-motion.

const BODY = 'url(#sa-body)';
const BODY_EDGE = '#241436';

function Defs({ glow, wash, color }) {
  return (
    <defs>
      <linearGradient id="sa-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0e0620" />
        <stop offset="0.55" stopColor="#080412" />
        <stop offset="1" stopColor="#05030a" />
      </linearGradient>
      <linearGradient id="sa-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a1840" />
        <stop offset="0.5" stopColor="#0b0714" />
        <stop offset="1" stopColor="#05030a" />
      </linearGradient>
      <radialGradient id={wash} cx="50%" cy="45%" r="62%">
        <stop offset="0" stopColor={color} stopOpacity="0.3" />
        <stop offset="0.6" stopColor={color} stopOpacity="0.1" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      <filter id={glow} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="1.8" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

function Backdrop({ wash, color }) {
  return (
    <>
      <rect width="120" height="180" fill="#060409" />
      <rect width="120" height="180" fill="url(#sa-sky)" />
      <circle cx="60" cy="50" r="30" fill={color} opacity="0.07" />
      <circle cx="60" cy="50" r="17" fill={color} opacity="0.06" />
      <ellipse cx="60" cy="88" rx="52" ry="62" fill={`url(#${wash})`} />
      <g fill={color}>
        <ellipse className="mist-drift" cx="34" cy="142" rx="30" ry="6" opacity="0.08" />
        <ellipse className="mist-drift-2" cx="86" cy="152" rx="34" ry="7" opacity="0.07" />
      </g>
      <ellipse cx="60" cy="158" rx="46" ry="9" fill="#000" opacity="0.65" />
      <ellipse className="rune-flow" cx="60" cy="158" rx="34" ry="6.5" fill="none" stroke={color} strokeWidth="0.7" strokeDasharray="4 3" opacity="0.55" />
      <ellipse cx="60" cy="158" rx="22" ry="4" fill={color} opacity="0.12" />
    </>
  );
}

function Embers({ color, glow }) {
  return (
    <g fill={color} filter={`url(#${glow})`}>
      <circle className="ember-drift" cx="28" cy="150" r="1.1" />
      <circle className="ember-drift-2" cx="88" cy="146" r="0.9" />
      <circle className="ember-drift-3" cx="54" cy="154" r="0.8" />
      <circle className="ember-drift-2" cx="74" cy="152" r="1" style={{ animationDelay: '-3s' }} />
    </g>
  );
}

function Smoke({ color }) {
  return (
    <g fill={color}>
      <ellipse className="smoke-drift" cx="30" cy="118" rx="7" ry="10" opacity="0.3" />
      <ellipse className="smoke-drift-2" cx="88" cy="112" rx="6" ry="9" opacity="0.25" />
      <ellipse className="smoke-drift" cx="60" cy="126" rx="10" ry="6" opacity="0.18" style={{ animationDelay: '-1.4s' }} />
    </g>
  );
}

function Eyes({ glow, color, x = 52, y = 44, w = 5, h = 2.6, gap = 10 }) {
  return (
    <g className="eye-pulse" filter={`url(#${glow})`} fill={color}>
      <rect x={x} y={y} width={w} height={h} rx="0.6" />
      <rect x={x + gap} y={y} width={w} height={h} rx="0.6" />
    </g>
  );
}

/** Старые сцены рисовались под холст 156; сдвигаем к новой земле y≈158. */
function Stage({ children }) {
  return <g transform="translate(0 22)">{children}</g>;
}

// ─── Тень Волка ──────────────────────────────────────────────────────────────
function Wolf({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <path className="tail-swish" d="M24 100 C12 94 8 82 14 72 C16 80 22 88 30 92 Z" fill={BODY} stroke={color} strokeOpacity="0.4" strokeWidth="1" />
          <path d="M28 96 C30 86 44 82 60 84 C78 86 90 92 92 102 L92 112 C86 118 74 120 60 120 C44 120 32 114 28 108 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
          {/* загривок */}
          <path d="M36 88 L40 78 L46 86 L52 76 L58 85 L64 77 L70 86" fill="none" stroke={color} strokeOpacity="0.55" strokeWidth="1.4" strokeLinejoin="round" />
          <g fill={BODY} stroke={BODY_EDGE} strokeWidth="0.8">
            <path d="M36 116 L33 132 H39 L42 117 Z" />
            <path d="M52 119 L50 132 H56 L58 119 Z" />
            <path d="M74 118 L73 132 H79 L80 117 Z" />
            <path d="M86 112 L88 132 H94 L92 108 Z" />
          </g>
          <path d="M88 92 C96 84 106 84 110 90 L112 98 C108 104 100 106 92 104 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
          <path d="M92 86 L90 74 L98 84 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="0.8" />
          <path d="M102 85 L103 73 L108 84 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="0.8" />
          <Eyes glow={glow.id} color={color} x={98} y={92} w={4} h={2.2} gap={7} />
          <path d="M108 98 L114 97 L110 101 Z" fill={color} opacity="0.8" />
          {/* клыки */}
          <path d="M104 100 L105 104 L107 100" fill="#e8fdff" opacity="0.85" />
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Айрон: рыцарь-щит ───────────────────────────────────────────────────────
function Iron({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <path d="M44 52 C44 40 52 34 60 34 C68 34 76 40 76 52 L76 62 H44 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.3" />
          {/* гребень шлема */}
          <path d="M60 34 C58 26 60 20 64 16 C63 24 64 30 66 34 Z" fill={color} opacity="0.6" className="flame-flicker" />
          <path d="M50 50 H70 V56 H50 Z" fill="#040208" />
          <Eyes glow={glow.id} color={color} x={52} y={51} w={6} h={2.6} gap={8} />
          <path d="M38 64 C38 60 48 58 60 58 C72 58 82 60 82 64 L86 104 C86 116 74 124 60 124 C46 124 34 116 34 104 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="1.3" />
          {/* наплечники */}
          <path d="M34 66 C28 68 26 76 28 84 L40 80 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1" />
          <path d="M86 66 C92 68 94 76 92 84 L80 80 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1" />
          <path d="M30 70 L26 116 L38 122 L42 74 Z" fill={BODY} stroke={BODY_EDGE} strokeWidth="1" />
          <g filter={`url(#${glow.id})`}>
            <path d="M84 66 L108 74 L108 108 L84 120 L78 108 L78 76 Z" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="2" />
            <path d="M88 78 L102 82 L102 102 L88 108 Z" fill="none" stroke={color} strokeWidth="1" opacity="0.7" />
            <path d="M95 84 L99 92 L95 100 L91 92 Z" fill={color} opacity="0.8" className="eye-pulse" />
          </g>
          <path d="M52 80 H68 M60 74 V96" stroke={color} strokeWidth="1.4" opacity="0.5" />
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Гончая: цербер ──────────────────────────────────────────────────────────
function Hound({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <path className="tail-swish" d="M22 102 C8 96 4 80 12 68 C14 80 22 90 30 94 Z" fill={BODY} stroke={color} strokeOpacity="0.4" strokeWidth="1" />
          <path d="M28 98 C30 86 46 82 62 84 C80 86 92 94 94 104 L94 114 C88 120 74 122 58 122 C42 122 30 116 28 108 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
          {/* шипы ошейника */}
          <path d="M78 90 L80 82 L84 90 L88 82 L90 92" fill="none" stroke={color} strokeOpacity="0.7" strokeWidth="1.6" strokeLinejoin="round" />
          <g fill={BODY} stroke={BODY_EDGE} strokeWidth="0.8">
            <path d="M36 118 L33 134 H39 L42 119 Z" />
            <path d="M54 121 L52 134 H58 L60 121 Z" />
            <path d="M76 120 L75 134 H81 L82 119 Z" />
            <path d="M88 114 L90 134 H96 L94 110 Z" />
          </g>
          <path d="M84 92 C90 80 100 78 106 84 L110 94 C106 100 96 102 88 100 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
          <path d="M74 88 C76 74 86 70 92 76 L96 86 C92 92 82 94 76 92 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M94 86 C98 72 108 70 112 78 L114 88 C110 94 100 94 96 92 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="1.2" />
          <Eyes glow={glow.id} color={color} x={96} y={88} w={3.6} h={2} gap={6} />
          <Eyes glow={glow.id} color={color} x={80} y={82} w={3.2} h={1.8} gap={5} />
          <Eyes glow={glow.id} color={color} x={102} y={80} w={3.2} h={1.8} gap={5} />
          <path d="M104 96 L112 95 L107 100 Z" fill={color} opacity="0.8" />
          <path d="M100 99 L101 104 L103 99 M106 98 L107 103 L109 98" fill="#e8fdff" opacity="0.8" />
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Танк: ледяной медведь ───────────────────────────────────────────────────
function Tank({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <path d="M30 88 C30 70 44 60 60 60 C76 60 90 70 90 88 L92 114 C92 126 78 132 60 132 C42 132 28 126 28 114 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.4" />
          <path d="M42 62 C42 50 50 44 60 44 C70 44 78 50 78 62 L78 70 H42 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.3" />
          <circle cx="46" cy="48" r="5" fill={BODY} stroke={color} strokeOpacity="0.4" strokeWidth="1" />
          <circle cx="74" cy="48" r="5" fill={BODY} stroke={color} strokeOpacity="0.4" strokeWidth="1" />
          <Eyes glow={glow.id} color={color} x={50} y={56} w={6} h={3} gap={10} />
          <path d="M56 66 L60 70 L64 66" stroke={color} strokeWidth="1.6" fill="none" opacity="0.8" />
          {/* ледяные кристаллы на шкуре */}
          <g fill={color} opacity="0.55" filter={`url(#${glow.id})`}>
            <path d="M32 84 L26 70 L36 80 Z" />
            <path d="M88 84 L94 70 L84 80 Z" />
            <path d="M30 104 L20 98 L32 98 Z" />
            <path d="M90 104 L100 98 L88 98 Z" />
            <path d="M52 92 L56 82 L60 92 Z" opacity="0.7" className="eye-pulse" />
            <path d="M64 96 L68 86 L72 96 Z" opacity="0.7" className="eye-pulse" style={{ animationDelay: '-1.2s' }} />
          </g>
          <path d="M44 100 C50 106 70 106 76 100" stroke={BODY_EDGE} strokeWidth="1.4" fill="none" />
          {/* морозное дыхание */}
          <g fill={color} opacity="0.4">
            <circle className="smoke-drift" cx="60" cy="72" r="2" />
            <circle className="smoke-drift-2" cx="66" cy="74" r="1.5" />
          </g>
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Барука: ледяной эльф ────────────────────────────────────────────────────
function Baruka({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          {/* корона из осколков льда */}
          <g fill={color} opacity="0.7" filter={`url(#${glow.id})`}>
            <path d="M52 26 L54 16 L57 26 Z" />
            <path d="M59 24 L60 12 L63 24 Z" />
            <path d="M66 26 L68 16 L70 26 Z" />
          </g>
          <path d="M48 40 C48 30 54 24 60 24 C66 24 72 30 72 40 L72 50 H48 Z" fill={BODY} stroke={color} strokeOpacity="0.55" strokeWidth="1.2" />
          <path d="M48 38 L36 30 L48 44 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="0.9" />
          <path d="M72 38 L84 30 L72 44 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="0.9" />
          <Eyes glow={glow.id} color={color} x={52} y={38} w={5} h={2.4} gap={8} />
          <path d="M46 52 C46 48 52 46 60 46 C68 46 74 48 74 52 L78 96 C78 110 70 120 60 120 C50 120 42 110 42 96 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
          <path className="cape-sway" d="M44 56 C36 80 36 104 42 124 L50 118 C46 98 46 76 50 58 Z" fill="#0a1220" stroke={color} strokeOpacity="0.3" strokeWidth="0.9" />
          {/* ледяной клинок с бликом */}
          <g filter={`url(#${glow.id})`}>
            <path d="M84 92 L102 40 L106 42 L90 94 Z" fill={color} fillOpacity="0.8" />
            <path d="M99 48 L103 42 L105 44 L101 52 Z" fill="#ffffff" opacity="0.7" className="eye-pulse" />
            <path d="M98 44 L108 40 L104 50 Z" fill={color} />
          </g>
          <g fill={color} opacity="0.6">
            <circle className="eye-pulse" cx="34" cy="70" r="1.4" />
            <circle className="eye-pulse" cx="90" cy="64" r="1.2" style={{ animationDelay: '-1s' }} />
            <circle className="eye-pulse" cx="28" cy="94" r="1.1" style={{ animationDelay: '-1.8s' }} />
          </g>
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Таск: орк-шаман ─────────────────────────────────────────────────────────
function Tusk({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <path d="M44 46 C44 34 52 28 60 28 C68 28 76 34 76 46 L74 58 H46 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.3" />
          {/* рога */}
          <path d="M46 36 C40 32 38 26 40 20 C43 26 46 30 50 33 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="0.9" />
          <path d="M74 36 C80 32 82 26 80 20 C77 26 74 30 70 33 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="0.9" />
          <path d="M50 54 L46 62 L52 58 Z" fill="#e8e0d0" opacity="0.85" />
          <path d="M70 54 L74 62 L68 58 Z" fill="#e8e0d0" opacity="0.85" />
          <Eyes glow={glow.id} color={color} x={51} y={42} w={5.5} h={2.8} gap={9} />
          <path d="M38 60 C38 54 48 52 60 52 C72 52 82 54 82 60 L88 104 C88 118 76 126 60 126 C44 126 32 118 32 104 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="1.3" />
          {/* тотемные бусы */}
          <g fill={color} opacity="0.65">
            <circle cx="48" cy="70" r="1.6" />
            <circle cx="54" cy="74" r="1.6" />
            <circle cx="60" cy="76" r="1.6" className="eye-pulse" />
            <circle cx="66" cy="74" r="1.6" />
            <circle cx="72" cy="70" r="1.6" />
          </g>
          <path d="M92 128 L96 44" stroke={BODY_EDGE} strokeWidth="3" strokeLinecap="round" />
          <g className="orb-spin" filter={`url(#${glow.id})`}>
            <circle cx="96" cy="38" r="7" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.4" />
            <path d="M96 31 L99 38 L96 45 L93 38 Z" fill={color} opacity="0.9" />
            <circle cx="96" cy="38" r="10" fill="none" stroke={color} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.7" />
          </g>
          <g fill={color} opacity="0.55">
            <circle className="eye-pulse" cx="88" cy="28" r="1.3" />
            <circle className="eye-pulse" cx="104" cy="30" r="1.1" style={{ animationDelay: '-1.2s' }} />
          </g>
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Беру: король муравьёв ───────────────────────────────────────────────────
function Beru({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          {/* корона роя */}
          <g fill={color} opacity="0.75" filter={`url(#${glow.id})`}>
            <path d="M52 24 L50 14 L56 22 Z" />
            <path d="M60 22 L60 10 L64 22 Z" />
            <path d="M68 24 L72 14 L66 22 Z" />
          </g>
          <path d="M50 38 C50 28 55 22 60 22 C65 22 70 28 70 38 L70 48 H50 Z" fill={BODY} stroke={color} strokeOpacity="0.55" strokeWidth="1.2" />
          <path d="M54 24 C50 14 46 10 42 8" stroke={BODY_EDGE} strokeWidth="1.6" fill="none" />
          <path d="M66 24 C70 14 74 10 78 8" stroke={BODY_EDGE} strokeWidth="1.6" fill="none" />
          <circle cx="42" cy="8" r="1.8" fill={color} className="eye-pulse" />
          <circle cx="78" cy="8" r="1.8" fill={color} className="eye-pulse" />
          <Eyes glow={glow.id} color={color} x={52} y={32} w={5} h={3} gap={8} />
          <path className="mandible" d="M54 44 L48 54 L56 48 Z" fill={color} opacity="0.85" />
          <path className="mandible" d="M66 44 L72 54 L64 48 Z" fill={color} opacity="0.85" style={{ animationDelay: '-0.4s' }} />
          <path d="M46 50 C46 46 52 44 60 44 C68 44 74 46 74 50 L76 78 C76 90 70 98 60 98 C50 98 44 90 44 78 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
          {/* хитиновые сегменты */}
          <path d="M48 62 H72 M47 72 H73 M48 84 H72" stroke={color} strokeOpacity="0.3" strokeWidth="0.9" />
          <path d="M48 100 C44 112 46 124 54 130 L60 122 L66 130 C74 124 76 112 72 100 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="1.1" />
          <g stroke={BODY_EDGE} strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M46 58 L30 66 L26 80" />
            <path d="M74 58 L90 66 L94 80" />
            <path d="M46 70 L32 82 L30 96" />
            <path d="M74 70 L88 82 L90 96" />
          </g>
          <g filter={`url(#${glow.id})`} fill={color} opacity="0.75">
            <path d="M26 80 L20 88 L28 84 Z" />
            <path d="M94 80 L100 88 L92 84 Z" />
          </g>
          <path d="M40 52 C30 40 28 28 34 20 C36 30 40 40 46 48 Z" fill={color} opacity="0.16" className="wing-flap" />
          <path d="M80 52 C90 40 92 28 86 20 C84 30 80 40 74 48 Z" fill={color} opacity="0.16" className="wing-flap" style={{ animationDelay: '-0.9s' }} />
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Игрис: рыцарь крови ─────────────────────────────────────────────────────
function Igris({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <path className="cape-sway" d="M40 58 C30 84 28 108 34 128 L52 122 C46 100 46 78 50 60 Z" fill="#160812" stroke={color} strokeOpacity="0.35" strokeWidth="1" />
          <path d="M46 44 C46 32 54 26 62 26 C70 26 78 32 78 44 L78 56 H46 Z" fill={BODY} stroke={color} strokeOpacity="0.55" strokeWidth="1.3" />
          <path d="M62 26 C60 16 64 10 70 8 C66 14 66 20 68 26 Z" fill={color} opacity="0.8" className="flame-flicker" />
          <path d="M52 44 H72 V50 H52 Z" fill="#040208" />
          <Eyes glow={glow.id} color={color} x={54} y={45} w={5.5} h={2.6} gap={8} />
          <path d="M42 58 C42 54 52 52 62 52 C72 52 82 54 82 58 L84 100 C84 112 74 120 62 120 C50 120 40 112 40 100 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.3" />
          {/* герб на груди */}
          <path d="M56 70 L68 70 M62 64 V84" stroke={color} strokeWidth="1.4" opacity="0.6" />
          <path d="M62 72 L66 78 L62 84 L58 78 Z" fill={color} opacity="0.5" className="eye-pulse" />
          <g filter={`url(#${glow.id})`}>
            <path d="M88 96 L104 22 L108 24 L94 98 Z" fill={color} fillOpacity="0.85" />
            {/* блик на клинке */}
            <path d="M99 40 L103 26 L105 28 L101 44 Z" fill="#ffffff" opacity="0.75" className="eye-pulse" />
            <path d="M84 94 L98 100" stroke={color} strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Кайсель: виверна ────────────────────────────────────────────────────────
function Kaisel({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <g className="wing-flap">
            <path d="M56 74 C36 44 18 34 6 38 C18 48 26 62 30 78 C40 84 50 82 56 78 Z" fill={BODY} stroke={color} strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M14 42 L30 62 M22 40 L36 66" stroke={color} strokeOpacity="0.35" strokeWidth="0.9" />
          </g>
          <g className="wing-flap" style={{ animationDelay: '-0.9s' }}>
            <path d="M64 74 C84 44 102 34 114 38 C102 48 94 62 90 78 C80 84 70 82 64 78 Z" fill={BODY} stroke={color} strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M106 42 L90 62 M98 40 L84 66" stroke={color} strokeOpacity="0.35" strokeWidth="0.9" />
          </g>
          <path d="M50 70 C50 60 55 54 60 54 C65 54 70 60 70 70 L72 100 C72 112 66 120 60 120 C54 120 48 112 48 100 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.3" />
          {/* чешуя */}
          <path d="M52 80 H68 M51 90 H69 M52 100 H68" stroke={color} strokeOpacity="0.25" strokeWidth="0.8" />
          <path d="M56 56 C54 44 56 34 62 28 C68 34 70 44 68 56 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
          <path d="M62 28 L66 18 L70 28 Z" fill={BODY} stroke={color} strokeOpacity="0.5" strokeWidth="0.9" />
          <Eyes glow={glow.id} color={color} x={57} y={40} w={4} h={2.4} gap={7} />
          <path className="tail-swish" d="M60 118 C66 128 76 134 88 132 C78 138 66 136 58 128 Z" fill={BODY} stroke={color} strokeOpacity="0.45" strokeWidth="1" />
          <path d="M88 132 L96 128 L92 136 Z" fill={color} opacity="0.8" filter={`url(#${glow.id})`} />
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Владыка Теней: сам Монарх ───────────────────────────────────────────────
function Monarch({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <ellipse cx="60" cy="86" rx="50" ry="60" fill={color} opacity="0.1" className="eye-pulse" />
      <Smoke color={color} />
      <Stage>
        <g className="shadow-breathe">
          <path className="cape-sway" d="M38 56 C26 86 24 112 32 134 L50 126 C44 102 44 78 50 58 Z" fill="#120820" stroke={color} strokeOpacity="0.4" strokeWidth="1.1" />
          <path className="cape-sway" d="M82 56 C94 86 96 112 88 134 L70 126 C76 102 76 78 70 58 Z" fill="#120820" stroke={color} strokeOpacity="0.4" strokeWidth="1.1" style={{ animationDelay: '-1.8s' }} />
          {/* корона теней */}
          <g fill={color} opacity="0.8" filter={`url(#${glow.id})`} className="flame-flicker">
            <path d="M48 26 L46 14 L52 24 Z" />
            <path d="M56 22 L56 8 L61 22 Z" />
            <path d="M64 22 L68 10 L68 24 Z" />
            <path d="M72 26 L76 16 L74 26 Z" />
          </g>
          <path d="M46 40 C46 28 52 22 60 22 C68 22 74 28 74 40 L74 52 H46 Z" fill={BODY} stroke={color} strokeOpacity="0.6" strokeWidth="1.4" />
          <path d="M50 40 C54 34 66 34 70 40 L70 48 H50 Z" fill="#040208" />
          <Eyes glow={glow.id} color={color} x={52} y={42} w={6} h={2.8} gap={9} />
          <path d="M42 54 C42 50 50 48 60 48 C70 48 78 50 78 54 L82 100 C82 114 72 124 60 124 C48 124 38 114 38 100 Z" fill={BODY} stroke={color} strokeOpacity="0.55" strokeWidth="1.4" />
          <path d="M54 68 L66 68 M60 62 V86" stroke={color} strokeWidth="1.6" opacity="0.7" />
          <path d="M60 70 L65 78 L60 86 L55 78 Z" fill={color} opacity="0.6" className="eye-pulse" />
          <g filter={`url(#${glow.id})`}>
            <path d="M30 96 L20 62 L24 60 L34 94 Z" fill={color} fillOpacity="0.85" />
            <path d="M90 96 L100 62 L96 60 L86 94 Z" fill={color} fillOpacity="0.85" />
            <path d="M22 66 L24 62 L26 68 Z" fill="#ffffff" opacity="0.7" className="eye-pulse" />
            <path d="M98 66 L96 62 L94 68 Z" fill="#ffffff" opacity="0.7" className="eye-pulse" style={{ animationDelay: '-1.2s' }} />
          </g>
          <g fill={color} className="eye-pulse" filter={`url(#${glow.id})`}>
            <circle cx="26" cy="34" r="1.4" />
            <circle cx="94" cy="30" r="1.4" />
            <circle cx="18" cy="88" r="1.1" />
            <circle cx="102" cy="86" r="1.1" />
          </g>
        </g>
      </Stage>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

// ─── Заклинания ──────────────────────────────────────────────────────────────
function SpellArise({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <g className="flame-flicker" filter={`url(#${glow.id})`}>
        <path d="M60 150 C42 132 46 108 60 86 C74 108 78 132 60 150 Z" fill={color} fillOpacity="0.3" stroke={color} strokeWidth="1.4" />
        <path d="M60 144 C51 132 53 118 60 106 C67 118 69 132 60 144 Z" fill={color} opacity="0.7" />
        <path d="M60 138 C56 130 57 122 60 116 C63 122 64 130 60 138 Z" fill="#f4e8ff" opacity="0.8" />
      </g>
      <g className="soul-rise" style={{ animationDuration: '2.6s', animationIterationCount: 'infinite' }}>
        <circle cx="60" cy="82" r="4.5" fill={color} filter={`url(#${glow.id})`} />
        <path d="M55 88 L60 102 L65 88 Z" fill={color} opacity="0.6" />
      </g>
      <Eyes glow={glow.id} color={color} x={54} y={62} w={4.5} h={2.4} gap={8} />
      <Embers color={color} glow={glow.id} />
    </>
  );
}

function SpellCommand({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <g filter={`url(#${glow.id})`}>
        <path d="M58 142 L74 44 L78 46 L64 144 Z" fill={color} fillOpacity="0.85" />
        <path d="M71 60 L75 46 L77 48 L73 64 Z" fill="#ffffff" opacity="0.7" className="eye-pulse" />
        <path d="M52 136 L72 144" stroke={color} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M60 140 L64 150 L68 140" fill={color} opacity="0.8" />
      </g>
      <g stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" className="eye-pulse">
        <path d="M28 70 L40 80 L28 90" />
        <path d="M84 62 L96 72 L84 82" />
        <path d="M30 106 L42 116 L30 126" opacity="0.6" />
        <path d="M86 100 L98 110 L86 120" opacity="0.6" />
      </g>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

function SpellShield({ glow, color }) {
  return (
    <>
      <Backdrop wash={glow.wash} color={color} />
      <g filter={`url(#${glow.id})`}>
        <path d="M60 42 L96 60 L96 106 L60 134 L24 106 L24 60 Z" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="2.4" />
        <path d="M60 56 L84 68 L84 100 L60 118 L36 100 L36 68 Z" fill="none" stroke={color} strokeWidth="1.2" opacity="0.75" className="eye-pulse" />
        <path d="M60 72 L72 79 L72 95 L60 104 L48 95 L48 79 Z" fill={color} opacity="0.4" />
        <path d="M60 80 L66 86 L60 96 L54 86 Z" fill="#e8fdff" opacity="0.7" className="eye-pulse" />
        {/* руны по кромке */}
        <path d="M60 42 L96 60 L96 106 L60 134 L24 106 L24 60 Z" fill="none" stroke={color} strokeWidth="0.6" strokeDasharray="3 4" opacity="0.8" className="rune-flow" />
      </g>
      <Embers color={color} glow={glow.id} />
    </>
  );
}

const SCENES = {
  wolf: Wolf,
  iron: Iron,
  hound: Hound,
  igris: Igris,
  tank: Tank,
  baruka: Baruka,
  tusk: Tusk,
  beru: Beru,
  kaisel: Kaisel,
  monarch: Monarch,
  'spell-arise': SpellArise,
  'spell-command': SpellCommand,
  'spell-shield': SpellShield,
};

const COLORS = {
  wolf: '#8f6fff', iron: '#5f8fff', hound: '#ff5d8a', igris: '#ff2d78',
  tank: '#7df9ff', baruka: '#9adfff', tusk: '#b026ff', beru: '#7fff2d',
  kaisel: '#ffd700', monarch: '#b026ff',
  'spell-arise': '#b026ff', 'spell-command': '#ff2d78', 'spell-shield': '#00f0ff',
};

export function ShadowArt({ art, className = '' }) {
  const raw = useId().replace(/:/g, '');
  const glow = { id: `sg-${raw}`, wash: `sw-${raw}` };
  const color = COLORS[art] || '#8f6fff';
  const Scene = SCENES[art] || Wolf;
  return (
    <svg viewBox="0 0 120 180" className={`h-full w-full ${className}`} aria-hidden>
      <Defs glow={glow.id} wash={glow.wash} color={color} />
      <Scene glow={glow} color={color} />
    </svg>
  );
}
