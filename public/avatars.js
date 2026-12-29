(function (global) {
  'use strict';

  const AVATAR_COUNT = 10;
  let clipCounter = 0;

  const STROKE = '#0d2357';

  function baseFace(skin, cheek, hairBack, hairFront, eyes, mouth, shirt, accessory) {
    return `
      ${hairBack || ''}
      <!-- Shoulders & Shirt -->
      <path d="M18 104 C20 79, 34 72, 50 72 C66 72, 80 79, 82 104 Z" fill="${shirt}" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
      <!-- Neck -->
      <path d="M42 64 L42 75 C42 80, 58 80, 58 75 L58 64 Z" fill="${skin}" stroke="${STROKE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M43 66 Q50 72 57 66" fill="none" stroke="rgba(13,35,87,0.16)" stroke-width="3" stroke-linecap="round"/>
      <!-- Ears -->
      <circle cx="24" cy="49" r="7.2" fill="${skin}" stroke="${STROKE}" stroke-width="3"/>
      <circle cx="76" cy="49" r="7.2" fill="${skin}" stroke="${STROKE}" stroke-width="3"/>
      <circle cx="24.5" cy="49.5" r="3" fill="${cheek}" opacity="0.45"/>
      <circle cx="75.5" cy="49.5" r="3" fill="${cheek}" opacity="0.45"/>
      <!-- Head -->
      <ellipse cx="50" cy="46" rx="25" ry="26" fill="${skin}" stroke="${STROKE}" stroke-width="3.2"/>
      <!-- Rosy Cheeks -->
      <ellipse cx="34.5" cy="54.5" rx="5.2" ry="3.2" fill="${cheek}" opacity="0.55"/>
      <ellipse cx="65.5" cy="54.5" rx="5.2" ry="3.2" fill="${cheek}" opacity="0.55"/>
      ${eyes}
      ${mouth}
      ${hairFront || ''}
      ${accessory || ''}
    `;
  }

  function happyEyes() {
    return `
      <!-- Eyes -->
      <ellipse cx="40.5" cy="46.5" rx="4.2" ry="4.8" fill="${STROKE}"/>
      <ellipse cx="59.5" cy="46.5" rx="4.2" ry="4.8" fill="${STROKE}"/>
      <circle cx="42" cy="44.8" r="1.7" fill="#ffffff"/>
      <circle cx="61" cy="44.8" r="1.7" fill="#ffffff"/>
      <!-- Brows -->
      <path d="M35 38.5 Q40.5 35.5 45.5 38" fill="none" stroke="${STROKE}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M54.5 38 Q59.5 35.5 65 38.5" fill="none" stroke="${STROKE}" stroke-width="2.6" stroke-linecap="round"/>
    `;
  }

  function lashEyes() {
    return `
      <ellipse cx="40.5" cy="47" rx="4.3" ry="4.9" fill="${STROKE}"/>
      <ellipse cx="59.5" cy="47" rx="4.3" ry="4.9" fill="${STROKE}"/>
      <circle cx="42" cy="45.2" r="1.7" fill="#ffffff"/>
      <circle cx="61" cy="45.2" r="1.7" fill="#ffffff"/>
      <path d="M35.5 44 L33 41.5 M37 42.5 L35.5 39.8" stroke="${STROKE}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M64.5 44 L67 41.5 M63 42.5 L64.5 39.8" stroke="${STROKE}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M35.5 38 Q40.5 35.5 45 38" fill="none" stroke="${STROKE}" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M55 38 Q59.5 35.5 64.5 38" fill="none" stroke="${STROKE}" stroke-width="2.3" stroke-linecap="round"/>
    `;
  }

  const AVATARS = [
    // 0: Spiky Sunny Boy
    {
      bg: '#4fc3f7',
      bgAccent: '#81d4fa',
      draw: () =>
        baseFace(
          '#ffd7b5',
          '#ff8a80',
          '',
          `<path d="M23 44 C20 23, 35 12, 52 13 C67 14, 80 25, 77 44 C73 35, 67 28, 59 30 C56 22, 47 21, 41 29 C34 25, 28 31, 23 44 Z" fill="#6d4c41" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <path d="M40 16 L46 8 L54 15 L63 9 L66 18" fill="#6d4c41" stroke="${STROKE}" stroke-width="3" stroke-linejoin="round"/>`,
          happyEyes(),
          `<path d="M40 57 Q50 67 60 57 Z" fill="#ffffff" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
           <path d="M43 61.5 Q50 64.5 57 61.5" fill="#ff707a" stroke="none"/>`,
          '#ff5252',
          `<path d="M37 74 Q50 84 63 74" fill="none" stroke="#ffd54f" stroke-width="4" stroke-linecap="round"/>`
        ),
    },
    // 1: Purple Bob & Hairclip
    {
      bg: '#ff8fb1',
      bgAccent: '#ffb3c8',
      draw: () =>
        baseFace(
          '#ffe0c7',
          '#ff7597',
          `<path d="M18 68 C16 32, 26 14, 50 14 C74 14, 84 32, 82 68 C78 73, 66 75, 50 75 C34 75, 22 73, 18 68 Z" fill="#7e57c2" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>`,
          `<path d="M23 45 C22 25, 34 15, 50 15 C66 15, 78 25, 77 45 C71 33, 63 29, 55 31 C49 27, 38 30, 32 37 C27 38, 25 41, 23 45 Z" fill="#7e57c2" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <path d="M62 24 C67 22, 72 26, 70 31" fill="none" stroke="#b39ddb" stroke-width="3" stroke-linecap="round"/>`,
          lashEyes(),
          `<path d="M42 58 Q46 62 50 58 Q54 62 58 58" fill="none" stroke="${STROKE}" stroke-width="2.6" stroke-linecap="round"/>`,
          '#26c6da',
          `<rect x="61" y="29" width="11" height="5.5" rx="2.7" transform="rotate(24 66 31)" fill="#ffeb3b" stroke="${STROKE}" stroke-width="2.3"/>
           <path d="M36 75 Q50 86 64 75" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>`
        ),
    },
    // 2: Skater with Backwards Orange Cap & Cool Shades
    {
      bg: '#9be15d',
      bgAccent: '#c4f096',
      draw: () =>
        baseFace(
          '#f2c29b',
          '#ff8a65',
          `<path d="M19 36 L34 32 L34 40 L20 43 C15 44, 15 37, 19 36 Z" fill="#ff7043" stroke="${STROKE}" stroke-width="3" stroke-linejoin="round"/>`,
          `<path d="M25 36 C25 18, 36 12, 50 12 C64 12, 75 18, 75 36 Z" fill="#ff7043" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <path d="M25 36 Q50 42 75 36" fill="none" stroke="${STROKE}" stroke-width="3" stroke-linecap="round"/>
           <circle cx="50" cy="12" r="3.4" fill="#ffffff" stroke="${STROKE}" stroke-width="2.5"/>
           <path d="M24 38 L29 44 L24 46 Z" fill="#3e2723" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
           <path d="M76 38 L71 44 L76 46 Z" fill="#3e2723" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>`,
          `<!-- Sunglasses -->
           <rect x="29" y="42" width="19" height="12" rx="5" fill="#1b263b" stroke="${STROKE}" stroke-width="2.8"/>
           <rect x="52" y="42" width="19" height="12" rx="5" fill="#1b263b" stroke="${STROKE}" stroke-width="2.8"/>
           <line x1="48" y1="47" x2="52" y2="47" stroke="${STROKE}" stroke-width="3"/>
           <path d="M33 45 L39 45" stroke="rgba(255,255,255,0.65)" stroke-width="2.4" stroke-linecap="round"/>
           <path d="M56 45 L62 45" stroke="rgba(255,255,255,0.65)" stroke-width="2.4" stroke-linecap="round"/>`,
          `<path d="M43 59 Q51 64 59 56.5" fill="none" stroke="${STROKE}" stroke-width="2.8" stroke-linecap="round"/>`,
          '#00897b',
          `<path d="M42 74 L42 90 M58 74 L58 90" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>`
        ),
    },
    // 3: Curly Genius with Round Glasses
    {
      bg: '#ffd54f',
      bgAccent: '#ffe57f',
      draw: () =>
        baseFace(
          '#d89b72',
          '#ff8a80',
          `<circle cx="30" cy="28" r="10" fill="#4e342e" stroke="${STROKE}" stroke-width="3"/>
           <circle cx="70" cy="28" r="10" fill="#4e342e" stroke="${STROKE}" stroke-width="3"/>`,
          `<circle cx="34" cy="22" r="9.5" fill="#4e342e" stroke="${STROKE}" stroke-width="3"/>
           <circle cx="49" cy="18" r="11" fill="#4e342e" stroke="${STROKE}" stroke-width="3"/>
           <circle cx="65" cy="22" r="9.5" fill="#4e342e" stroke="${STROKE}" stroke-width="3"/>
           <path d="M26 30 C32 23, 68 23, 74 30 C64 33, 36 33, 26 30 Z" fill="#4e342e"/>`,
          happyEyes(),
          `<path d="M41 58 Q50 66 59 58" fill="none" stroke="${STROKE}" stroke-width="2.8" stroke-linecap="round"/>`,
          '#1565c0',
          `<circle cx="40.5" cy="46.5" r="8.8" fill="rgba(255,255,255,0.22)" stroke="#1e88e5" stroke-width="3"/>
           <circle cx="59.5" cy="46.5" r="8.8" fill="rgba(255,255,255,0.22)" stroke="#1e88e5" stroke-width="3"/>
           <line x1="49.3" y1="46.5" x2="50.7" y2="46.5" stroke="#1e88e5" stroke-width="3"/>
           <path d="M35 76 L50 86 L65 76" fill="none" stroke="#ffeb3b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`
        ),
    },
    // 4: Lavender Beanie Kid
    {
      bg: '#b388ff',
      bgAccent: '#d1b3ff',
      draw: () =>
        baseFace(
          '#ffe4cc',
          '#ff80ab',
          '',
          `<path d="M23 41 C26 34, 34 32, 39 38 C32 39, 26 42, 23 46 Z" fill="#ffca28" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
           <path d="M77 41 C74 34, 66 32, 61 38 C68 39, 74 42, 77 46 Z" fill="#ffca28" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
           <!-- Beanie -->
           <circle cx="50" cy="11" r="6.5" fill="#ffffff" stroke="${STROKE}" stroke-width="2.8"/>
           <path d="M23 36 C22 19, 34 13, 50 13 C66 13, 78 19, 77 36 Z" fill="#00bcd4" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <rect x="21" y="30" width="58" height="10.5" rx="5.2" fill="#26c6da" stroke="${STROKE}" stroke-width="3"/>
           <line x1="34" y1="30.5" x2="34" y2="40" stroke="${STROKE}" stroke-width="2"/>
           <line x1="50" y1="30.5" x2="50" y2="40" stroke="${STROKE}" stroke-width="2"/>
           <line x1="66" y1="30.5" x2="66" y2="40" stroke="${STROKE}" stroke-width="2"/>`,
          happyEyes(),
          `<path d="M42 58 Q50 65 58 58 Z" fill="#ff7085" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>`,
          '#ff7043',
          `<path d="M31 74 Q50 86 69 74 L67 85 Q50 94 33 85 Z" fill="#ffeb3b" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>`
        ),
    },
    // 5: Ginger Freckles
    {
      bg: '#ffb74d',
      bgAccent: '#ffd180',
      draw: () =>
        baseFace(
          '#ffebd6',
          '#ff8a80',
          `<circle cx="24" cy="40" r="10" fill="#ef6c00" stroke="${STROKE}" stroke-width="3"/>
           <circle cx="76" cy="40" r="10" fill="#ef6c00" stroke="${STROKE}" stroke-width="3"/>`,
          `<path d="M23 44 C20 22, 34 12, 50 13 C66 12, 80 22, 77 44 C72 30, 62 28, 52 33 C43 26, 30 30, 23 44 Z" fill="#ef6c00" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <path d="M36 22 Q48 16 61 23" fill="none" stroke="#ff9800" stroke-width="3" stroke-linecap="round"/>`,
          `<!-- Happy winking / bright eyes -->
           <ellipse cx="40.5" cy="46.5" rx="4.2" ry="4.8" fill="${STROKE}"/>
           <circle cx="42" cy="44.8" r="1.7" fill="#ffffff"/>
           <path d="M55 47 Q59.5 41.5 64 47" fill="none" stroke="${STROKE}" stroke-width="3.1" stroke-linecap="round"/>
           <path d="M35 38.5 Q40.5 35.5 45.5 38" fill="none" stroke="${STROKE}" stroke-width="2.5" stroke-linecap="round"/>
           <path d="M54.5 38 Q59.5 35.5 65 38.5" fill="none" stroke="${STROKE}" stroke-width="2.5" stroke-linecap="round"/>`,
          `<path d="M40 57.5 Q50 67.5 60 57.5" fill="none" stroke="${STROKE}" stroke-width="2.8" stroke-linecap="round"/>`,
          '#2e7d32',
          `<!-- Freckles -->
           <circle cx="32" cy="52.5" r="1.2" fill="#c66900"/>
           <circle cx="35.5" cy="54" r="1.1" fill="#c66900"/>
           <circle cx="33" cy="56" r="1.1" fill="#c66900"/>
           <circle cx="68" cy="52.5" r="1.2" fill="#c66900"/>
           <circle cx="64.5" cy="54" r="1.1" fill="#c66900"/>
           <circle cx="67" cy="56" r="1.1" fill="#c66900"/>
           <path d="M38 74 Q50 82 62 74" fill="none" stroke="#81c784" stroke-width="3.4" stroke-linecap="round"/>`
        ),
    },
    // 6: Sporty Afro Headband
    {
      bg: '#4dd0e1',
      bgAccent: '#80deea',
      draw: () =>
        baseFace(
          '#8d5524',
          '#e57373',
          `<circle cx="50" cy="31" r="27" fill="#261c1a" stroke="${STROKE}" stroke-width="3.2"/>`,
          `<path d="M23 39 C26 27, 74 27, 77 39 L76 31 C65 25, 35 25, 24 31 Z" fill="#ff3d47" stroke="${STROKE}" stroke-width="2.8" stroke-linejoin="round"/>
           <path d="M24 35 Q50 29 76 35" fill="none" stroke="#ffffff" stroke-width="2.6"/>`,
          `<!-- Confident eyes -->
           <ellipse cx="40.5" cy="47" rx="4.2" ry="4.6" fill="${STROKE}"/>
           <ellipse cx="59.5" cy="47" rx="4.2" ry="4.6" fill="${STROKE}"/>
           <circle cx="42" cy="45.3" r="1.6" fill="#ffffff"/>
           <circle cx="61" cy="45.3" r="1.6" fill="#ffffff"/>
           <path d="M34 39.5 L45.5 40.5" stroke="${STROKE}" stroke-width="2.8" stroke-linecap="round"/>
           <path d="M54.5 40.5 L66 39.5" stroke="${STROKE}" stroke-width="2.8" stroke-linecap="round"/>`,
          `<path d="M41 57.5 Q50 66 60 56.5" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
           <path d="M41 57.5 Q50 66 60 56.5" fill="none" stroke="${STROKE}" stroke-width="1.3" stroke-linecap="round"/>`,
          '#1a237e',
          `<path d="M36 74 L39 98 M64 74 L61 98" stroke="#ffeb3b" stroke-width="3.4" stroke-linecap="round"/>`
        ),
    },
    // 7: Space Buns Star Kid
    {
      bg: '#7986cb',
      bgAccent: '#9fa8da',
      draw: () =>
        baseFace(
          '#ffe0c4',
          '#ff80ab',
          `<circle cx="23" cy="24" r="11" fill="#283593" stroke="${STROKE}" stroke-width="3.2"/>
           <circle cx="77" cy="24" r="11" fill="#283593" stroke="${STROKE}" stroke-width="3.2"/>
           <path d="M29 30 C32 28, 35 31, 33 35" stroke="#ffeb3b" stroke-width="4" stroke-linecap="round"/>
           <path d="M71 30 C68 28, 65 31, 67 35" stroke="#ffeb3b" stroke-width="4" stroke-linecap="round"/>`,
          `<path d="M24 44 C22 25, 34 16, 50 16 C66 16, 78 25, 76 44 C72 34, 65 29, 57 31 C52 27, 48 27, 43 31 C35 29, 28 34, 24 44 Z" fill="#283593" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>`,
          lashEyes(),
          `<circle cx="50" cy="59.5" r="4.2" fill="#ff5277" stroke="${STROKE}" stroke-width="2.4"/>`,
          '#ec407a',
          `<path d="M66.5 52 L67.8 54.8 L70.8 55.1 L68.6 57.1 L69.2 60 L66.5 58.6 L63.8 60 L64.4 57.1 L62.2 55.1 L65.2 54.8 Z" fill="#ffeb3b" stroke="${STROKE}" stroke-width="1.3" stroke-linejoin="round"/>`
        ),
    },
    // 8: French Artist with Beret & Mustache
    {
      bg: '#69f0ae',
      bgAccent: '#a5f7cf',
      draw: () =>
        baseFace(
          '#fcd4b5',
          '#ff8a80',
          '',
          `<path d="M24 44 C23 32, 30 28, 34 34 C30 37, 26 40, 24 44 Z" fill="#3e2723" stroke="${STROKE}" stroke-width="2.6"/>
           <path d="M76 44 C77 32, 70 28, 66 34 C70 37, 74 40, 76 44 Z" fill="#3e2723" stroke="${STROKE}" stroke-width="2.6"/>
           <!-- Red Beret -->
           <path d="M18 32 C22 14, 48 7, 74 16 C83 20, 81 30, 73 33 C56 37, 30 38, 18 32 Z" fill="#e53935" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <path d="M51 11 L53 6" stroke="${STROKE}" stroke-width="3.4" stroke-linecap="round"/>`,
          happyEyes(),
          `<path d="M36 57.5 Q43 52 50 56.5 Q57 52 64 57.5 Q58 62.5 50 59.5 Q42 62.5 36 57.5 Z" fill="#3e2723" stroke="${STROKE}" stroke-width="2" stroke-linejoin="round"/>
           <path d="M45 63.5 Q50 66 55 63.5" fill="none" stroke="${STROKE}" stroke-width="2.2" stroke-linecap="round"/>`,
          '#ffffff',
          `<path d="M22 82 Q50 86 78 82" stroke="#1565c0" stroke-width="4.5"/>
           <path d="M20 91 Q50 95 80 91" stroke="#1565c0" stroke-width="4.5"/>
           <path d="M38 74 L50 81 L62 74" fill="#e53935" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>`
        ),
    },
    // 9: Sunny Ponytail
    {
      bg: '#f06292',
      bgAccent: '#f8a5c2',
      draw: () =>
        baseFace(
          '#f3c39d',
          '#ff6e7f',
          `<path d="M62 18 C78 14, 90 28, 84 48 C79 39, 73 33, 64 31 Z" fill="#ffb300" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <ellipse cx="64" cy="21" rx="6" ry="5" fill="#29b6f6" stroke="${STROKE}" stroke-width="2.5"/>`,
          `<path d="M23 44 C22 23, 35 14, 51 15 C67 15, 78 24, 77 44 C70 30, 56 26, 44 33 C37 30, 29 33, 23 44 Z" fill="#ffb300" stroke="${STROKE}" stroke-width="3.2" stroke-linejoin="round"/>
           <path d="M35 23 Q48 18 62 24" fill="none" stroke="#ffe082" stroke-width="2.8" stroke-linecap="round"/>`,
          lashEyes(),
          `<path d="M40.5 57.5 Q50 67.5 59.5 57.5 Z" fill="#ffffff" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
           <path d="M43.5 62 Q50 65 56.5 62" fill="#ff6b81"/>`,
          '#ffca28',
          `<path d="M37 74 Q50 84 63 74" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>`
        ),
    },
  ];

  function renderAvatarSVG(index) {
    const safeIdx = ((Math.floor(Number(index)) || 0) % AVATAR_COUNT + AVATAR_COUNT) % AVATAR_COUNT;
    const item = AVATARS[safeIdx];
    const clipId = 'avc-' + (++clipCounter);

    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="avatar-svg">
      <defs>
        <clipPath id="${clipId}">
          <circle cx="50" cy="50" r="46"/>
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="47" fill="${item.bg}"/>
      <g clip-path="url(#${clipId})">
        <circle cx="34" cy="24" r="32" fill="${item.bgAccent}" opacity="0.5"/>
        ${item.draw()}
      </g>
      <circle cx="50" cy="50" r="46.5" fill="none" stroke="${STROKE}" stroke-width="5"/>
    </svg>`;
  }

  global.AVATAR_COUNT = AVATAR_COUNT;
  global.renderAvatarSVG = renderAvatarSVG;
})(window);
