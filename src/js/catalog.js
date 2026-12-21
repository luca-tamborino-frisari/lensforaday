/**
 * Catalogo modelli Ray-Ban Meta disponibili a noleggio (fino alla Gen 3; esclusi Display e Audio).
 * Prezzi di acquisto di confronto verificati su meta.com/it/ai-glasses/shop-all/ il 21/12/2026.
 * Foto indicative da stock reale con licenza commerciale libera (Pexels License, zero AI, zero loghi terzi).
 */
export const CATALOG_MODELS = [
  {
    slug: 'wayfarer-gen2',
    gen: 'gen2',
    genLabel: 'Gen 2',
    frame: 'wayfarer',
    frameLabel: 'Wayfarer',
    name: 'Ray-Ban Meta Wayfarer (Gen 2)',
    shortName: 'Wayfarer · Gen 2',
    badge: 'Più richiesto',
    featured: true,
    weekendPrice: 35,
    weekPrice: 59,
    surcharge: 0,
    retailPromo: '314 €',
    retailList: '419 €',
    specs: ['Video 3K', '12 MP', 'Fino a 8 h'],
    image: './images/stock-wayfarer.webp',
    imageSm: './images/stock-wayfarer-sm.webp',
    imageAlt: 'Occhiali da sole neri stile Wayfarer su sfondo chiaro (foto indicativa da stock)',
  },
  {
    slug: 'skyler-gen2',
    gen: 'gen2',
    genLabel: 'Gen 2',
    frame: 'skyler',
    frameLabel: 'Skyler',
    name: 'Ray-Ban Meta Skyler (Gen 2)',
    shortName: 'Skyler · Gen 2',
    badge: '',
    featured: true,
    weekendPrice: 35,
    weekPrice: 59,
    surcharge: 0,
    retailPromo: '314 €',
    retailList: '419 €',
    specs: ['Linea cat-eye', '12 MP', 'Fino a 8 h'],
    image: './images/stock-skyler.webp',
    imageSm: './images/stock-skyler-sm.webp',
    imageAlt: 'Occhiali da sole neri stile cat-eye su sfondo neutro chiaro (foto indicativa da stock)',
  },
  {
    slug: 'wayfarer-gen3',
    gen: 'gen3',
    genLabel: 'Gen 3',
    frame: 'wayfarer',
    frameLabel: 'Wayfarer',
    name: 'Ray-Ban Meta Wayfarer (Gen 3)',
    shortName: 'Wayfarer · Gen 3',
    badge: 'Ultima gen',
    featured: true,
    weekendPrice: 47,
    weekPrice: 71,
    surcharge: 12,
    retailPromo: '449 €',
    retailList: '',
    specs: ['Ultima generazione', '12 MP', '+12 € / paio'],
    image: './images/stock-wayfarer.webp',
    imageSm: './images/stock-wayfarer-sm.webp',
    imageAlt: 'Occhiali da sole neri classici stile Wayfarer su sfondo neutro (foto indicativa da stock)',
  },
  {
    slug: 'aviator-gen3',
    gen: 'gen3',
    genLabel: 'Gen 3',
    frame: 'aviator',
    frameLabel: 'Aviator',
    name: 'Ray-Ban Meta Aviator (Gen 3)',
    shortName: 'Aviator · Gen 3',
    badge: 'Gen 3',
    featured: true,
    weekendPrice: 47,
    weekPrice: 71,
    surcharge: 12,
    retailPromo: '449 €',
    retailList: '',
    specs: ['Montatura Aviator', '12 MP', '+12 € / paio'],
    image: './images/stock-aviator.webp',
    imageSm: './images/stock-aviator-sm.webp',
    imageAlt: 'Occhiali da sole stile Aviator con montatura scura su sfondo bianco (foto indicativa da stock)',
  },
  {
    slug: 'headliner-gen2',
    gen: 'gen2',
    genLabel: 'Gen 2',
    frame: 'headliner',
    frameLabel: 'Headliner',
    name: 'Ray-Ban Meta Headliner (Gen 2)',
    shortName: 'Headliner · Gen 2',
    badge: '',
    featured: false,
    weekendPrice: 35,
    weekPrice: 59,
    surcharge: 0,
    retailPromo: '314 €',
    retailList: '419 €',
    specs: ['Linea arrotondata', '12 MP', 'Fino a 8 h'],
    image: './images/stock-headliner.webp',
    imageSm: './images/stock-headliner-sm.webp',
    imageAlt: 'Occhiali da sole neri dalla linea arrotondata su sfondo neutro (foto indicativa da stock)',
  },
  {
    slug: 'wayfarer-gen1',
    gen: 'gen1',
    genLabel: 'Gen 1',
    frame: 'wayfarer',
    frameLabel: 'Wayfarer',
    name: 'Ray-Ban Meta Wayfarer (Gen 1)',
    shortName: 'Wayfarer · Gen 1',
    badge: 'Tariffa base',
    featured: false,
    weekendPrice: 35,
    weekPrice: 59,
    surcharge: 0,
    retailPromo: '247 €',
    retailList: '',
    specs: ['Full HD', '12 MP', 'Incluso in base'],
    image: './images/stock-wayfarer.webp',
    imageSm: './images/stock-wayfarer-sm.webp',
    imageAlt: 'Occhiali da sole neri stile Wayfarer su sfondo chiaro (foto indicativa da stock)',
  },
];

export const FRAME_LABELS = {
  wayfarer: 'Wayfarer',
  skyler: 'Skyler',
  headliner: 'Headliner',
  aviator: 'Aviator',
};

export const GEN_LABELS = {
  gen1: 'Ray-Ban Meta Gen 1',
  gen2: 'Ray-Ban Meta Gen 2',
  gen3: 'Ray-Ban Meta Gen 3',
};

export function findCatalogModel(slug) {
  if (!slug) return null;
  const clean = String(slug).trim().toLowerCase();
  return CATALOG_MODELS.find((m) => m.slug === clean) || null;
}

/**
 * Accepts ?model=wayfarer-gen2, ?model=gen3, ?modello=aviator-gen3, etc.
 * Returns { gen: 'gen1'|'gen2'|'gen3', frame: string, catalogItem: object|null } or null.
 */
export function parseModelParam(raw) {
  if (!raw) return null;
  const clean = String(raw).trim().toLowerCase();
  const exact = findCatalogModel(clean);
  if (exact) {
    return { gen: exact.gen, frame: exact.frame, catalogItem: exact };
  }
  if (['gen1', 'gen2', 'gen3'].includes(clean)) {
    const fallback = CATALOG_MODELS.find((m) => m.gen === clean) || null;
    return { gen: clean, frame: fallback?.frame || 'wayfarer', catalogItem: fallback };
  }
  return null;
}

export function formatSelectedModel(gen, frame) {
  const match = CATALOG_MODELS.find((m) => m.gen === gen && m.frame === frame);
  if (match) return match.name;
  const f = FRAME_LABELS[frame] || 'Wayfarer';
  const g = gen === 'gen1' ? 'Gen 1' : gen === 'gen3' ? 'Gen 3' : 'Gen 2';
  return `Ray-Ban Meta ${f} (${g})`;
}
