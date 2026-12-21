import { resolveHeroVariant } from './config.js';
import { mountConsentBanner } from './consent.js';
import { initTracking, track, trackOnce } from './tracking.js';
import { submitLead } from './form.js';
import { captureUtm, decorateBookingLinks, populateUtmHiddenFields } from './utm.js';

function initHeroVariant() {
  const variant = resolveHeroVariant();
  const titleEl = document.querySelector('[data-hero-title]');
  const subEl = document.querySelector('[data-hero-subtitle]');
  if (titleEl && variant.title) titleEl.textContent = variant.title;
  if (subEl && variant.subtitle) subEl.textContent = variant.subtitle;
  document.documentElement.dataset.heroVariant = variant.key;
  return variant.key;
}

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

function initReveal() {
  document.documentElement.classList.add('js');
  const nodes = document.querySelectorAll('.reveal');
  if (!nodes.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nodes.forEach((node) => node.classList.add('is-in'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
  );
  nodes.forEach((node) => observer.observe(node));
  window.setTimeout(() => {
    nodes.forEach((node) => node.classList.add('is-in'));
  }, 1500);
}

function initFaq() {
  document.querySelectorAll('.faq-item').forEach((item) => {
    const button = item.querySelector('button');
    const panel = item.querySelector('.faq-panel');
    if (!button || !panel) return;
    button.addEventListener('click', () => {
      const open = item.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    });
  });
}

function initQuoteForm(utm) {
  const form = document.querySelector('#quote-form');
  if (!form) return;
  populateUtmHiddenFields(form, utm);
  const status = form.querySelector('[data-form-status]');
  let submitting = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.company || !data.email || !data.pairs) {
      status.textContent = 'Compila azienda, email e numero di paia.';
      return;
    }
    submitting = true;
    status.textContent = 'Invio in corso…';
    try {
      await submitLead({ type: 'preventivo-azienda', ...data });
      const pairs = Number(data.pairs) || 5;
      track('Contact', {
        content_name: 'preventivo-azienda',
        content_category: 'azienda',
        value: 249,
        currency: 'EUR',
        pairs,
      });
      track('Lead_B2B', { content_name: 'preventivo-azienda', pairs, value: 249, currency: 'EUR' });
      form.reset();
      populateUtmHiddenFields(form, utm);
      status.textContent = 'Richiesta ricevuta. Ti ricontattiamo entro 48 ore con una proposta.';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submitting = false;
    }
  });
}

function initProductCards() {
  document.querySelectorAll('[data-select-model]').forEach((el) => {
    el.addEventListener('click', () => {
      const model = el.dataset.selectModel || '';
      if (!model) return;
      track('AddToCart', {
        content_name: model,
        content_category: 'rental-model',
        value: Number(el.dataset.price || 35),
        currency: 'EUR',
        source: 'home',
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const utm = captureUtm();
  mountConsentBanner();
  initTracking();
  const heroVariant = initHeroVariant();
  decorateBookingLinks(document, utm);
  initNav();
  initReveal();
  initFaq();
  initQuoteForm(utm);
  initProductCards();
  trackOnce(
    'landing:ViewContent',
    'ViewContent',
    { content_name: 'landing', content_category: 'rental', hero_variant: heroVariant },
    { queueUntilConsent: true },
  );
});
