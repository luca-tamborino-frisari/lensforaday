import { getConfig } from './config.js';
import { readConsent } from './consent.js';

const META_STANDARD = new Set(['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Lead', 'Contact']);

let loaded = { ga4: false, pixel: false, plausible: false };
const dispatchedOnce = new Set();
const pendingEvents = [];

export function isDebugMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('debug') === '1' || Boolean(getConfig().debug);
  } catch {
    return false;
  }
}

function debugLog(status, eventName, payload, method) {
  if (!isDebugMode()) return;
  console.info('[LensForADay Pixel Debug]', { status, method, eventName, payload });
}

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
    await loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(config.ga4MeasurementId));
    loaded.ga4 = true;
  }
  if (config.plausibleDomain && !loaded.plausible) {
    await loadScript('https://plausible.io/js/script.js', { 'data-domain': config.plausibleDomain });
    loaded.plausible = true;
  }
}

function enableMarketing() {
  const config = getConfig();
  if (config.metaPixelId && !loaded.pixel) {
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
  dispatchEvent('PageView', {}, { onceKey: 'meta:PageView' });
}

function dispatchEvent(eventName, payload = {}, opts = {}) {
  const consent = readConsent();
  const config = getConfig();
  const method = META_STANDARD.has(eventName) ? 'track' : 'trackCustom';

  if (!consent?.marketing && !consent?.statistics) {
    debugLog('blocked_no_consent', eventName, payload, method);
    return false;
  }

  if (opts.onceKey && dispatchedOnce.has(opts.onceKey)) {
    debugLog('skipped_duplicate', eventName, payload, method);
    return false;
  }

  let sent = false;

  if (consent?.statistics) {
    if (config.ga4MeasurementId && window.gtag) {
      window.gtag('event', eventName, payload);
      sent = true;
    }
    if (config.plausibleDomain && window.plausible) {
      window.plausible(eventName, { props: payload });
      sent = true;
    }
  }

  if (consent?.marketing) {
    window.LFD_DISPATCHED = window.LFD_DISPATCHED || [];
    window.LFD_DISPATCHED.push({
      eventName,
      method,
      payload,
      pixelConfigured: Boolean(config.metaPixelId),
      at: new Date().toISOString(),
    });
    if (config.metaPixelId && typeof window.fbq === 'function') {
      window.fbq(method, eventName, payload);
      debugLog('sent_pixel', eventName, payload, method);
    } else {
      debugLog('would_send_pixel_empty_id', eventName, payload, method);
    }
    sent = true;
  }

  if (sent && opts.onceKey) {
    dispatchedOnce.add(opts.onceKey);
  }
  return sent;
}

function flushPending() {
  const consent = readConsent();
  if (!consent?.marketing && !consent?.statistics) return;
  while (pendingEvents.length) {
    const item = pendingEvents.shift();
    dispatchEvent(item.eventName, item.payload, item.opts);
  }
}

export async function applyConsent(consent = readConsent()) {
  if (!consent) return;
  try {
    if (consent.statistics) await enableStatistics();
    if (consent.marketing) enableMarketing();
    flushPending();
  } catch (error) {
    console.warn('Tracking non caricato', error);
  }
}

export function track(eventName, payload = {}, opts = {}) {
  const consent = readConsent();
  if (!consent?.marketing && !consent?.statistics) {
    if (opts.queueUntilConsent) {
      const alreadyQueued = opts.onceKey && pendingEvents.some((e) => e.opts?.onceKey === opts.onceKey);
      if (!alreadyQueued) pendingEvents.push({ eventName, payload, opts });
    }
    const method = META_STANDARD.has(eventName) ? 'track' : 'trackCustom';
    debugLog('queued_waiting_consent', eventName, payload, method);
    return false;
  }
  return dispatchEvent(eventName, payload, opts);
}

export function trackOnce(onceKey, eventName, payload = {}, opts = {}) {
  return track(eventName, payload, { ...opts, onceKey });
}

export function initTracking() {
  applyConsent();
  window.addEventListener('lfd:consent', (event) => applyConsent(event.detail));
}
