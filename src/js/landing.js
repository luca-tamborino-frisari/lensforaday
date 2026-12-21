import { mountConsentBanner } from './consent.js';
import { initTracking, track } from './tracking.js';
import { submitLead } from './form.js';

function bookingUrl(params = {}) {
  const url = new URL('./prenota.html', window.location.href);
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  return url.pathname + url.search;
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
  }, 1800);
}

function initFaq() {
  document.querySelectorAll('.faq-item').forEach((item) => {
    const button = item.querySelector('button');
    const panel = item.querySelector('.faq-panel');
    button.addEventListener('click', () => {
      const open = item.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    });
  });
}

function initQuoteForm() {
  const form = document.querySelector('#quote-form');
  if (!form) return;
  const status = form.querySelector('[data-form-status]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.company || !data.email || !data.pairs) {
      status.textContent = 'Compila azienda, email e numero di paia.';
      return;
    }
    status.textContent = 'Invio in corso…';
    try {
      await submitLead({ type: 'preventivo-azienda', ...data });
      track('Lead', { content_name: 'preventivo-azienda' });
      form.reset();
      status.textContent = 'Richiesta ricevuta. Ti ricontattiamo entro 48 ore con una proposta.';
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

function initCtas() {
  document.querySelectorAll('[data-book]').forEach((el) => {
    el.addEventListener('click', () => {
      track('InitiateCheckout', { content_name: 'cta', step: 'entry' });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  mountConsentBanner();
  initTracking();
  initNav();
  initReveal();
  initFaq();
  initQuoteForm();
  initCtas();
  track('ViewContent', { content_name: 'landing', content_category: 'rental' });
});

export { bookingUrl };
