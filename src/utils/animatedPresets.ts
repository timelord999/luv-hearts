export interface AnimatedAvatarPreset {
  id: string;
  label: string;
  subtitle: string;
  src: string;
}

function toSvgDataUrl(svg: string): string {
  const compact = svg.replace(/\s+/g, ' ').trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(compact)}`;
}

const SPARKLING_HEARTS_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff4d8d"/>
      <stop offset="50%" stop-color="#e11d48"/>
      <stop offset="100%" stop-color="#9d174d"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="48%" r="42%">
      <stop offset="0%" stop-color="#ffe4ec" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#e11d48" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="200" height="200" fill="url(#bg)"/>
  <circle cx="100" cy="96" r="78" fill="url(#glow)">
    <animate attributeName="r" values="62;86;62" dur="1.8s" repeatCount="indefinite"/>
  </circle>
  <g transform="translate(100 102)">
    <g>
      <animateTransform attributeName="transform" type="scale" values="0.92;1.1;0.92;1.04;0.92" dur="1.4s" repeatCount="indefinite"/>
      <path d="M0,40 C-48,10 -56,-26 -30,-42 C-14,-51 0,-36 0,-26 C0,-36 14,-51 30,-42 C56,-26 48,10 0,40 Z" fill="#fff1f2" stroke="#fecdd3" stroke-width="4"/>
      <path d="M-20,-24 C-28,-22 -30,-10 -24,-4" fill="none" stroke="#fda4af" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
    </g>
  </g>
  <g fill="#fde047">
    <path d="M40 44 L43 52 L51 55 L43 58 L40 66 L37 58 L29 55 L37 52 Z">
      <animate attributeName="opacity" values="0.2;1;0.2" dur="1.6s" repeatCount="indefinite"/>
    </path>
    <path d="M162 48 L165 55 L172 58 L165 61 L162 68 L159 61 L152 58 L159 55 Z">
      <animate attributeName="opacity" values="1;0.15;1" dur="1.3s" repeatCount="indefinite"/>
    </path>
    <path d="M150 144 L152 150 L158 152 L152 154 L150 160 L148 154 L142 152 L148 150 Z">
      <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite"/>
    </path>
  </g>
  <path d="M44 150 C34 143 32 135 38 131 C41 129 44 132 44 134 C44 132 47 129 50 131 C56 135 54 143 44 150 Z" fill="#fbcfe8">
    <animateTransform attributeName="transform" type="translate" values="0,12;0,-26" dur="2.6s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;0.95;0" dur="2.6s" repeatCount="indefinite"/>
  </path>
  <path d="M156 122 C148 117 146 111 151 108 C153 106 156 109 156 111 C156 109 159 106 161 108 C166 111 164 117 156 122 Z" fill="#fff1f2">
    <animateTransform attributeName="transform" type="translate" values="0,16;0,-34" dur="3.1s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;0.9;0" dur="3.1s" repeatCount="indefinite"/>
  </path>
</svg>
`;

const NEON_PULSE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <radialGradient id="nbg" cx="50%" cy="50%" r="70%">
      <stop offset="0%" stop-color="#1e1b4b"/>
      <stop offset="100%" stop-color="#09090b"/>
    </radialGradient>
    <linearGradient id="neon" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="50%" stop-color="#a855f7"/>
      <stop offset="100%" stop-color="#fb7185"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" fill="url(#nbg)"/>
  <circle cx="100" cy="100" r="24" fill="none" stroke="#22d3ee" stroke-width="4">
    <animate attributeName="r" values="24;88" dur="2s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.95;0" dur="2s" repeatCount="indefinite"/>
  </circle>
  <circle cx="100" cy="100" r="24" fill="none" stroke="#ec4899" stroke-width="4">
    <animate attributeName="r" values="24;88" dur="2s" begin="1s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.95;0" dur="2s" begin="1s" repeatCount="indefinite"/>
  </circle>
  <circle cx="100" cy="100" r="56" fill="none" stroke="url(#neon)" stroke-width="6">
    <animate attributeName="stroke-dasharray" values="18 14;32 10;18 14" dur="3s" repeatCount="indefinite"/>
    <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="6s" repeatCount="indefinite"/>
  </circle>
  <path d="M100 128 C68 106 60 80 78 68 C89 60 100 72 100 78 C100 72 111 60 122 68 C140 80 132 106 100 128 Z" fill="none" stroke="#67e8f9" stroke-width="5" stroke-linejoin="round">
    <animate attributeName="stroke" values="#67e8f9;#f472b6;#c084fc;#67e8f9" dur="2.4s" repeatCount="indefinite"/>
  </path>
  <path d="M100 120 C75 103 69 83 83 74 C91 68 100 77 100 82 C100 77 109 68 117 74 C131 83 125 103 100 120 Z" fill="url(#neon)" opacity="0.85">
    <animate attributeName="opacity" values="0.65;1;0.65" dur="1.2s" repeatCount="indefinite"/>
  </path>
</svg>
`;

const WAVING_CAT_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="cbg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde68a"/>
      <stop offset="100%" stop-color="#fbcfe8"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" fill="url(#cbg)"/>
  <circle cx="100" cy="112" r="72" fill="#fffbeb" opacity="0.55"/>
  <!-- Waving Paw -->
  <g transform="translate(148 134)">
    <g>
      <animateTransform attributeName="transform" type="rotate" values="-18;24;-18" dur="0.9s" repeatCount="indefinite"/>
      <ellipse cx="0" cy="-16" rx="14" ry="20" fill="#ffffff" stroke="#334155" stroke-width="3.5"/>
      <circle cx="0" cy="-21" r="4.5" fill="#fb7185"/>
      <circle cx="-6" cy="-28" r="2.6" fill="#fb7185"/>
      <circle cx="0" cy="-30" r="2.6" fill="#fb7185"/>
      <circle cx="6" cy="-28" r="2.6" fill="#fb7185"/>
    </g>
  </g>
  <!-- Ears -->
  <polygon points="56,88 62,40 94,70" fill="#ffffff" stroke="#334155" stroke-width="3.5" stroke-linejoin="round"/>
  <polygon points="65,80 68,54 86,70" fill="#fda4af"/>
  <polygon points="144,88 138,40 106,70" fill="#ffffff" stroke="#334155" stroke-width="3.5" stroke-linejoin="round"/>
  <polygon points="135,80 132,54 114,70" fill="#fda4af"/>
  <!-- Head -->
  <ellipse cx="100" cy="114" rx="52" ry="44" fill="#ffffff" stroke="#334155" stroke-width="3.5"/>
  <!-- Blush -->
  <ellipse cx="66" cy="122" rx="10" ry="6" fill="#fda4af" opacity="0.7"/>
  <ellipse cx="134" cy="122" rx="10" ry="6" fill="#fda4af" opacity="0.7"/>
  <!-- Eyes (blinking) -->
  <ellipse cx="80" cy="108" rx="6" ry="7" fill="#1e293b">
    <animate attributeName="ry" values="7;7;1;7;7" keyTimes="0;0.42;0.48;0.54;1" dur="3.4s" repeatCount="indefinite"/>
  </ellipse>
  <ellipse cx="120" cy="108" rx="6" ry="7" fill="#1e293b">
    <animate attributeName="ry" values="7;7;1;7;7" keyTimes="0;0.42;0.48;0.54;1" dur="3.4s" repeatCount="indefinite"/>
  </ellipse>
  <circle cx="82" cy="105" r="2" fill="#ffffff"/>
  <circle cx="122" cy="105" r="2" fill="#ffffff"/>
  <!-- Nose & Mouth -->
  <polygon points="95,118 105,118 100,124" fill="#e11d48"/>
  <path d="M90 126 Q95 133 100 124 Q105 133 110 126" fill="none" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
  <!-- Whiskers -->
  <line x1="40" y1="112" x2="62" y2="115" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="40" y1="124" x2="62" y2="122" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="138" y1="115" x2="160" y2="112" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="138" y1="122" x2="160" y2="124" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>
  <!-- Floating little heart -->
  <path d="M40 54 C33 49 32 43 36 40 C38 39 40 41 40 43 C40 41 42 39 44 40 C48 43 47 49 40 54 Z" fill="#e11d48">
    <animateTransform attributeName="transform" type="translate" values="0,4;0,-10;0,4" dur="1.8s" repeatCount="indefinite"/>
  </path>
</svg>
`;

const CYBER_GLITCH_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect width="200" height="200" fill="#09090b"/>
  <!-- Retro grid -->
  <g stroke="#1e293b" stroke-width="1">
    <line x1="0" y1="40" x2="200" y2="40"/>
    <line x1="0" y1="80" x2="200" y2="80"/>
    <line x1="0" y1="120" x2="200" y2="120"/>
    <line x1="0" y1="160" x2="200" y2="160"/>
    <line x1="40" y1="0" x2="40" y2="200"/>
    <line x1="80" y1="0" x2="80" y2="200"/>
    <line x1="120" y1="0" x2="120" y2="200"/>
    <line x1="160" y1="0" x2="160" y2="200"/>
  </g>
  <!-- RGB split diamonds -->
  <polygon points="100,42 156,100 100,158 44,100" fill="none" stroke="#22d3ee" stroke-width="6">
    <animateTransform attributeName="transform" type="translate" values="-4,0;5,-1;-2,1;-4,0" dur="0.7s" repeatCount="indefinite"/>
  </polygon>
  <polygon points="100,42 156,100 100,158 44,100" fill="none" stroke="#f43f5e" stroke-width="6">
    <animateTransform attributeName="transform" type="translate" values="4,0;-5,1;2,-1;4,0" dur="0.65s" repeatCount="indefinite"/>
  </polygon>
  <polygon points="100,48 148,100 100,152 52,100" fill="#18181b" stroke="#ffffff" stroke-width="3.5"/>
  <!-- Glitch heart inside -->
  <path d="M100 124 C76 107 70 86 84 77 C92 72 100 80 100 84 C100 80 108 72 116 77 C130 86 124 107 100 124 Z" fill="#22d3ee" opacity="0.85">
    <animateTransform attributeName="transform" type="translate" values="-3,0;3,0;-1,0;-3,0" dur="0.5s" repeatCount="indefinite"/>
  </path>
  <path d="M100 124 C76 107 70 86 84 77 C92 72 100 80 100 84 C100 80 108 72 116 77 C130 86 124 107 100 124 Z" fill="#f43f5e" opacity="0.9">
    <animateTransform attributeName="transform" type="translate" values="2,0;-2,0;1,0;2,0" dur="0.45s" repeatCount="indefinite"/>
  </path>
  <!-- Moving scanline bars -->
  <rect x="0" y="20" width="200" height="8" fill="#22d3ee" opacity="0.28">
    <animate attributeName="y" values="0;192;0" dur="2.1s" repeatCount="indefinite"/>
  </rect>
  <rect x="18" y="96" width="164" height="5" fill="#f43f5e" opacity="0.55">
    <animate attributeName="x" values="-18;38;-8;18" dur="0.55s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;0.75;0.2;0.7;0" dur="0.8s" repeatCount="indefinite"/>
  </rect>
</svg>
`;

const FLOATING_STARS_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="60%" stop-color="#1d4ed8"/>
      <stop offset="100%" stop-color="#6d28d9"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" fill="url(#sky)"/>
  <!-- Moon halo -->
  <circle cx="100" cy="96" r="54" fill="#fef08a" opacity="0.14">
    <animate attributeName="r" values="48;60;48" dur="3s" repeatCount="indefinite"/>
  </circle>
  <!-- Crescent Moon -->
  <path d="M114 58 A36 36 0 1 0 140 120 A29 29 0 1 1 114 58 Z" fill="#fef08a"/>
  <!-- Twinkling Stars -->
  <g fill="#fde047">
    <polygon points="48,38 52,50 64,50 54,58 58,70 48,62 38,70 42,58 32,50 44,50">
      <animate attributeName="opacity" values="0.35;1;0.35" dur="1.8s" repeatCount="indefinite"/>
      <animateTransform attributeName="transform" type="translate" values="0,4;0,-6;0,4" dur="2.8s" repeatCount="indefinite"/>
    </polygon>
    <polygon points="158,42 161,51 170,51 163,57 166,66 158,60 150,66 153,57 146,51 155,51" fill="#fbcfe8">
      <animate attributeName="opacity" values="1;0.3;1" dur="1.5s" repeatCount="indefinite"/>
      <animateTransform attributeName="transform" type="translate" values="0,-4;0,6;0,-4" dur="3s" repeatCount="indefinite"/>
    </polygon>
    <polygon points="56,142 59,150 68,150 61,156 64,164 56,158 48,164 51,156 44,150 53,150" fill="#ffffff">
      <animate attributeName="opacity" values="0.25;1;0.25" dur="2.1s" repeatCount="indefinite"/>
    </polygon>
    <polygon points="150,146 154,158 166,158 156,165 160,176 150,169 140,176 144,165 134,158 146,158">
      <animate attributeName="opacity" values="0.9;0.2;0.9" dur="1.7s" repeatCount="indefinite"/>
      <animateTransform attributeName="transform" type="translate" values="0,5;0,-7;0,5" dur="2.6s" repeatCount="indefinite"/>
    </polygon>
  </g>
  <!-- Drifting sparkles -->
  <circle cx="96" cy="148" r="3" fill="#ffffff">
    <animate attributeName="opacity" values="0;1;0" dur="1.4s" repeatCount="indefinite"/>
  </circle>
  <circle cx="34" cy="96" r="2.5" fill="#fef08a">
    <animate attributeName="opacity" values="1;0.1;1" dur="1.9s" repeatCount="indefinite"/>
  </circle>
</svg>
`;

const FLAMING_HEART_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <radialGradient id="fbg" cx="50%" cy="62%" r="65%">
      <stop offset="0%" stop-color="#991b1b"/>
      <stop offset="65%" stop-color="#450a0a"/>
      <stop offset="100%" stop-color="#0f0709"/>
    </radialGradient>
    <linearGradient id="flame1" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#dc2626"/>
      <stop offset="55%" stop-color="#f97316"/>
      <stop offset="100%" stop-color="#fde047"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" fill="url(#fbg)"/>
  <!-- Outer Flame -->
  <path d="M100 20 C118 46 146 66 144 108 C142 142 124 166 100 172 C76 166 58 142 56 108 C54 66 82 46 100 20 Z" fill="url(#flame1)">
    <animate attributeName="d" values="M100 20 C118 46 146 66 144 108 C142 142 124 166 100 172 C76 166 58 142 56 108 C54 66 82 46 100 20 Z;M102 12 C126 42 152 68 146 110 C142 142 124 166 100 172 C76 166 58 142 54 110 C48 68 78 42 102 12 Z;M98 24 C114 48 144 64 144 108 C142 142 124 166 100 172 C76 166 58 142 56 108 C56 64 84 48 98 24 Z;M100 20 C118 46 146 66 144 108 C142 142 124 166 100 172 C76 166 58 142 56 108 C54 66 82 46 100 20 Z" dur="0.9s" repeatCount="indefinite"/>
  </path>
  <!-- Inner Flame -->
  <path d="M100 50 C114 70 130 88 128 118 C126 142 114 156 100 160 C86 156 74 142 72 118 C70 88 86 70 100 50 Z" fill="#fef08a" opacity="0.9">
    <animateTransform attributeName="transform" type="scale" values="1,1;0.96,1.06;1,1" additive="sum" dur="0.65s" repeatCount="indefinite"/>
  </path>
  <!-- Beating Crimson Heart -->
  <g transform="translate(100 120)">
    <g>
      <animateTransform attributeName="transform" type="scale" values="0.93;1.08;0.93" dur="1.1s" repeatCount="indefinite"/>
      <path d="M0,34 C-38,10 -44,-18 -23,-30 C-10,-38 0,-26 0,-18 C0,-26 10,-38 23,-30 C44,-18 38,10 0,34 Z" fill="#e11d48" stroke="#fff1f2" stroke-width="3.5"/>
    </g>
  </g>
  <!-- Rising Embers -->
  <circle cx="72" cy="120" r="3.5" fill="#fef08a">
    <animate attributeName="cy" values="130;32" dur="1.6s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;1;0" dur="1.6s" repeatCount="indefinite"/>
  </circle>
  <circle cx="132" cy="118" r="3" fill="#fdba74">
    <animate attributeName="cy" values="134;26" dur="1.9s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0;1;0" dur="1.9s" repeatCount="indefinite"/>
  </circle>
</svg>
`;

export const ANIMATED_AVATAR_PRESETS: AnimatedAvatarPreset[] = [
  {
    id: 'sparkling-hearts',
    label: 'Sparkling Hearts',
    subtitle: 'Beating heart & sparkles',
    src: toSvgDataUrl(SPARKLING_HEARTS_SVG),
  },
  {
    id: 'neon-pulse',
    label: 'Neon Pulse',
    subtitle: 'Glowing electric rings',
    src: toSvgDataUrl(NEON_PULSE_SVG),
  },
  {
    id: 'waving-cat',
    label: 'Cute Waving Cat',
    subtitle: 'Friendly waving paw',
    src: toSvgDataUrl(WAVING_CAT_SVG),
  },
  {
    id: 'cyber-glitch',
    label: 'Cyber Glitch',
    subtitle: 'RGB split scanlines',
    src: toSvgDataUrl(CYBER_GLITCH_SVG),
  },
  {
    id: 'floating-stars',
    label: 'Floating Stars',
    subtitle: 'Drifting night sky',
    src: toSvgDataUrl(FLOATING_STARS_SVG),
  },
  {
    id: 'flaming-heart',
    label: 'Flaming Heart',
    subtitle: 'Hot flickering flames',
    src: toSvgDataUrl(FLAMING_HEART_SVG),
  },
];
