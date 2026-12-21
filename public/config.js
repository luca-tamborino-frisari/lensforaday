/**
 * LensForADay — configurazione runtime.
 * Modifica questo file anche dopo il deploy: non richiede rebuild se usi i file statici in /public.
 *
 * formEndpoint: URL Formspree, Tally o Google Apps Script.
 *   Lascia vuoto per il mock locale (mostra successo e stampa il JSON in console).
 * formProvider: "mock" | "formspree" | "tally" | "apps-script"
 *
 * Pixel e analytics: inserisci gli ID reali solo quando disponibili.
 * Nessuno script di terze parti viene caricato prima del consenso cookie.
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
};
