import { getConfig } from './config.js';

export async function submitLead(payload) {
  const config = getConfig();
  const body = {
    ...payload,
    source: 'lensforaday-web',
    submittedAt: new Date().toISOString(),
  };

  if (!config.formEndpoint || config.formProvider === 'mock') {
    console.info('[LensForADay mock submission]', body);
    await new Promise((resolve) => setTimeout(resolve, 450));
    return { ok: true, mode: 'mock', body };
  }

  const headers = { Accept: 'application/json' };
  let requestBody;
  if (config.formProvider === 'apps-script') {
    headers['Content-Type'] = 'text/plain;charset=utf-8';
    requestBody = JSON.stringify(body);
  } else {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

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
