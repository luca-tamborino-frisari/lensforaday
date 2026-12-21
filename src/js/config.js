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
};

export function getConfig() {
  return { ...defaults, ...(window.LFD_CONFIG || {}) };
}
