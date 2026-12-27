// Parcours complet dans un navigateur mobile, avec les en-têtes de sécurité du Caddyfile.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const racine = path.join(__dirname, '../public');
const captures = process.env.CAPTURES;
const csp = fs.readFileSync(path.join(__dirname, '../Caddyfile'), 'utf8').match(/Content-Security-Policy "(.*)"/)[1];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
let version = 'dev';
const BASE = '/aideRando/'; // sous-dossier, comme sur GitHub Pages
const serveur = http.createServer((q, s) => {
  const f = path.join(racine, path.normalize(q.url.replace(BASE, '/')).replace(/^\/$/, 'index.html'));
  if (!q.url.startsWith(BASE) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': types[path.extname(f)], 'content-security-policy': csp, 'cache-control': 'no-cache' });
  s.end(f.endsWith('sw.js') ? fs.readFileSync(f, 'utf8').replace("'dev'", `'${version}'`) : fs.readFileSync(f));
});
(async () => {
  await new Promise((ok) => serveur.listen(0, ok));
  // URL=http://localhost:8080/ teste une installation réelle (sans l'essai de mise à jour).
  const url = process.env.URL || `http://localhost:${serveur.address().port}${BASE}`;
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ ...devices['Pixel 7'], locale: 'fr-FR', geolocation: { latitude: 45.12345, longitude: 5.54321, accuracy: 8 }, permissions: ['geolocation', 'clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  const erreurs = [];
  p.on('pageerror', (e) => erreurs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const photo = async (n) => { if (captures) await p.screenshot({ path: path.join(captures, `${n}.png`) }); };
  const sansDebordement = async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `débordement ${p.url()}`);

  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await photo('1-accueil');
  await p.getByText('Créer une rando').click();
  await p.fill('[name=nom]', 'Tour <b>du</b> lac');
  await p.fill('[name=club]', 'Club A');
  await p.evaluate(() => { const d = new Date(); document.querySelector('[name=date]').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await p.selectOption('[name=forme]', 'itinerance');
  assert.ok(await p.isVisible('[name=jours]'));
  await p.fill('[name=distance]', '12');
  await sansDebordement();
  await p.getByText('Créer ma check-list').click();
  await p.waitForSelector('.frise');
  assert.equal(await p.textContent('#titre'), 'Tour <b>du</b> lac', 'le texte saisi est échappé');
  assert.ok(await p.getByText('au-dessus du maximum de 10 km').isVisible());
  await sansDebordement(); await photo('2-rando');

  // Tout le reste se fait sans réseau, après rechargement.
  await ctx.setOffline(true);
  serveur.closeAllConnections();
  await p.reload();
  await p.waitForSelector('.frise');
  await p.locator('.frise a').first().click();
  await p.locator('[data-cle="avant1.itineraire"] .coche').click();
  await p.locator('[data-cle="avant1.mairie"] .plus').click();
  await p.locator('[data-cle="avant1.mairie"] [data-contact=tel]').fill('04 00 00 00 00');
  await p.locator('[data-cle="avant1.mairie"] textarea').fill('Arrêté en cours');
  await p.locator('[data-cle="avant1.mairie"] [data-etat=rappeler]').check();
  await sansDebordement(); await photo('3-etape');
  await p.reload();
  assert.equal(await p.locator('[data-cle="avant1.itineraire"] .coche').getAttribute('aria-checked'), 'true');
  await p.locator('[data-cle="avant1.mairie"] .plus').click();
  assert.equal(await p.locator('[data-cle="avant1.mairie"] textarea').inputValue(), 'Arrêté en cours');
  assert.ok(await p.locator('[data-cle="avant1.dormir"]').isVisible());
  await p.fill('[name=titre]', 'Appeler le gîte'); await p.check('[name=toujours]'); await p.getByText('Ajouter', { exact: true }).click();
  assert.ok(await p.locator('.tache', { hasText: 'Appeler le gîte' }).isVisible());

  await p.click('#secours');
  await p.getByText('45.12345, 5.54321').first().waitFor();
  assert.equal(await p.locator('.numeros a').first().getAttribute('href'), 'tel:112');
  assert.match(await p.getAttribute('#sms114', 'href'), /^sms:114.*45\.12345/);
  await photo('4-secours');
  await p.click('#gps-copier');
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /45\.12345/);
  assert.ok(await p.locator('#d-secours #info', { hasText: 'Copié' }).isVisible());
  await p.click('#secours-fermer');

  await p.click('#retour');
  await p.locator('.frise a').nth(5).click();
  await p.waitForSelector('#f-ajout');
  assert.ok(await p.locator('.alerte', { hasText: 'Vérifier la météo ce matin' }).isVisible());
  await photo('5-jour');
  await p.locator('[data-cle="jour.accueil"] .plus').click();
  await p.locator('[data-cle="jour.accueil"] [data-act=message]').click();
  await p.locator('#d-message textarea').fill('Bonjour à tous');
  await p.getByText('Afficher en grand').click();
  assert.equal(await p.textContent('#grand-texte'), 'Bonjour à tous');
  await p.locator('#d-grand button').click(); await p.locator('[data-m=fermer]').click();

  // Position ajoutée à une note, puis tout cocher de l'étape 1 à 7.
  await p.click('#retour'); await p.locator('.frise a').nth(6).click();
  await p.locator('[data-cle="fin.incidents"] .plus').click();
  await p.locator('[data-cle="fin.incidents"] [data-act=position]').click();
  await p.waitForFunction(() => document.querySelector('[data-cle="fin.incidents"] textarea').value.includes('45.12345'));
  await p.click('#retour');
  for (let i = 0; i < 7; i++) {
    await p.locator('.frise a').nth(i).click();
    await p.waitForSelector('#f-ajout');
    for (;;) { const c = p.locator('.coche[aria-checked=false]').first(); if (!(await c.count())) break; await c.click(); }
    await p.click('#retour'); await p.waitForSelector('.frise');
  }
  assert.ok(await p.getByText('Tout est fait').isVisible());

  // Sauvegarde, suppression, restauration.
  await p.click('#retour'); await p.getByText('Réglages et sauvegarde').click();
  await sansDebordement(); await photo('6-reglages');
  await p.evaluate(() => { navigator.canShare = undefined; });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByText('Sauvegarder mes randos').click()]);
  const fichier = await dl.path();
  await p.click('#retour'); await p.locator('.carte').click(); await p.getByText('Supprimer').click();
  await p.getByText('Créer une rando').waitFor();
  assert.equal(await p.locator('.carte').count(), 0);
  await p.getByText('Réglages et sauvegarde').click();
  await p.setInputFiles('#fichier', { name: 's.json', mimeType: 'application/json', buffer: fs.readFileSync(fichier) });
  await p.click('#retour');
  await p.getByText('100 %').waitFor();

  // Mise à jour : proposée, et les données restent.
  if (!process.env.URL) {
    await ctx.setOffline(false); version = 'v2';
    await p.reload();
    await p.locator('#maj button').click();
    await p.waitForFunction(async () => (await caches.keys()).join() === 'aiderando-v2');
    await p.getByText('100 %').waitFor();
  }
  assert.deepEqual(erreurs, []);
  await nav.close(); serveur.close();
  console.log('Parcours complet : OK');
})().catch((e) => { console.error(e); process.exit(1); });
