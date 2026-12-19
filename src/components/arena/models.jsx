import { useId } from 'react';

/** Охотник сверху: плащ, капюшон, глаза и клинок смотрят вправо. Поворот задаёт курс. */
export function HunterModel() {
  const raw = useId().replace(/:/g, '');
  const glow = `hg-${raw}`;
  const cloth = `hc-${raw}`;
  const blade = `hb-${raw}`;

  return (
    <svg viewBox="0 0 64 64" className="h-[124%] w-[124%] overflow-visible" style={{ margin: '-12%' }}>
      <defs>
        <linearGradient id={cloth} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4d6ea3" />
          <stop offset="0.5" stopColor="#243656" />
          <stop offset="1" stopColor="#152033" />
        </linearGradient>
        <linearGradient id={blade} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8fdff" />
          <stop offset="0.45" stopColor="#7df9ff" />
          <stop offset="1" stopColor="#00b8d4" />
        </linearGradient>
        <filter id={glow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.1" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="32" cy="34" rx="22" ry="20" fill="#00f0ff" opacity="0.14" />
      <ellipse cx="30" cy="54" rx="16" ry="4.5" fill="#000" opacity="0.55" />

      <path
        d="M30 16 C18 18 11 28 12 40 C13 50 22 57 32 56 C24 50 22 38 23 26 C24 18 26 15 30 16Z"
        fill={`url(#${cloth})`}
        stroke="#7df9ff"
        strokeWidth="1.3"
      />
      <path d="M22 28 C18 34 18 44 24 50" fill="none" stroke="#9aefff" strokeWidth="1" />

      <path
        d="M22 24 C20 36 22 48 30 53 L42 50 C48 40 48 28 42 20 C36 16 28 18 22 24Z"
        fill="#243656"
        stroke="#b8f7ff"
        strokeWidth="1.15"
      />
      <path d="M26 26 L24 40 L30 46 L32 30Z" fill="#3a5278" />

      <path
        d="M34 14 C30 16 28 24 29 32 C30 42 38 48 46 46 C54 44 58 34 56 26 C54 16 46 12 40 12 C38 12 36 13 34 14Z"
        fill="#162033"
        stroke="#00f0ff"
        strokeWidth="1.6"
      />
      <path d="M36 20 C34 26 35 36 40 40 C48 42 54 34 52 26 C50 18 44 16 40 16 C38 16 37 17 36 20Z" fill="#05070e" />

      <g filter={`url(#${glow})`} fill="#00f0ff">
        <path d="M42 24 L52 22.2 L52 25 L42 26.6Z" />
        <path d="M42 31 L52 29.2 L52 32 L42 33.6Z" />
      </g>

      <circle cx="33" cy="38" r="2.1" fill="#00f0ff" />
      <circle cx="33" cy="38" r="3.4" fill="#00f0ff" opacity="0.25" />

      <path d="M18 30 L14 36 L20 38Z" fill="#18243a" stroke="#00f0ff" strokeOpacity="0.35" strokeWidth="0.6" />

      <g filter={`url(#${glow})`}>
        <path d="M44 36 L62 20 L59.5 18.2 L41.5 34.2Z" fill={`url(#${blade})`} />
        <path d="M41 38 L47 32 L49.2 34.2 L43.2 40.2Z" fill="#d7f7ff" />
        <path d="M39 40 L46 33" stroke="#e8c56b" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Тень на клетке: туша, когти и красные глаза. */
export function ShadeModel() {
  const raw = useId().replace(/:/g, '');
  const glow = `sg-${raw}`;
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full overflow-visible">
      <defs>
        <filter id={glow} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <ellipse cx="32" cy="50" rx="16" ry="5" fill="#000" opacity="0.45" />
      <path
        d="M32 12 C20 14 12 24 12 36 C12 48 20 56 32 56 C44 56 52 48 52 36 C52 24 44 14 32 12Z"
        fill="#140814"
        stroke="#ff2d55"
        strokeOpacity="0.75"
        strokeWidth="1.2"
      />
      <path d="M18 34 C14 28 16 20 22 18" fill="none" stroke="#ff2d55" strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M46 34 C50 28 48 20 42 18" fill="none" stroke="#ff2d55" strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M20 46 L14 54 M26 48 L24 56 M38 48 L40 56 M44 46 L50 54" stroke="#ff5a78" strokeWidth="1.3" strokeLinecap="round" />
      <g filter={`url(#${glow})`}>
        <path d="M22 30 L30 28 L30 33 L22 34Z" fill="#ff2d55" />
        <path d="M42 30 L34 28 L34 33 L42 34Z" fill="#ff2d55" />
      </g>
      <path d="M30 38 Q32 42 34 38" fill="none" stroke="#ff2d55" strokeOpacity="0.7" strokeWidth="1" />
    </svg>
  );
}

export function CrystalModel() {
  const raw = useId().replace(/:/g, '');
  const fill = `cr-${raw}`;
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full overflow-visible">
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4d2" />
          <stop offset="0.4" stopColor="#ffb020" />
          <stop offset="1" stopColor="#c46a00" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="50" rx="10" ry="3.5" fill="#ffb020" opacity="0.35" />
      <path d="M32 8 L46 22 L40 50 L24 50 L18 22Z" fill={`url(#${fill})`} stroke="#ffe7ad" strokeWidth="1" />
      <path d="M32 8 L32 50" stroke="#fff6dd" strokeOpacity="0.7" strokeWidth="1" />
      <path d="M18 22 L46 22" stroke="#fff6dd" strokeOpacity="0.45" strokeWidth="0.8" />
      <path d="M26 14 L30 20 L28 18Z" fill="#fff" opacity="0.8" />
    </svg>
  );
}

export function GateModel() {
  return (
    <div className="relative flex h-[84%] w-[84%] items-center justify-center">
      <div className="spin-slow absolute inset-0 rounded-full border border-dashed border-vital/80" style={{ boxShadow: '0 0 12px rgba(0,255,157,0.35)' }} />
      <div className="spin-slower absolute inset-[5px] rounded-full border border-vital/50" />
      <div className="absolute inset-[11px] rounded-full bg-vital/25" style={{ boxShadow: 'inset 0 0 12px rgba(0,255,157,0.65)' }} />
      <svg viewBox="0 0 32 32" className="relative h-1/2 w-1/2">
        <path d="M16 4 L20 16 L16 28 L12 16Z" fill="#d9fff0" opacity="0.9" />
      </svg>
    </div>
  );
}

export function SlashArc() {
  return (
    <svg viewBox="0 0 64 64" className="slash-arc pointer-events-none absolute inset-0 overflow-visible">
      <path d="M36 12 Q64 32 36 52" fill="none" stroke="#e8fdff" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 18 Q56 32 30 46" fill="none" stroke="#00f0ff" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

export function AshBurst() {
  return (
    <svg viewBox="0 0 64 64" className="ash-burst h-[70%] w-[70%]">
      <path d="M32 8 L34 28 L56 32 L34 36 L32 56 L30 36 L8 32 L30 28Z" fill="#ff2d55" opacity="0.85" />
    </svg>
  );
}
