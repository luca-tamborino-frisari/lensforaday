import { getConfig } from './config.js';
import { readConsent } from './consent.js';

let loaded = { ga4: false, pixel: false, plausible: false };

function loadScript(src, attrs = {}) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    Object.entries(attrs).forEach(([key, value]) => script.setAttribute(key, value));
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function enableStatistics() {
  const config = getConfig();
  if (config.ga4MeasurementId && !loaded.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', config.ga4MeasurementId, { anonymize_ip: true });
    await loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.ga4MeasurementId)}`);
    loaded.ga4 = true;
  }
  if (config.plausibleDomain && !loaded.plausible) {
    await loadScript('https://plausible.io/js/script.js', { 'data-domain': config.plausibleDomain });
    loaded.plausible = true;
  }
}

async function enableMarketing() {
  const config = getConfig();
  if (!config.metaPixelId || loaded.pixel) return;
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', config.metaPixelId);
  loaded.pixel = true;
}

export async function applyConsent(consent = readConsent()) {
  if (!consent) return;
  try {
    if (consent.statistics) await enableStatistics();
    if (consent.marketing) await enableMarketing();
  } catch (error) {
    console.warn('Tracking non caricato', error);
  }
}

export function track(eventName, payload = {}) {
  const consent = readConsent();
  const config = getConfig();
  const detail = { eventName, payload, at: new Date().toISOString() };
  window.LFD_EVENTS = window.LFD_EVENTS || [];
  window.LFD_EVENTS.push(detail);

  if (consent?.statistics) {
    if (config.ga4MeasurementId && window.gtag) {
      window.gtag('event', eventName, payload);
    }
    if (config.plausibleDomain && window.plausible) {
      window.plausible(eventName, { props: payload });
    }
  }
  if (consent?.marketing && config.metaPixelId && window.fbq) {
    const metaMap = {
      ViewContent: 'ViewContent',
      InitiateCheckout: 'InitiateCheckout',
      Lead: 'Lead',
    };
    window.fbq('track', metaMap[eventName] || eventName, payload);
  }
}

export function initTracking() {
  applyConsent();
  window.addEventListener('lfd:consent', (event) => applyConsent(event.detail));
}
