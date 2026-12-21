export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const STORAGE_KEY = 'lfd_utm_v1';

export function getUtm(storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null) {
  if (!storage) return {};
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    const out = {};
    for (const k of UTM_KEYS) {
      if (typeof raw[k] === 'string' && raw[k].trim()) out[k] = raw[k].trim();
    }
    return out;
  } catch {
    return {};
  }
}

export function captureUtm(
  search = typeof window !== 'undefined' ? window.location.search : '',
  storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null,
) {
  const current = getUtm(storage);
  const params = new URLSearchParams(search);
  let changed = false;
  for (const k of UTM_KEYS) {
    const val = (params.get(k) || '').trim();
    if (val) {
      if (current[k] !== val) changed = true;
      current[k] = val;
    }
  }
  if (storage && (changed || Object.keys(current).length > 0)) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(current));
    } catch {
      /* ignore */
    }
  }
  return current;
}

export function appendUtmToUrl(
  href,
  utm = getUtm(),
  baseHref = typeof window !== 'undefined' ? window.location.href : 'https://lensforaday.com/',
) {
  if (!href || !utm || !Object.keys(utm).length) return href;
  try {
    const url = new URL(href, baseHref);
    for (const k of UTM_KEYS) {
      if (utm[k] && !url.searchParams.get(k)) {
        url.searchParams.set(k, utm[k]);
      }
    }
    const isRelative = href.startsWith('./') || href.startsWith('../') || !href.includes('://');
    if (isRelative) {
      const file = url.pathname.split('/').pop() || '';
      return './' + file + url.search + url.hash;
    }
    return url.toString();
  } catch {
    return href;
  }
}

export function decorateBookingLinks(root = document, utm = getUtm()) {
  if (!root || !Object.keys(utm).length) return;
  root.querySelectorAll('a[href*="prenota.html"]').forEach((link) => {
    const rawHref = link.getAttribute('href');
    if (!rawHref) return;
    link.setAttribute('href', appendUtmToUrl(rawHref, utm));
  });
}

export function populateUtmHiddenFields(form, utm = getUtm()) {
  if (!form) return;
  for (const k of UTM_KEYS) {
    let input = form.querySelector('input[type="hidden"][name="' + k + '"]');
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = k;
      form.appendChild(input);
    }
    input.value = utm[k] || '';
  }
}
