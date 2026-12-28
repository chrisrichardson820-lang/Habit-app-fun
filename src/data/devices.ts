export const BRAND_CATEGORIES: Record<string, string[]> = {
  'Light-up and slushy': [
    'Slushy',
    'Zlushy',
    'Turn',
    'Fryd',
    'Packman',
    'Favorites',
    'Whole Melts',
    'Boutiq',
    'Ace Ultra',
    'Mad Labs',
    'Kream',
    'Sauce Essentials',
  ],
  Magnetic: ['Muha Meds magnetic'],
  Disposables: [
    'Muha Meds',
    'Flying Horse',
    'Lume',
    'Ace Ultra Premium',
    'Cake',
    'Torch',
    'Stiiizy',
    'Sluggers',
    'Dabwoods',
    'Jeeter Juice',
    'Gold Coast Clear',
    'Breeze',
    'Cookies',
    'Binoid',
    'Lost THC',
    'Runtz',
    'Smart Bud',
    'Baked Bags',
    'Muha Mates',
    'Dime',
    'Fume Extracts',
    'Exotic Carts',
    'Push',
    'Hitz',
    'Crybaby',
    'Sugar',
    'Glo',
    'Buzz Bar THC',
    'Urb',
    'Delta Extrax',
    '3Chi',
    'Cali Extrax',
  ],
  '510 screw-on carts': [
    'Clean Carts',
    'Loud',
    'Jeeter',
    'Raw Garden',
    'Select',
    'Rove',
    'Heavy Hitters',
    'Kingpen',
    'Jetty',
    'Kurvana',
    'Friendly Farms',
    '710 Labs',
    'Bloom Farms',
    'Mario Carts',
    'Big Chief',
    'Dank Vapes',
    'TKO',
    'Glo Extracts',
    'Alien Labs',
    'Connected',
    'Sherbinskis',
    'Beboe',
    'Dosist',
    'Abstrakt',
    'AbsoluteXtracts',
    'Nove',
    'Airo',
    'Level',
    'Buddies',
    'Timeless',
    'Cresco',
    'Verano',
    'RYTHM',
    'Curaleaf',
    'Trulieve',
    'Matter',
    'Ozone',
    'Legend',
    'MKX',
    'Platinum Vape',
    'Element',
    'Wonderbrett',
  ],
  'Nicotine vapes': [
    'Geek Bar',
    'Elf Bar',
    'EBDESIGN',
    'Lost Mary',
    'RAZ',
    'JUUL',
    'Vuse',
    'NJOY',
    'Puff Bar',
    'Breeze',
    'Flum',
    'Fume',
    'Hyde',
    'Funky Republic',
    'Off Stamp',
    'Foger',
    'Mr Fog',
    'North',
    'Airbar',
    'SWFT',
    'Kado Bar',
    'Adjust',
    'Blu',
    'Logic',
    'Smok',
    'Vaporesso',
    'Uwell',
    'Voopoo',
    'GeekVape',
    'OXVA',
    'Aspire',
    'Innokin',
    'Lost Vape',
  ],
  'THCA carts': [
    'Exhale Wellness',
    'BudPop',
    'TribeTokes',
    'Binoid THCA',
    'Torch THCA',
    'Arete',
    'Bay Smokes',
    'Hometown Hero',
    'VAYU',
    'TRE House',
    'Muha Meds THCA',
    'Cookies THCA',
  ],
  'Delta 8': [
    'Exhale Delta 8',
    '3Chi Delta 8',
    'Binoid Delta 8',
    'Cake Delta 8',
    'TRE House Delta 8',
    'Delta Extrax Delta 8',
    'Urb Delta 8',
    'Moonwlkr',
    'Koi',
    'Hometown Hero Delta 8',
    'Secret Nature',
    'Delta Effex',
  ],
  Pods: ['Stiiizy pod', 'PAX Era', 'Plug Play'],
  'Doctor / other': ['My diffuser'],
};

export const CATEGORY_SHORT_LABELS: Record<string, string> = {
  'Light-up and slushy': 'Light-up',
  Magnetic: 'Magnetic',
  Disposables: 'Disposables',
  '510 screw-on carts': '510 carts',
  'Nicotine vapes': 'Nicotine',
  'THCA carts': 'THCA',
  'Delta 8': 'Delta 8',
  Pods: 'Pods',
  'Doctor / other': 'Other',
};

export const SIZES = [
  '0.5g',
  '1g',
  '2g',
  '2.5g',
  '3g',
  '6g',
  '7g',
  '9g',
  '1ml',
  '2ml',
  '3ml',
];

export type DeviceGroup = 'Mine' | 'Light-up' | 'Magnetic' | 'Carts' | 'Other';

export interface DeviceItem {
  id: string;
  label: string;
  src: string;
  group: DeviceGroup;
}

const art = (body: string) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="100" viewBox="0 0 60 100" stroke="#231710" stroke-width="2">${body}</svg>`
  );

const slushSvg = (topColor: string) =>
  art(
    `<path d="M22 3h16l3 14H19Z" fill="#ddd"/><rect x="12" y="17" width="36" height="80" rx="12" fill="${topColor}"/><path d="M13 55q9-10 17 0t17 0v30q0 11-11 11H24q-11 0-11-11Z" fill="#ff4fb8"/><g fill="#fff" stroke="none"><circle cx="22" cy="68" r="3"/><circle cx="38" cy="80" r="4"/><circle cx="34" cy="38" r="3"/></g><rect x="18" y="25" width="24" height="8" rx="4" fill="#d4ff3f"/>`
  );

const cartSvg = (color: string) =>
  art(
    `<rect x="24" y="3" width="12" height="14" rx="4" fill="#222"/><rect x="19" y="17" width="22" height="50" rx="4" fill="#e5a91b"/><rect x="15" y="67" width="30" height="30" rx="4" fill="${color}"/>`
  );

const magneticSvg = art(
  '<path d="M21 4h18l3 16H18Z" fill="#333"/><rect x="16" y="20" width="28" height="30" fill="#d9a414"/><rect x="10" y="50" width="40" height="46" rx="8" fill="#b9c0c8"/><rect x="10" y="50" width="40" height="8" fill="#555"/>'
);

const stickSvg = art(
  '<rect x="24" y="3" width="12" height="14" rx="4" fill="#222"/><rect x="22" y="17" width="16" height="32" fill="#e5a91b"/><rect x="22" y="49" width="16" height="48" rx="5" fill="#777f88"/><circle cx="30" cy="70" r="4" fill="#fff"/>'
);

const boxSvg = art(
  '<path d="M20 4h20l4 14H16Z" fill="#222"/><rect x="7" y="18" width="46" height="78" rx="12" fill="#6a4bd1"/><rect x="15" y="36" width="30" height="34" rx="4" fill="#111"/><path d="M20 46h20M20 55h14" stroke="#7CFF6B" stroke-width="4"/>'
);

const podSvg = art(
  '<rect x="19" y="8" width="22" height="24" rx="5" fill="#3b2f2a"/><rect x="22" y="14" width="16" height="10" rx="2" fill="#e5a91b"/><rect x="18" y="30" width="24" height="66" rx="6" fill="#353b45"/><circle cx="30" cy="70" r="3" fill="#ffb347" stroke="none"/>'
);

const diffuserSvg = art(
  '<path d="M25 14h10l6 24H19Z" fill="#d8cfc2"/><ellipse cx="30" cy="64" rx="20" ry="28" fill="#c7b299"/><path d="M22 64h16" stroke="#8a5a24" stroke-width="3"/><circle cx="30" cy="76" r="3" fill="#ffb347" stroke="none"/>'
);

export const BASE_DEVICES: DeviceItem[] = [
  {
    id: 'mine',
    label: 'My black one',
    src: '/assets/black-vape.png',
    group: 'Mine',
  },
  {
    id: 'slush',
    label: 'Slushy',
    src: slushSvg('#38d9ff'),
    group: 'Light-up',
  },
  {
    id: 'zl',
    label: 'Zlushy',
    src: slushSvg('#c8ff4d'),
    group: 'Light-up',
  },
  {
    id: 'mag',
    label: 'Muha (magnetic)',
    src: magneticSvg,
    group: 'Magnetic',
  },
  {
    id: 'loud',
    label: 'Loud',
    src: cartSvg('#2fae66'),
    group: 'Carts',
  },
  {
    id: 'clean',
    label: 'Clean Carts',
    src: cartSvg('#8fb8d8'),
    group: 'Carts',
  },
  {
    id: 'lume',
    label: 'Lume',
    src: cartSvg('#6a4bd1'),
    group: 'Carts',
  },
  {
    id: 'ace',
    label: 'Ace',
    src: cartSvg('#c0392b'),
    group: 'Carts',
  },
  {
    id: 'stick',
    label: 'Slim stick cart',
    src: stickSvg,
    group: 'Carts',
  },
  {
    id: 'box',
    label: 'Screen box',
    src: boxSvg,
    group: 'Other',
  },
];

export function getCategoryForBrand(brand: string): string {
  for (const [category, list] of Object.entries(BRAND_CATEGORIES)) {
    if (list.some((item) => item.toLowerCase() === brand.toLowerCase())) {
      return category;
    }
  }
  return 'Custom';
}

export const DEVICE_REAL_QUERIES: Record<string, { brand: string; category: string }> = {
  slush: { brand: 'Slushy', category: 'Light-up and slushy' },
  zl: { brand: 'Zlushy', category: 'Light-up and slushy' },
  mag: { brand: 'Muha Meds magnetic', category: 'Magnetic' },
  loud: { brand: 'Loud', category: '510 screw-on carts' },
  clean: { brand: 'Clean Carts', category: '510 screw-on carts' },
  lume: { brand: 'Lume', category: 'Disposables' },
  ace: { brand: 'Ace Ultra', category: 'Light-up and slushy' },
  stick: { brand: 'Raw Garden', category: '510 screw-on carts' },
  box: { brand: 'Geek Bar', category: 'Nicotine vapes' },
};

export function getRealQueryForDevice(
  deviceId: string
): { brand: string; category: string } | null {
  return DEVICE_REAL_QUERIES[deviceId] ?? null;
}

export function getFallbackArtwork(brand: string, category: string): string {
  const lowerBrand = brand.toLowerCase();
  const lowerCat = category.toLowerCase();
  if (lowerBrand === 'zlushy') return slushSvg('#c8ff4d');
  if (lowerBrand === 'slushy' || lowerCat.includes('light-up')) return slushSvg('#38d9ff');
  if (lowerCat.includes('magnetic')) return magneticSvg;
  if (lowerCat.includes('510')) return stickSvg;
  if (lowerCat.includes('thca')) return cartSvg('#2fae66');
  if (lowerCat.includes('delta 8')) return cartSvg('#6a4bd1');
  if (lowerCat.includes('pod')) return podSvg;
  if (lowerCat.includes('doctor') || lowerBrand.includes('diffuser')) return diffuserSvg;
  if (lowerCat.includes('nicotine')) return boxSvg;
  return cartSvg('#8fb8d8');
}
