const defaults = {
  formEndpoint: '',
  formProvider: 'mock',
  metaPixelId: '',
  ga4MeasurementId: '',
  plausibleDomain: '',
  contactEmail: 'ciao@lensforaday.com',
  leadTimeDays: 4,
  minRentalDays: 2,
  maxRentalDays: 21,
  heroVariant: 'a',
  heroVariants: {
    a: {
      title: 'I tuoi Ray-Ban Meta, solo quando ti servono.',
      subtitle: 'Smart glasses con fotocamera a noleggio da 35 € il weekend. Consegna e ritiro a casa inclusi.',
    },
    b: {
      title: 'Noleggia i Ray-Ban Meta invece di comprarli.',
      subtitle: 'Da 35 € il weekend invece di 314–449 €. Li ricevi a casa pronti all’uso, reso incluso.',
    },
  },
};

export function getConfig() {
  return { ...defaults, ...(window.LFD_CONFIG || {}) };
}

export function resolveHeroVariant() {
  const cfg = getConfig();
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get('v') || cfg.heroVariant || 'a').toLowerCase();
  const key = raw === 'b' ? 'b' : 'a';
  const variant = cfg.heroVariants?.[key] || defaults.heroVariants[key];
  return { key, ...variant };
}
