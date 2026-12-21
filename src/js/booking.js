import { formatSelectedModel, parseModelParam } from './catalog.js';
import { getConfig } from './config.js';
import { mountConsentBanner } from './consent.js';
import { submitLead } from './form.js';
import {
  addDays,
  calculateQuote,
  defaultPairs,
  deliveryWindow,
  earliestStartDate,
  formatEUR,
  formatIT,
  parseISODate,
  resolvePlanValue,
  toISODate,
} from './pricing.js';
import { initTracking, track, trackOnce } from './tracking.js';
import { captureUtm } from './utm.js';

const STEPS = [
  { id: 1, key: 'audience', label: 'Per chi' },
  { id: 2, key: 'dates', label: 'Date' },
  { id: 3, key: 'kit', label: 'Modello' },
  { id: 4, key: 'delivery', label: 'Consegna' },
  { id: 5, key: 'summary', label: 'Riepilogo' },
  { id: 6, key: 'confirm', label: 'Conferma' },
];

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

const state = {
  step: 1,
  audience: 'privato',
  eventKind: 'matrimonio',
  startDate: '',
  endDate: '',
  pairs: 1,
  model: 'gen2',
  frame: 'wayfarer',
  preselectedFromUrl: false,
  addons: { protection: false, case: false, video: false },
  assignments: [{ role: '', name: '' }],
  albumNote: '',
  company: { name: '', eventType: 'retreat', participants: '' },
  delivery: {
    method: 'domicilio',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    cap: '',
    city: '',
    province: '',
    pickupPoint: '',
    notes: '',
  },
  terms: false,
  submitted: false,
  reference: '',
};

let calendarCursor = earliestStartDate();
let pickingEnd = false;

const $ = (selector, root = document) => root.querySelector(selector);
const $all = (selector, root = document) => [...root.querySelectorAll(selector)];

function readQuery() {
  const params = new URLSearchParams(window.location.search);
  const audience = params.get('per');
  const kind = params.get('kit');
  const rawModel = params.get('model') || params.get('modello');
  const parsedModel = parseModelParam(rawModel);
  if (parsedModel) {
    state.model = parsedModel.gen;
    state.frame = parsedModel.frame;
    state.preselectedFromUrl = true;
  }
  if (['privato', 'evento', 'azienda'].includes(audience)) state.audience = audience;
  if (kind === 'wedding') {
    state.audience = 'evento';
    state.eventKind = 'matrimonio';
    state.pairs = 3;
  } else if (kind === 'party') {
    state.audience = 'evento';
    state.eventKind = 'festa';
    state.pairs = 2;
  } else if (kind === 'team') {
    state.audience = 'azienda';
    state.pairs = 5;
  } else if (audience) {
    state.pairs = defaultPairs(state.audience);
  }
}

function persist() {
  sessionStorage.setItem('lfd_booking', JSON.stringify(state));
}

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('lfd_booking') || 'null');
    if (saved && !saved.submitted) Object.assign(state, saved);
  } catch {
    /* ignore */
  }
}

function maxPairs() {
  if (state.audience === 'privato') return 1;
  if (state.audience === 'evento') return 12;
  return 40;
}

function minPairs() {
  if (state.audience === 'azienda') return 5;
  if (state.audience === 'evento') return 2;
  return 1;
}

function syncAssignments() {
  const next = [];
  for (let i = 0; i < state.pairs; i += 1) {
    next.push(state.assignments[i] || { role: '', name: '' });
  }
  state.assignments = next;
}

function setAudience(audience) {
  state.audience = audience;
  state.pairs = defaultPairs(audience);
  if (audience === 'evento' && state.eventKind === 'festa') state.pairs = 2;
  if (audience === 'privato') state.addons.video = false;
  syncAssignments();
}

function renderSelectedModelBanner() {
  const banner = $('#selected-model-banner');
  if (!banner) return;
  const show = state.step < 6;
  banner.hidden = !show;
  if (!show) return;
  const label = formatSelectedModel(state.model, state.frame);
  const priceNote = state.model === 'gen3' ? 'Da 47 € / weekend (+12 € Gen 3)' : 'Da 35 € / weekend';
  const kicker = state.preselectedFromUrl ? 'Modello selezionato' : 'Modello attuale';
  banner.innerHTML =
    '<div>' +
      '<span class="selected-model-kicker">' + kicker + '</span>' +
      '<strong>' + label + '</strong>' +
      '<span class="selected-model-meta">' + priceNote + '</span>' +
    '</div>' +
    '<button type="button" class="selected-model-change" data-jump-model>Cambia</button>';
  banner.querySelector('[data-jump-model]')?.addEventListener('click', () => {
    state.step = 3;
    showStep();
  });
}

function renderProgress() {
  const list = $('#progress-list');
  list.innerHTML = STEPS.map((step) => {
    const status = step.id < state.step ? 'done' : step.id === state.step ? 'current' : 'todo';
    return '<li class="progress-item is-' + status + '"><span>' + step.id + '</span><em>' + step.label + '</em></li>';
  }).join('');
  $('#progress-label').textContent = 'Passo ' + Math.min(state.step, 5) + ' di 5';
  $('#progress-bar').style.width = (Math.min(state.step, 5) / 5) * 100 + '%';
}

function renderAudience() {
  $all('[data-audience]').forEach((btn) => {
    const active = btn.dataset.audience === state.audience;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  $('#event-kind-fields').hidden = state.audience !== 'evento';
  $('#company-fields').hidden = state.audience !== 'azienda';
  $all('[data-event-kind]').forEach((btn) => {
    const active = btn.dataset.eventKind === state.eventKind;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  $('#company-name').value = state.company.name;
  $('#company-event-type').value = state.company.eventType;
  $('#company-participants').value = state.company.participants;
}

function monthLabel(date) {
  return new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' }).format(date);
}

function renderCalendar() {
  const root = $('#calendar');
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const earliest = earliestStartDate();
  const { maxRentalDays } = getConfig();
  const start = parseISODate(state.startDate);
  const end = parseISODate(state.endDate);
  $('#cal-month').textContent = monthLabel(first);
  const cells = [];
  for (let i = 0; i < startOffset; i += 1) cells.push('<span class="cal-empty"></span>');
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const iso = toISODate(date);
    const disabled = date < earliest;
    const isStart = state.startDate === iso;
    const isEnd = state.endDate === iso;
    const inRange = start && end && date > start && date < end;
    const classes = ['cal-day', disabled ? 'is-disabled' : '', isStart ? 'is-start' : '', isEnd ? 'is-end' : '', inRange ? 'is-range' : ''].filter(Boolean).join(' ');
    cells.push('<button type="button" class="' + classes + '" data-date="' + iso + '" ' + (disabled ? 'disabled' : '') + ' aria-pressed="' + (isStart || isEnd) + '">' + day + '</button>');
  }
  root.innerHTML = '<div class="cal-weekdays">' + WEEKDAYS.map((d) => '<span>' + d + '</span>').join('') + '</div><div class="cal-grid">' + cells.join('') + '</div>';
  const windowInfo = deliveryWindow(state.startDate, state.endDate);
  const box = $('#delivery-window');
  if (!windowInfo) {
    box.innerHTML = '<p>Seleziona il primo e l’ultimo giorno di utilizzo. Minimo ' + getConfig().minRentalDays + ' giorni, massimo ' + maxRentalDays + '.</p>';
    return;
  }
  box.innerHTML =
    '<p><strong>Utilizzo:</strong> ' + formatIT(windowInfo.usageStart) + ' → ' + formatIT(windowInfo.usageEnd) + '</p>' +
    '<p><strong>Consegna prevista:</strong> ' + formatIT(windowInfo.arrival) + ', fascia 9:00–19:00 (il giorno prima).</p>' +
    '<p><strong>Reso:</strong> ' + formatIT(windowInfo.returnDate) + ', ritiro o punto di raccolta. Spedizione A/R inclusa.</p>';
}

function onPickDate(iso) {
  const date = parseISODate(iso);
  const earliest = earliestStartDate();
  if (date < earliest) return;
  const { minRentalDays, maxRentalDays } = getConfig();
  if (!state.startDate || (state.startDate && state.endDate) || !pickingEnd) {
    state.startDate = iso;
    state.endDate = '';
    pickingEnd = true;
  } else {
    let start = parseISODate(state.startDate);
    let end = date;
    if (end < start) { const tmp = start; start = end; end = tmp; }
    const days = Math.round((end - start) / 86400000) + 1;
    if (days < minRentalDays) end = addDays(start, minRentalDays - 1);
    if (days > maxRentalDays) end = addDays(start, maxRentalDays - 1);
    state.startDate = toISODate(start);
    state.endDate = toISODate(end);
    pickingEnd = false;
  }
  persist();
  renderCalendar();
  renderSummary();
}

function escapeAttr(value) {
  return String(value || '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

function renderKit() {
  $('#pairs-value').textContent = String(state.pairs);
  $('#pairs-minus').disabled = state.pairs <= minPairs();
  $('#pairs-plus').disabled = state.pairs >= maxPairs();
  $('#pairs-help').textContent =
    state.audience === 'privato'
      ? 'Per i privati il noleggio è di un paio.'
      : state.audience === 'azienda'
        ? 'Team Kit da 5 paia. Puoi aggiungerne altre in base ai partecipanti.'
        : 'Per eventi: minimo 2 paia. Wedding Kit 3 paia, Party Kit 2 paia.';
  $all('[data-model]').forEach((btn) => {
    const active = btn.dataset.model === state.model;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  $all('[data-frame]').forEach((btn) => {
    const active = btn.dataset.frame === state.frame;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  $('#addon-protection').checked = state.addons.protection;
  $('#addon-case').checked = state.addons.case;
  $('#addon-video').checked = state.addons.video;
  $('#addon-video-wrap').hidden = state.audience === 'privato';
  const multi = $('#multi-config');
  multi.hidden = state.audience === 'privato';
  if (state.audience !== 'privato') {
    syncAssignments();
    $('#assignment-list').innerHTML = state.assignments.map((item, index) =>
      '<div class="assign-row">' +
        '<label>Paio ' + (index + 1) + '<input type="text" data-assign-role="' + index + '" value="' + escapeAttr(item.role) + '" placeholder="Ruolo, es. sposa, testimone"></label>' +
        '<label>Nome<input type="text" data-assign-name="' + index + '" value="' + escapeAttr(item.name) + '" placeholder="Facoltativo"></label>' +
      '</div>'
    ).join('');
    $('#album-note').value = state.albumNote;
  }
}

function renderDelivery() {
  $all('[data-delivery]').forEach((btn) => {
    const active = btn.dataset.delivery === state.delivery.method;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  $('#address-fields').hidden = state.delivery.method !== 'domicilio';
  $('#pickup-fields').hidden = state.delivery.method !== 'ritiro';
  Object.entries({
    'first-name': state.delivery.firstName,
    'last-name': state.delivery.lastName,
    email: state.delivery.email,
    phone: state.delivery.phone,
    address: state.delivery.address,
    cap: state.delivery.cap,
    city: state.delivery.city,
    province: state.delivery.province,
    'pickup-point': state.delivery.pickupPoint,
    'delivery-notes': state.delivery.notes,
  }).forEach(([id, value]) => {
    const field = document.getElementById(id);
    if (field) field.value = value;
  });
}

const quote = () => calculateQuote(state);

function renderSummary() {
  const q = quote();
  const windowInfo = deliveryWindow(state.startDate, state.endDate);
  const modelLabel = formatSelectedModel(state.model, state.frame);
  const lines = q.lines.map((line) =>
    '<li class="' + (line.muted ? 'is-muted' : '') + '"><span>' + line.label + '</span><strong>' + (line.amount === 0 ? 'Inclusa' : formatEUR(line.amount)) + '</strong></li>'
  ).join('');
  const datesHtml = windowInfo
    ? '<p class="summary-dates">Consegna ' + formatIT(windowInfo.arrival, { day: 'numeric', month: 'short' }) + ' · Reso ' + formatIT(windowInfo.returnDate, { day: 'numeric', month: 'short' }) + '</p>'
    : '';
  const html =
    '<p class="eyebrow">Riepilogo</p>' +
    '<h2>' + formatEUR(q.total) + '</h2>' +
    '<p class="summary-model">' + modelLabel + '</p>' +
    '<p class="summary-note">Importo indicativo. Nessun pagamento in questa fase.</p>' +
    '<ul class="summary-lines">' + (lines || '<li><span>Completa date e quantità</span><strong>—</strong></li>') + '</ul>' +
    '<p class="deposit-note">Cauzione ' + formatEUR(q.deposit) + ' come pre-autorizzazione sulla carta, non addebitata ora. ' + q.pairs + ' ' + (q.pairs === 1 ? 'paio' : 'paia') + ' × 150 €.</p>' +
    datesHtml;
  $('#summary-desktop').innerHTML = html;
  $('#summary-mobile-total').textContent = q.days ? formatEUR(q.total) : '—';
  $('#review-box').innerHTML = html;
}

function renderConfirm() {
  const box = $('#confirm-box');
  if (!state.submitted) { box.innerHTML = ''; return; }
  box.innerHTML =
    '<p class="eyebrow">Pre-prenotazione inviata</p>' +
    '<h2>Ti contattiamo entro 48 ore.</h2>' +
    '<p>Richiesta <strong>' + state.reference + '</strong> registrata per <strong>' + formatSelectedModel(state.model, state.frame) + '</strong>. Nessun pagamento effettuato: riceverai un link per confermare disponibilità e saldo.</p>' +
    '<a class="btn btn-primary" href="./index.html">Torna alla home</a>';
}

function showStep() {
  $all('[data-step]').forEach((section) => {
    section.hidden = Number(section.dataset.step) !== state.step;
  });
  $('#booking-nav').hidden = state.step === 6;
  document.querySelector('.booking-layout')?.classList.toggle('is-complete', state.step === 6);
  $('#btn-back').hidden = state.step === 1 || state.step === 6;
  $('#btn-next').textContent = state.step === 5 ? 'Invia pre-prenotazione' : 'Continua';
  renderSelectedModelBanner();
  renderProgress();
  renderAudience();
  renderCalendar();
  renderKit();
  renderDelivery();
  renderSummary();
  renderConfirm();
  persist();
  if (state.step < 6) {
    track('BookingStep', {
      step: STEPS[state.step - 1].key,
      step_number: state.step,
      audience: state.audience,
      model: state.frame + '-' + state.model,
    });
  }
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function collectDelivery() {
  state.delivery.firstName = $('#first-name').value.trim();
  state.delivery.lastName = $('#last-name').value.trim();
  state.delivery.email = $('#email').value.trim();
  state.delivery.phone = $('#phone').value.trim();
  state.delivery.address = $('#address').value.trim();
  state.delivery.cap = $('#cap').value.trim();
  state.delivery.city = $('#city').value.trim();
  state.delivery.province = $('#province').value.trim();
  state.delivery.pickupPoint = $('#pickup-point').value.trim();
  state.delivery.notes = $('#delivery-notes').value.trim();
}

function validateStep() {
  const error = $('#step-error');
  error.hidden = true;
  error.textContent = '';
  if (state.step === 1) {
    if (state.audience === 'azienda' && !$('#company-name').value.trim()) {
      error.textContent = 'Inserisci il nome dell’azienda o dell’ente.';
      error.hidden = false;
      return false;
    }
    state.company.name = $('#company-name').value.trim();
    state.company.eventType = $('#company-event-type').value;
    state.company.participants = $('#company-participants').value.trim();
  }
  if (state.step === 2 && (!state.startDate || !state.endDate)) {
    error.textContent = 'Seleziona il primo e l’ultimo giorno di utilizzo.';
    error.hidden = false;
    return false;
  }
  if (state.step === 4) {
    collectDelivery();
    const d = state.delivery;
    if (!d.firstName || !d.lastName || !d.email || !d.phone) {
      error.textContent = 'Inserisci nome, cognome, email e telefono.';
      error.hidden = false;
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
      error.textContent = 'Inserisci un indirizzo email valido.';
      error.hidden = false;
      return false;
    }
    if (d.method === 'domicilio' && (!d.address || !d.cap || !d.city || !d.province)) {
      error.textContent = 'Completa l’indirizzo di consegna.';
      error.hidden = false;
      return false;
    }
    if (d.method === 'ritiro' && !d.pickupPoint) {
      error.textContent = 'Indica città o punto di ritiro preferito.';
      error.hidden = false;
      return false;
    }
  }
  if (state.step === 5) {
    state.terms = $('#terms').checked;
    if (!state.terms) {
      error.textContent = 'Per inviare la pre-prenotazione devi accettare i termini.';
      error.hidden = false;
      return false;
    }
  }
  return true;
}

async function submitBooking() {
  const q = quote();
  const windowInfo = deliveryWindow(state.startDate, state.endDate);
  const payload = {
    type: 'pre-prenotazione',
    audience: state.audience,
    eventKind: state.eventKind,
    company: state.company,
    startDate: state.startDate,
    endDate: state.endDate,
    arrivalDate: windowInfo ? toISODate(windowInfo.arrival) : '',
    returnDate: windowInfo ? toISODate(windowInfo.returnDate) : '',
    pairs: state.pairs,
    model: state.model,
    frame: state.frame,
    modelLabel: formatSelectedModel(state.model, state.frame),
    addons: state.addons,
    assignments: state.assignments,
    albumNote: state.albumNote,
    delivery: state.delivery,
    quote: q,
    payment: 'none',
    note: 'Pre-prenotazione senza pagamento. Contatto entro 48 ore con link di pagamento.',
  };
  $('#btn-next').disabled = true;
  try {
    await submitLead(payload);
    state.submitted = true;
    state.reference = 'LFD-' + String(Date.now()).slice(-6);
    state.step = 6;
    sessionStorage.removeItem('lfd_booking');
    const planValue = resolvePlanValue(state, q);
    trackOnce('prenota:Lead:' + state.reference, 'Lead', {
      content_name: 'pre-prenotazione',
      content_category: state.audience,
      model: state.frame + '-' + state.model,
      value: planValue,
      currency: 'EUR',
      pairs: state.pairs,
      estimated_total: q.total,
    });
    showStep();
  } catch (error) {
    const err = $('#step-error');
    err.textContent = error.message || 'Errore di invio. Riprova tra poco.';
    err.hidden = false;
  } finally {
    $('#btn-next').disabled = false;
  }
}

function bindEvents() {
  $all('[data-audience]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setAudience(btn.dataset.audience);
      renderAudience();
      renderSummary();
      persist();
    });
  });
  $all('[data-event-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.eventKind = btn.dataset.eventKind;
      if (state.audience === 'evento') state.pairs = state.eventKind === 'matrimonio' ? 3 : 2;
      renderAudience();
      renderSummary();
      persist();
    });
  });
  $('#cal-prev').addEventListener('click', () => {
    calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() - 1, 1);
    renderCalendar();
  });
  $('#cal-next').addEventListener('click', () => {
    calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1);
    renderCalendar();
  });
  $('#calendar').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-date]');
    if (!btn || btn.disabled) return;
    onPickDate(btn.dataset.date);
  });
  $('#pairs-minus').addEventListener('click', () => {
    state.pairs = Math.max(minPairs(), state.pairs - 1);
    renderKit();
    renderSummary();
    persist();
  });
  $('#pairs-plus').addEventListener('click', () => {
    state.pairs = Math.min(maxPairs(), state.pairs + 1);
    renderKit();
    renderSummary();
    persist();
  });
  $all('[data-model]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.model = btn.dataset.model;
      renderKit();
      renderSelectedModelBanner();
      renderSummary();
      persist();
    });
  });
  $all('[data-frame]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.frame = btn.dataset.frame;
      renderKit();
      renderSelectedModelBanner();
      renderSummary();
      persist();
    });
  });
  $('#addon-protection').addEventListener('change', (e) => { state.addons.protection = e.target.checked; renderSummary(); persist(); });
  $('#addon-case').addEventListener('change', (e) => { state.addons.case = e.target.checked; renderSummary(); persist(); });
  $('#addon-video').addEventListener('change', (e) => { state.addons.video = e.target.checked; renderSummary(); persist(); });
  $('#assignment-list').addEventListener('input', (event) => {
    const roleIdx = event.target.dataset.assignRole;
    const nameIdx = event.target.dataset.assignName;
    if (roleIdx !== undefined) state.assignments[Number(roleIdx)].role = event.target.value;
    if (nameIdx !== undefined) state.assignments[Number(nameIdx)].name = event.target.value;
    persist();
  });
  $('#album-note').addEventListener('input', (e) => { state.albumNote = e.target.value; persist(); });
  $all('[data-delivery]').forEach((btn) => {
    btn.addEventListener('click', () => { state.delivery.method = btn.dataset.delivery; renderDelivery(); persist(); });
  });
  $('#btn-back').addEventListener('click', () => { if (state.step > 1) { state.step -= 1; showStep(); } });
  $('#btn-next').addEventListener('click', () => {
    if (!validateStep()) return;
    if (state.step === 5) { submitBooking(); return; }
    state.step += 1;
    showStep();
  });
  $('#summary-mobile-toggle').addEventListener('click', () => {
    const panel = $('#summary-desktop');
    const open = panel.classList.toggle('is-open');
    $('#summary-mobile-toggle').setAttribute('aria-expanded', String(open));
  });
}

document.addEventListener('DOMContentLoaded', () => {
  captureUtm();
  mountConsentBanner();
  initTracking();
  restore();
  readQuery();
  bindEvents();
  showStep();
  trackOnce(
    'prenota:InitiateCheckout',
    'InitiateCheckout',
    {
      content_name: 'prenota',
      content_category: state.audience || 'privato',
      model: state.frame + '-' + state.model,
    },
    { queueUntilConsent: true },
  );
});
