import { getConfig } from './config.js';
import { getUtm } from './utm.js';

export async function submitLead(payload) {
  const config = getConfig();
  const utm = getUtm();
  const body = {
    ...utm,
    ...payload,
    utm,
    source: 'lensforaday-web',
    submittedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    window.LFD_SUBMISSIONS = window.LFD_SUBMISSIONS || [];
    window.LFD_SUBMISSIONS.push(body);
  }

  if (!config.formEndpoint || config.formProvider === 'mock') {
    console.info('[LensForADay mock submission]', body);
    await new Promise((resolve) => setTimeout(resolve, 250));
    return { ok: true, mode: 'mock', body };
  }

  const headers = { Accept: 'application/json' };
  headers['Content-Type'] =
    config.formProvider === 'apps-script' ? 'text/plain;charset=utf-8' : 'application/json';
  const requestBody = JSON.stringify(body);

  const response = await fetch(config.formEndpoint, {
    method: 'POST',
    headers,
    body: requestBody,
  });

  if (!response.ok) {
    throw new Error('Invio non riuscito. Riprova tra poco o scrivici via email.');
  }

  return { ok: true, mode: config.formProvider, body };
}
