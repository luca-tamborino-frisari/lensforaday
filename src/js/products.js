import { CATALOG_MODELS } from './catalog.js';
import { mountConsentBanner } from './consent.js';
import { initTracking, track, trackOnce } from './tracking.js';
import { appendUtmToUrl, captureUtm, decorateBookingLinks } from './utm.js';

function initNav() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const panel = document.querySelector('[data-nav-panel]');
  if (!toggle || !panel) return;
  toggle.addEventListener('click', () => {
    const open = panel.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  panel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      panel.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function cardHtml(m, utm) {
  const badge = m.badge ? '<span class="product-badge">' + m.badge + '</span>' : '';
  const list = m.retailList ? ' <del>' + m.retailList + '</del>' : '';
  const href = appendUtmToUrl('./prenota.html?model=' + m.slug, utm);
  return (
    '<article class="product-card" data-gen="' + m.gen + '">' +
      '<figure class="product-media">' + badge +
        '<img src="' + m.imageSm + '" srcset="' + m.imageSm + ' 800w, ' + m.image + ' 1400w" sizes="(max-width: 759px) 100vw, (max-width: 1099px) 50vw, 33vw" alt="' + m.imageAlt + '" width="800" height="600" loading="lazy" decoding="async" />' +
      '</figure>' +
      '<div class="product-body">' +
        '<p class="product-gen">' + m.genLabel + ' · ' + m.frameLabel + '</p>' +
        '<h2 class="product-title">' + m.name + '</h2>' +
        '<p class="product-specs">' + m.specs.join(' · ') + '</p>' +
        '<div class="product-pricing">' +
          '<div>' +
            '<p class="product-rent"><strong>Da ' + m.weekendPrice + ' €</strong> <span>/ weekend</span></p>' +
            '<p class="product-retail">Acquisto: ' + m.retailPromo + list + '</p>' +
          '</div>' +
          '<a class="btn btn-primary product-cta" href="' + href + '" data-book data-select-model="' + m.slug + '" data-price="' + m.weekendPrice + '">Noleggia</a>' +
        '</div>' +
      '</div>' +
    '</article>'
  );
}

function renderCatalog(filter = 'all', utm = {}) {
  const grid = document.querySelector('[data-catalog-grid]');
  if (!grid) return;
  const items = filter === 'all' ? CATALOG_MODELS : CATALOG_MODELS.filter((m) => m.gen === filter);
  grid.innerHTML = items.map((m) => cardHtml(m, utm)).join('');
  grid.querySelectorAll('[data-select-model]').forEach((el) => {
    el.addEventListener('click', () => {
      const slug = el.dataset.selectModel || '';
      track('AddToCart', {
        content_name: slug,
        content_category: 'rental-model',
        value: Number(el.dataset.price || 35),
        currency: 'EUR',
        source: 'prodotti',
      });
    });
  });
}

function initFilters(utm) {
  const buttons = [...document.querySelectorAll('[data-filter]')];
  if (!buttons.length) return;
  const params = new URLSearchParams(window.location.search);
  const initial = ['gen1', 'gen2', 'gen3'].includes(params.get('gen')) ? params.get('gen') : 'all';

  function apply(filter) {
    buttons.forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    renderCatalog(filter, utm);
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.filter || 'all';
      apply(next);
      track('CatalogFilter', { filter: next });
    });
  });

  apply(initial);
}

document.addEventListener('DOMContentLoaded', () => {
  const utm = captureUtm();
  mountConsentBanner();
  initTracking();
  decorateBookingLinks(document, utm);
  initNav();
  initFilters(utm);
  trackOnce(
    'prodotti:ViewContent',
    'ViewContent',
    { content_name: 'prodotti', content_category: 'catalog' },
    { queueUntilConsent: true },
  );
});
