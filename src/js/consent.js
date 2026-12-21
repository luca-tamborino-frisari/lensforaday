const KEY = 'lfd_consent_v1';

export function readConsent() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

export function writeConsent(consent) {
  const value = {
    necessary: true,
    statistics: Boolean(consent.statistics),
    marketing: Boolean(consent.marketing),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(KEY, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent('lfd:consent', { detail: value }));
  return value;
}

export function mountConsentBanner() {
  if (document.getElementById('cookie-banner')) return;
  const existing = readConsent();
  const banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.className = 'cookie-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-labelledby', 'cookie-title');
  banner.setAttribute('aria-describedby', 'cookie-desc');
  banner.hidden = Boolean(existing);
  banner.innerHTML = `
    <div class="cookie-card">
      <p class="eyebrow">Privacy</p>
      <h2 id="cookie-title">Cookie e misurazione</h2>
      <p id="cookie-desc">Usiamo cookie tecnici necessari al funzionamento del sito. Statistiche e marketing restano spenti finché non li autorizzi. Puoi cambiare idea in qualsiasi momento dalla <a href="./cookie.html">Cookie Policy</a>.</p>
      <div class="cookie-prefs" id="cookie-prefs" hidden>
        <label class="check"><input type="checkbox" checked disabled> Necessari</label>
        <label class="check"><input type="checkbox" id="consent-stats"> Statistiche (GA4 / Plausible)</label>
        <label class="check"><input type="checkbox" id="consent-mkt"> Marketing (Meta Pixel)</label>
      </div>
      <div class="cookie-actions">
        <button type="button" class="btn btn-ghost" data-consent="reject">Solo necessari</button>
        <button type="button" class="btn btn-ghost" data-consent="customize">Personalizza</button>
        <button type="button" class="btn btn-primary" data-consent="accept">Accetta tutti</button>
        <button type="button" class="btn btn-primary" data-consent="save" hidden>Salva preferenze</button>
      </div>
    </div>
  `;
  document.body.appendChild(banner);

  const prefs = banner.querySelector('#cookie-prefs');
  const saveBtn = banner.querySelector('[data-consent="save"]');
  const customizeBtn = banner.querySelector('[data-consent="customize"]');

  banner.addEventListener('click', (event) => {
    const action = event.target.closest('[data-consent]')?.dataset.consent;
    if (!action) return;
    if (action === 'customize') {
      prefs.hidden = false;
      saveBtn.hidden = false;
      customizeBtn.hidden = true;
      return;
    }
    if (action === 'accept') {
      writeConsent({ statistics: true, marketing: true });
    } else if (action === 'reject') {
      writeConsent({ statistics: false, marketing: false });
    } else if (action === 'save') {
      writeConsent({
        statistics: banner.querySelector('#consent-stats').checked,
        marketing: banner.querySelector('#consent-mkt').checked,
      });
    }
    banner.hidden = true;
  });

  document.querySelectorAll('[data-open-consent]').forEach((el) => {
    el.addEventListener('click', (event) => {
      event.preventDefault();
      banner.hidden = false;
      prefs.hidden = false;
      saveBtn.hidden = false;
      const current = readConsent();
      banner.querySelector('#consent-stats').checked = Boolean(current?.statistics);
      banner.querySelector('#consent-mkt').checked = Boolean(current?.marketing);
    });
  });
}
