# LensForADay

Sito statico in italiano: landing marketing e flusso di pre-prenotazione per il noleggio di smart glasses.

## Avvio locale

```bash
npm install
npm run dev
```

Build di produzione:

```bash
npm test
npm run build
npm run preview
```

L’output statico è in `dist/`. I path sono relativi (`base: './'`), quindi il sito funziona sia come project page GitHub (`https://utente.github.io/repo/`) sia sul dominio `lensforaday.com`.

## Configurazione form e tracking

Modifica `public/config.js` (copiato in `dist/config.js` al build):

- `formEndpoint`: URL Formspree, Tally o Google Apps Script. Vuoto = mock locale (successo + JSON in console).
- `formProvider`: `mock` | `formspree` | `tally` | `apps-script`
- `metaPixelId`, `ga4MeasurementId`, `plausibleDomain`: lascia vuoti finché non hai gli ID reali.

Gli script di terze parti partono solo dopo il consenso cookie.

Per Formspree usa l’endpoint `https://formspree.io/f/xxxxxx`. Per Google Apps Script imposta `formProvider` a `apps-script` (invio `text/plain` per evitare il preflight).

## Deploy su GitHub Pages

1. Crea un repository GitHub e fai push di `main`.
2. In **Settings → Pages** scegli **GitHub Actions** come source.
3. Il workflow `.github/workflows/deploy-pages.yml` esegue test, build e deploy di `dist/`.
4. Per un project page non serve altro: i link relativi restano validi.

### Dominio personalizzato (CNAME)

Non impostare il DNS da questo repository. Quando vorrai usare `lensforaday.com`:

1. Crea `public/CNAME` con una sola riga: `lensforaday.com`
2. In GitHub Pages indica lo stesso dominio
3. Dal registrar, punta il dominio secondo la documentazione GitHub Pages (record A/AAAA per l’apex, CNAME `www` verso `utente.github.io`)
4. Attendi la verifica e abilita HTTPS

Un file di esempio è in `docs/CNAME.example`.

## Note di prodotto

- Pre-prenotazione senza pagamento: contatto entro 48 ore con link di pagamento.
- Consegna il giorno prima dell’inizio utilizzo; reso il giorno dopo.
- Noleggio minimo 2 giorni; prima data utile = oggi + 4 giorni.
- Supplemento Gen 3, custodia extra e montaggio video sono placeholder di prezzo.

## Marchi

Ray-Ban e Meta sono marchi dei rispettivi titolari. LensForADay è un servizio indipendente di noleggio, non affiliato.

Fotografie: Unsplash License. Font: Manrope e Inter (SIL Open Font License).
