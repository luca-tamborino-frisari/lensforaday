import { getConfig } from './config.js';

export const PRICES = {
  weekend: 35,
  week: 59,
  extraDay: 12,
  protection: 9,
  extraCase: 7,
  gen3Surcharge: 12,
  videoEdit: 79,
  depositPerPair: 150,
  weddingKit: { pairs: 3, price: 129, maxDays: 3 },
  partyKit: { pairs: 2, price: 79, maxDays: 3 },
  teamKit: { pairs: 5, price: 249, maxDays: 3 },
};

export function parseISODate(value) {
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function diffDays(start, end) {
  const a = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const b = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((b - a) / 86400000);
}

export function rentalDays(startISO, endISO) {
  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  if (!start || !end) return 0;
  return diffDays(start, end) + 1;
}

export function formatIT(date, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
  if (!date) return '';
  return new Intl.DateTimeFormat('it-IT', options).format(date);
}

export function formatEUR(amount) {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function earliestStartDate(today = new Date()) {
  const { leadTimeDays } = getConfig();
  return addDays(new Date(today.getFullYear(), today.getMonth(), today.getDate()), leadTimeDays);
}

export function deliveryWindow(startISO, endISO) {
  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  if (!start || !end) return null;
  return {
    arrival: addDays(start, -1),
    usageStart: start,
    usageEnd: end,
    returnDate: addDays(end, 1),
  };
}

function perPairBase(days) {
  if (days <= 3) {
    return { packageName: 'Weekend', amount: PRICES.weekend, extraDays: 0 };
  }
  if (days <= 7) {
    return { packageName: 'Settimana', amount: PRICES.week, extraDays: 0 };
  }
  const extraDays = days - 7;
  return {
    packageName: 'Settimana + giorni extra',
    amount: PRICES.week + extraDays * PRICES.extraDay,
    extraDays,
  };
}

function volumeRate(audience, pairs) {
  if (audience === 'privato' || pairs < 2) return 0;
  if (pairs >= 5) return 0.15;
  if (pairs >= 3) return 0.1;
  return 0.05;
}

function kitFor(state, days) {
  const pairs = state.pairs;
  if (state.audience === 'evento' && state.eventKind === 'matrimonio' && pairs === 3 && days <= 3) {
    return { name: 'Wedding Kit', ...PRICES.weddingKit };
  }
  if (state.audience === 'evento' && state.eventKind === 'festa' && pairs === 2 && days <= 3) {
    return { name: 'Party Kit', ...PRICES.partyKit };
  }
  if (state.audience === 'azienda' && pairs >= 5 && days <= 3) {
    return { name: 'Team Kit', ...PRICES.teamKit };
  }
  return null;
}

export function calculateQuote(state) {
  const days = rentalDays(state.startDate, state.endDate);
  const pairs = Math.max(1, Number(state.pairs) || 1);
  const lines = [];
  let rental = 0;
  let discount = 0;
  let kit = null;

  if (days > 0) {
    kit = kitFor(state, days);
    if (kit) {
      const included = Math.min(pairs, kit.pairs);
      rental = kit.price;
      lines.push({
        label: `${kit.name} · ${included} ${included === 1 ? 'paio' : 'paia'} · fino a 3 giorni`,
        amount: kit.price,
      });
      const extraPairs = Math.max(0, pairs - kit.pairs);
      if (extraPairs > 0) {
        const extraAmount = extraPairs * PRICES.weekend;
        rental += extraAmount;
        lines.push({
          label: `${extraPairs} ${extraPairs === 1 ? 'paio aggiuntivo' : 'paia aggiuntive'} · tariffa Weekend`,
          amount: extraAmount,
        });
      }
    } else {
      const base = perPairBase(days);
      const gross = base.amount * pairs;
      const rate = volumeRate(state.audience, pairs);
      discount = Math.round(gross * rate * 100) / 100;
      rental = gross - discount;
      lines.push({
        label: `${base.packageName} · ${pairs} ${pairs === 1 ? 'paio' : 'paia'} · ${days} giorni`,
        amount: gross,
      });
      if (base.extraDays > 0) {
        lines.push({
          label: `di cui ${base.extraDays} ${base.extraDays === 1 ? 'giorno extra' : 'giorni extra'} × ${formatEUR(PRICES.extraDay)}`,
          amount: base.extraDays * PRICES.extraDay * pairs,
          muted: true,
        });
      }
      if (discount > 0) {
        lines.push({
          label: `Sconto volume ${Math.round(rate * 100)}%`,
          amount: -discount,
        });
      }
    }
  }

  const gen3 = state.model === 'gen3' ? PRICES.gen3Surcharge * pairs : 0;
  if (gen3) {
    lines.push({ label: `Supplemento Gen 3 · ${pairs} ${pairs === 1 ? 'paio' : 'paia'}`, amount: gen3 });
  }

  const protection = state.addons?.protection ? PRICES.protection * pairs : 0;
  if (protection) {
    lines.push({ label: `Protezione danni · ${pairs} ${pairs === 1 ? 'paio' : 'paia'}`, amount: protection });
  }

  const extraCase = state.addons?.case ? PRICES.extraCase * pairs : 0;
  if (extraCase) {
    lines.push({ label: `Custodia ricarica extra · ${pairs} ${pairs === 1 ? 'paio' : 'paia'}`, amount: extraCase });
  }

  const video = state.addons?.video && state.audience !== 'privato' ? PRICES.videoEdit : 0;
  if (video) {
    lines.push({ label: 'Montaggio video POV', amount: video });
  }

  lines.push({ label: 'Spedizione andata e ritorno', amount: 0 });

  const total = rental + gen3 + protection + extraCase + video;
  const deposit = PRICES.depositPerPair * pairs;

  return {
    days,
    pairs,
    kit: kit?.name || null,
    lines,
    rental,
    discount,
    total,
    deposit,
  };
}

export function defaultPairs(audience) {
  if (audience === 'azienda') return 5;
  if (audience === 'evento') return 3;
  return 1;
}

export function resolvePlanValue(state, quote) {
  if (state.audience === 'azienda') return 249;
  if (state.audience === 'evento') {
    return state.eventKind === 'matrimonio' ? 129 : 79;
  }
  const days = quote?.days || 0;
  return days >= 4 ? 59 : 35;
}
