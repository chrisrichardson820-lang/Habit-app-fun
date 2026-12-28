export const SPRITE_SHEET_SRC =
  '/assets/aistudio/new-fortnite-infinite-sprites-via-v0-n4tpjkaiss5i1_8ff81a54.webp';
export const GIGA_SPRITE_SRC = '/assets/aistudio/images__13__7352d848.jpg';

export interface SpriteDef {
  id: string;
  name: string;
  col: number; // 0..4
  row: number; // 0..3
  theme: string;
  accent: string;
  effectName: string;
  effectText: string;
  hint: string;
  smokeTints: string[];
  smokeCountBonus?: number;
  doubleBlink?: boolean;
  stealth?: boolean;
  fastCooldown?: boolean;
}

export const SPRITES: SpriteDef[] = [
  // Row 0
  {
    id: 'shadow-hood',
    name: 'Shadow Hood',
    col: 0,
    row: 0,
    theme: 'Stealth',
    accent: '#7c6dff',
    effectName: 'Ghost Pull',
    effectText: 'Shrouds every exhale in cosmic violet-indigo mist for an ultra-lowkey ghost rip.',
    hint: 'Explore dark or stealthy vapes',
    smokeTints: ['#2e1f5e', '#4c3ca8', '#7c6dff', '#1a1030', '#a5b4fc'],
    stealth: true,
  },
  {
    id: 'ember-hood',
    name: 'Ember Hood',
    col: 1,
    row: 0,
    theme: 'Heavy Ember',
    accent: '#ff4b5c',
    effectName: 'Red-Eye Cloud',
    effectText: 'Doubles vapor density with deep crimson-ember smoke rings that linger across the screen.',
    hint: 'Explore bold, red, or fiery vapes',
    smokeTints: ['#ff4b5c', '#b91c1c', '#fb923c', '#2b090e', '#fde68a'],
    smokeCountBonus: 26,
  },
  {
    id: 'air-sprite',
    name: 'Air Sprite',
    col: 2,
    row: 0,
    theme: 'Air',
    accent: '#38bdf8',
    effectName: 'Blinker Boost',
    effectText:
      'Double-blinks your cart without setting off the cutoff light, giving you twice as long of a blinker.',
    hint: 'Starter sprite — unlocked from the start',
    smokeTints: ['#7dd3fc', '#f472b6', '#e0f2fe', '#c084fc', '#67e8f9'],
    doubleBlink: true,
  },
  {
    id: 'sunny-peep',
    name: 'Sunny Peep',
    col: 3,
    row: 0,
    theme: 'Citrus',
    accent: '#facc15',
    effectName: 'Daylight Rip',
    effectText: 'Turns every pull into a bright golden sunshine cloud with warm upbeat glow.',
    hint: 'Explore sweet, sunny, or citrus vapes',
    smokeTints: ['#fef08a', '#facc15', '#fb923c', '#fffbeb', '#fde047'],
  },
  {
    id: 'bandolier-cosmic',
    name: 'Bandolier Cosmic',
    col: 4,
    row: 0,
    theme: 'Tactical',
    accent: '#38d9ff',
    effectName: 'Rapid Fire',
    effectText: 'Speeds up the smoke clear and cooldown so you can line up back-to-back pulls fast.',
    hint: 'Explore tactical or heavy-hitter disposables',
    smokeTints: ['#38d9ff', '#ff4fb8', '#a855f7', '#e0f2fe', '#f43f5e'],
    fastCooldown: true,
  },

  // Row 1
  {
    id: 'camo-trooper',
    name: 'Camo Trooper',
    col: 0,
    row: 1,
    theme: 'Heavy',
    accent: '#84cc16',
    effectName: 'Heavy Draw',
    effectText: 'Reinforces the pull with thick earthy clouds and a rugged military-grade haze.',
    hint: 'Explore rugged or disposable brands',
    smokeTints: ['#a3e635', '#65a30d', '#d9f99d', '#3f6212', '#fef3c7'],
    smokeCountBonus: 18,
  },
  {
    id: 'med-sprite',
    name: 'Med Sprite',
    col: 1,
    row: 1,
    theme: 'Recovery',
    accent: '#5eead4',
    effectName: 'Smooth Cure',
    effectText: 'Softens the hit with cool minty pastel vapor for an extra-smooth calm exhale.',
    hint: 'Explore diffuser, mint, or wellness devices',
    smokeTints: ['#99f6e4', '#f9a8d4', '#ecfeff', '#6ee7b7', '#e2e8f0'],
  },
  {
    id: 'galaxy-burger',
    name: 'Galaxy Burger',
    col: 2,
    row: 1,
    theme: 'Hybrid',
    accent: '#c084fc',
    effectName: 'Flavor Bomb',
    effectText: 'Explodes into swirling berry-cosmic flavor clouds on every single exhale.',
    hint: 'Explore cake, cookie, or exotic flavor brands',
    smokeTints: ['#c084fc', '#f472b6', '#38bdf8', '#fde68a', '#e9d5ff'],
    smokeCountBonus: 14,
  },
  {
    id: 'durrr-burger',
    name: 'Durrr Burger',
    col: 3,
    row: 1,
    theme: 'Munchies',
    accent: '#f59e0b',
    effectName: 'Couch Lock',
    effectText: 'Slows down the cloud drift into a cozy toasted-amber haze that hugs the screen.',
    hint: 'Explore dessert, fryd, or baked brands',
    smokeTints: ['#fbbf24', '#fb923c', '#fde68a', '#fca5a5', '#fef3c7'],
  },
  {
    id: 'sky-arrow',
    name: 'Sky Arrow',
    col: 4,
    row: 1,
    theme: 'Sky',
    accent: '#22d3ee',
    effectName: 'Jet Stream',
    effectText: 'Supercharges the hit tempo with crisp sky-cyan vapor streaks shooting outward.',
    hint: 'Explore slushy, breeze, or airy vapes',
    smokeTints: ['#67e8f9', '#22d3ee', '#e879f9', '#cffafe', '#818cf8'],
    fastCooldown: true,
  },

  // Row 2
  {
    id: 'neon-arrow',
    name: 'Neon Arrow',
    col: 0,
    row: 2,
    theme: 'Neon',
    accent: '#e879f9',
    effectName: 'Prism Flash',
    effectText: 'Cycles high-voltage neon magenta and cyan lighting across every rolling smoke cloud.',
    hint: 'Explore light-up, screen box, or neon nicotine vapes',
    smokeTints: ['#22d3ee', '#e879f9', '#4ade80', '#facc15', '#f472b6'],
  },
  {
    id: 'cosmic-knight',
    name: 'Cosmic Knight',
    col: 1,
    row: 2,
    theme: 'Magnetic',
    accent: '#60a5fa',
    effectName: 'Iron Lung',
    effectText: 'Stabilizes airflow for deep, steady, armor-plated hits with metallic blue vapor.',
    hint: 'Explore magnetic or metal-body vapes',
    smokeTints: ['#60a5fa', '#e879f9', '#cbd5e1', '#1d4ed8', '#f472b6'],
  },
  {
    id: 'obsidian-knight',
    name: 'Obsidian Knight',
    col: 2,
    row: 2,
    theme: 'Obsidian',
    accent: '#94a3b8',
    effectName: 'Zero Light',
    effectText: 'Dims the button glow completely and exhales sleek matte-charcoal stealth clouds.',
    hint: 'Explore black or stealth-edition devices',
    smokeTints: ['#334155', '#64748b', '#1e293b', '#f43f5e', '#cbd5e1'],
    stealth: true,
  },
  {
    id: 'frost-wrench',
    name: 'Frost Wrench',
    col: 3,
    row: 2,
    theme: '510 Carts',
    accent: '#7dd3fc',
    effectName: 'Coil Tune',
    effectText: 'Keeps screw-on 510 carts tuned clean with crisp steel-blue vapor every time.',
    hint: 'Explore 510 screw-on carts',
    smokeTints: ['#7dd3fc', '#bae6fd', '#f472b6', '#94a3b8', '#e0f2fe'],
  },
  {
    id: 'amber-wrench',
    name: 'Amber Wrench',
    col: 4,
    row: 2,
    theme: 'Rosin / Oil',
    accent: '#fbbf24',
    effectName: 'Terp Melt',
    effectText: 'Warms thick oils and rosin evenly with rich golden-amber terpy vapor swirls.',
    hint: 'Explore oil, torch, dab, or gold brands',
    smokeTints: ['#fbbf24', '#f59e0b', '#fef08a', '#d97706', '#fde68a'],
  },

  // Row 3
  {
    id: 'frost-fox',
    name: 'Frost Fox',
    col: 0,
    row: 3,
    theme: 'Ice',
    accent: '#a5f3fc',
    effectName: 'Sub-Zero Hit',
    effectText: 'Chills the vapor down into crisp icy frost swirls on every pull.',
    hint: 'Explore icy or menthol nicotine vapes',
    smokeTints: ['#e0f2fe', '#a5f3fc', '#f5d0fe', '#93c5fd', '#ffffff'],
  },
  {
    id: 'cobalt-fox',
    name: 'Cobalt Fox',
    col: 1,
    row: 3,
    theme: 'Electric',
    accent: '#3b82f6',
    effectName: 'Blue Surge',
    effectText: 'Adds a snappy cobalt-electric flash right as the cloud breaks free.',
    hint: 'Explore electric, geek, or raz brands',
    smokeTints: ['#3b82f6', '#60a5fa', '#dbeafe', '#38bdf8', '#1d4ed8'],
    fastCooldown: true,
  },
  {
    id: 'void-crystal',
    name: 'Void Crystal',
    col: 2,
    row: 3,
    theme: 'THCA / Diamond',
    accent: '#a855f7',
    effectName: 'Diamond Glow',
    effectText: 'Radiates prismatic crystal vapor tuned for potent THCA & diamond carts.',
    hint: 'Explore THCA or crystal carts',
    smokeTints: ['#a855f7', '#6366f1', '#f5d0fe', '#38bdf8', '#e0e7ff'],
    smokeCountBonus: 16,
  },
  {
    id: 'scholar-cosmic',
    name: 'Scholar Cosmic',
    col: 3,
    row: 3,
    theme: 'Pods',
    accent: '#818cf8',
    effectName: 'Clean Dial',
    effectText: 'Balances sleek pod pulls with calm violet-blue precision vapor clouds.',
    hint: 'Explore pod systems like PAX, JUUL, or Stiiizy',
    smokeTints: ['#818cf8', '#67e8f9', '#f9a8d4', '#e0e7ff', '#a78bfa'],
  },
  {
    id: 'arcane-owl',
    name: 'Arcane Owl',
    col: 4,
    row: 3,
    theme: 'Delta 8',
    accent: '#d8b4fe',
    effectName: 'Mystic Drift',
    effectText: 'Enchants the exhale with soft pastel lavender clouds that drift dreamily.',
    hint: 'Explore Delta 8 or mystic brands',
    smokeTints: ['#d8b4fe', '#f5d0fe', '#fde68a', '#c4b5fd', '#faf5ff'],
  },
];

export const DEFAULT_SPRITE_ID = 'air-sprite';

export function getSpriteById(id: string): SpriteDef {
  return SPRITES.find((s) => s.id === id) ?? SPRITES[2];
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Deterministically assigns a themed sprite from the 20-sprite sheet for any vape,
 * including newly typed custom brands that aren't hardcoded in the system yet.
 */
export function matchSpriteForVape(name: string, category: string): SpriteDef {
  const text = `${name} ${category}`.toLowerCase();

  // Direct thematic keyword matching
  if (/diffuser|doctor|med\b|heal|mint|cure|wellness/.test(text)) {
    return getSpriteById('med-sprite');
  }
  if (/slush|zlush|breeze|airbar|sky|cloud|wind/.test(text)) {
    return stableHash(text) % 2 === 0
      ? getSpriteById('air-sprite')
      : getSpriteById('sky-arrow');
  }
  if (/magnet|muha.*mag|iron|steel|knight|metal|armor/.test(text)) {
    return getSpriteById('cosmic-knight');
  }
  if (/black|dark|obsidian|shadow|ghost|night|mine\b/.test(text)) {
    return stableHash(text) % 2 === 0
      ? getSpriteById('obsidian-knight')
      : getSpriteById('shadow-hood');
  }
  if (/torch|dab|rosin|oil|honey|gold|amber|wax|sauce|sugar/.test(text)) {
    return getSpriteById('amber-wrench');
  }
  if (/thca|diamond|crystal|void|resin|exhale|budpop|arete|vayu/.test(text)) {
    return getSpriteById('void-crystal');
  }
  if (/delta\s*8|d8|moon|koi|secret|mystic|arcane|tre house/.test(text)) {
    return getSpriteById('arcane-owl');
  }
  if (/pod|pax|juul|vuse|njoy|logic|blu|plug\s*play/.test(text)) {
    return getSpriteById('scholar-cosmic');
  }
  if (/510|screw|cart|clean|raw\s*garden|select|rove|friendly|jetty|kurvana|cresco|rythm/.test(text)) {
    return getSpriteById('frost-wrench');
  }
  if (/burger|cake|cookie|runtz|fryd|baked|sweet|candy|dessert|glaze|cream/.test(text)) {
    return stableHash(text) % 2 === 0
      ? getSpriteById('galaxy-burger')
      : getSpriteById('durrr-burger');
  }
  if (/sun|yellow|lemon|mango|citrus|peach|pine|tropical|summer/.test(text)) {
    return getSpriteById('sunny-peep');
  }
  if (/ice|frost|menthol|freeze|arctic|sub|cool|flum|fume/.test(text)) {
    return getSpriteById('frost-fox');
  }
  if (/geek|raz|elf|ebdesign|lost\s*mary|screen|box|neon|light-up|prism|hyde|foger/.test(text)) {
    return stableHash(text) % 2 === 0
      ? getSpriteById('neon-arrow')
      : getSpriteById('cobalt-fox');
  }
  if (/red|ember|fire|blaze|flame|hot|spicy|hitz|crybaby|heavy|tko|mario/.test(text)) {
    return getSpriteById('ember-hood');
  }
  if (/camo|packman|slugger|push|army|tactical|dime|big\s*chief/.test(text)) {
    return stableHash(text) % 2 === 0
      ? getSpriteById('camo-trooper')
      : getSpriteById('bandolier-cosmic');
  }

  // Category-themed deterministic fallback so any newly added unknown vape gets a matching vibe
  const hash = stableHash(text);
  if (category.toLowerCase().includes('light-up')) {
    return [getSpriteById('air-sprite'), getSpriteById('neon-arrow'), getSpriteById('sky-arrow')][hash % 3];
  }
  if (category.toLowerCase().includes('nicotine')) {
    return [getSpriteById('frost-fox'), getSpriteById('cobalt-fox'), getSpriteById('neon-arrow'), getSpriteById('sunny-peep')][hash % 4];
  }
  if (category.toLowerCase().includes('510')) {
    return [getSpriteById('frost-wrench'), getSpriteById('amber-wrench'), getSpriteById('void-crystal')][hash % 3];
  }
  if (category.toLowerCase().includes('thca')) {
    return [getSpriteById('void-crystal'), getSpriteById('amber-wrench'), getSpriteById('galaxy-burger')][hash % 3];
  }
  if (category.toLowerCase().includes('delta')) {
    return [getSpriteById('arcane-owl'), getSpriteById('shadow-hood'), getSpriteById('durrr-burger')][hash % 3];
  }
  if (category.toLowerCase().includes('pod')) {
    return [getSpriteById('scholar-cosmic'), getSpriteById('frost-wrench'), getSpriteById('cobalt-fox')][hash % 3];
  }

  return SPRITES[hash % SPRITES.length];
}

export function getSpriteSheetStyle(sprite: SpriteDef) {
  return {
    backgroundImage: `url(${SPRITE_SHEET_SRC})`,
    backgroundSize: '500% 400%',
    backgroundPosition: `${sprite.col * 25}% ${sprite.row * (100 / 3)}%`,
    backgroundRepeat: 'no-repeat',
  } as const;
}
