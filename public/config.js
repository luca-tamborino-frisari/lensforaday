/**
 * LensForADay — configurazione runtime.
 * Modifica questo file anche dopo il deploy: non richiede rebuild se usi i file statici in /public.
 *
 * PREVIEW GitHub Pages: form in modalità test (mock), Pixel/analytics disattivati.
 * Non inserire ID reali né endpoint di produzione finché il sito non è in lancio.
 *
 * A/B test titolo hero: imposta heroVariant ("a" | "b") o aggiungi ?v=a / ?v=b all'URL.
 * Nessuno script di terze parti viene caricato prima del consenso cookie (GDPR).
 */
window.LFD_CONFIG = {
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
  prices: {
    weekend: 35,
    week: 59,
    extraDay: 12,
    protection: 9,
    depositPerPair: 150,
    gen3Surcharge: 12,
    partyKit: 79,
    weddingKit: 129,
    teamKit: 249,
  },
};
