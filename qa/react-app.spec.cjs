const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');

const root = path.resolve('dist');
const mime = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg'};
const server = http.createServer((req, res) => {
  const relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const selectedRoot = relative.startsWith('/native/') ? path.resolve('android-capacitor/www') : root;
  const pathname = relative.startsWith('/native/') ? relative.slice('/native'.length) : relative;
  const file = path.resolve(selectedRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(selectedRoot + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {res.writeHead(404).end(); return;}
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-cache');
  fs.createReadStream(file).pipe(res);
});
const sizes = [{name: 'mobile', width: 390, height: 844}, {name: 'tablet', width: 768, height: 1024}, {name: 'tablet-landscape', width: 1024, height: 768}, {name: 'desktop', width: 1440, height: 900}];
fs.mkdirSync('qa-screenshots', {recursive: true});

async function fixtures(page, base) {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.route('**/api.aladhan.com/**', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({code: 200, data: {timings: {Fajr: '05:12', Dhuhr: '12:20', Asr: '15:30', Maghrib: '18:10', Isha: '19:40'}}})}));
  await page.route('**/feeds/posts/default?**', route => {
    const callback = new URL(route.request().url()).searchParams.get('callback');
    const feed = {feed: {entry: [{title: {$t: 'Panduan Umrah — Artikel Ujian'}, content: {$t: `<div><img src="${base}/kaaba.jpg"></div><h2>Pengenalan Umrah</h2><p>Kandungan artikel yang dikekalkan.</p><script>window.unsafeArticle=true</script><a href="javascript:alert(1)" onclick="window.unsafeArticle=true">Pautan ujian</a>`}, published: {$t: '2026-10-22T08:00:00.000Z'}, link: [{rel: 'alternate', href: 'https://www.safamarwah.my/artikel-ujian'}], category: [{term: 'Panduan'}]}]}};
    return route.fulfill({contentType: 'application/javascript', body: callback + '(' + JSON.stringify(feed) + ');'});
  });
  await page.route('https://translate.googleapis.com/**', route => {
    const query = new URL(route.request().url()).searchParams.get('q');
    return route.fulfill({contentType: 'application/json', body: JSON.stringify([[[query, query]]])});
  });
}
async function noOverflow(page, label) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 3), false, `${label}: horizontal overflow`);
}
async function open(page, base, route, selector) {
  await page.goto(base + '/#' + route);
  await page.locator(selector).first().waitFor();
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const browser = await chromium.launch({headless: true, executablePath, args: ['--no-sandbox']});
  try {
    for (const size of sizes) {
      const context = await browser.newContext({viewport: {width: size.width, height: size.height}, serviceWorkers: 'block'});
      const page = await context.newPage();
      const errors = [], scripts = [];
      page.on('request', request => {if (request.resourceType() === 'script') scripts.push(request.url());});
      page.on('pageerror', error => errors.push(error.message));
      await fixtures(page, base);
      await open(page, base, 'home', '#sm-articles-home-grid .sm-home-editorial-card');
      assert.equal(scripts.some(url => /\/(?:Search|Guides|References)-/.test(url)), false, 'Home must not eagerly request secondary pages or search');
      const menu = await page.locator('.dash-grid strong').allTextContents();
      assert.deepEqual(menu, ['Panduan', 'Doa & Zikir', 'Checklist', 'FAQ Umrah', 'Miqat & Peta', 'Rukun & Wajib Umrah', 'Bahasa']);
      assert.deepEqual(await page.locator('.bottom-inner button').allTextContents(), ['Utama', 'Panduan', 'Doa', 'Artikel']);
      assert.equal(await page.getByText('Kad Umrah Digital', {exact: true}).count(), 0);
      await page.locator('#prayer-makkah .prayer-times b').first().waitFor();
      assert.equal(await page.locator('#prayer-makkah .prayer-times b').count(), 5);
      if (await page.locator('#prayer-tab-madinah').isVisible()) {
        await page.locator('#prayer-tab-madinah').click();
      } else {
        assert.equal(await page.locator('#prayer-makkah').isVisible(), true);
      }
      assert.equal(await page.locator('#prayer-madinah').isVisible(), true);
      await noOverflow(page, size.name + ' home');
      await page.screenshot({path: `qa-screenshots/${size.name}-home.png`, fullPage: true});
      await page.locator('.dash-grid button').filter({hasText: 'Panduan'}).first().click();
      await page.locator('.steps .step').first().waitFor();
      assert.equal(await page.locator('.steps .step').count(), 8);
      await noOverflow(page, size.name + ' guides');
      await page.screenshot({path: `qa-screenshots/${size.name}-guides.png`, fullPage: true});
      for (let index = 0; index < 8; index++) {
        await open(page, base, 'step/' + index, '.step-panel');
        assert.match(await page.locator('.sm-step-banner').innerText(), new RegExp('Langkah ' + (index + 1)));
        await page.getByRole('button', {name: 'Niat & Doa', exact: true}).click();
        assert.ok((await page.locator('#step-related').innerText()).length > 10);
        await page.getByRole('button', {name: 'Nota Penting', exact: true}).click();
        assert.ok((await page.locator('#step-note').innerText()).length > 10);
        await noOverflow(page, size.name + ' step/' + index);
      }
      await page.getByRole('button', {name: 'Selesai panduan', exact: true}).click();
      await page.getByText('Panduan Selesai Dibaca', {exact: true}).waitFor();
      await open(page, base, 'steps', '.sm-resume');
      await page.locator('.sm-resume').click();
      await page.waitForURL('**/#step/7');
      await open(page, base, 'step/0', '.step-panel');
      await open(page, base, 'steps', '.sm-resume');
      await page.locator('.sm-resume').click();
      await page.waitForURL('**/#step/0');
      await open(page, base, 'dua', '#results .card');
      const originalArabic = await page.locator('.arabic').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      const originalTranslation = await page.locator('.translation').first().evaluate(el => getComputedStyle(el).fontSize);
      await page.getByRole('button', {name: 'Besarkan tulisan Arab', exact: true}).click();
      assert.ok(await page.locator('.arabic').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize)) > originalArabic);
      assert.equal(await page.locator('.translation').first().evaluate(el => getComputedStyle(el).fontSize), originalTranslation);
      await page.reload();
      await page.locator('.sm-arabic-control output').waitFor();
      assert.equal(await page.locator('.sm-arabic-control output').innerText(), '110%');
      await page.getByRole('button', {name: 'Tetap semula', exact: true}).click();
      assert.equal(await page.locator('.sm-arabic-control output').innerText(), '100%');
      assert.equal(await page.locator('#results .card').count(), 11);
      await page.locator('#q').fill('Yunus');
      assert.equal(await page.locator('#results .card').count(), 1);
      await noOverflow(page, size.name + ' dua');
      await open(page, base, 'checklist', '[data-phase-check]');
      assert.equal(await page.locator('[data-phase-check]').count(), 10);
      await page.locator('[data-phase-check="0"]').check();
      await page.reload();
      assert.equal(await page.locator('[data-phase-check="0"]').isChecked(), true);
      const custom = page.locator('#personal-item');
      await custom.fill('  Ubat peribadi  ');
      await page.locator('.sm-personal-add button').click();
      assert.equal(await page.locator('.sm-personal-checklist li span').innerText(), 'Ubat peribadi');
      await page.locator('.sm-personal-checklist input[type=checkbox]').check();
      assert.match(await page.locator('#phase-progress').innerText(), /2 \/ 11/);
      await page.reload();
      assert.equal(await page.locator('.sm-personal-checklist input[type=checkbox]').isChecked(), true);
      await custom.fill('ubat peribadi');
      await page.locator('.sm-personal-add button').click();
      assert.equal(await page.locator('.sm-personal-checklist li').count(), 1);
      await page.getByRole('button', {name: 'Padam: Ubat peribadi', exact: true}).click();
      assert.match(await page.locator('#phase-progress').innerText(), /1 \/ 10/);
      await custom.fill('<img src=x onerror=alert(1)>');
      await page.locator('.sm-personal-add button').click();
      assert.equal(await page.locator('.sm-personal-checklist li img').count(), 0);
      await page.locator('.sm-personal-checklist li button').click();
      assert.equal(await page.locator('[data-phase-check]').count(), 10);
      await noOverflow(page, size.name + ' checklist');
      await open(page, base, 'faq', '#phase2-faq-results details');
      assert.equal(await page.locator('#phase2-faq-results details').count(), 8);
      await page.locator('#phase2-search').fill('tawaf');
      assert.ok(await page.locator('#phase2-faq-results details').count() > 0);
      await page.locator('#phase2-faq-results summary').first().click();
      await noOverflow(page, size.name + ' faq');
      await page.screenshot({path: `qa-screenshots/${size.name}-faq.png`, fullPage: true});
      await open(page, base, 'miqat', '.sm-miqat-card');
      assert.equal(await page.locator('.sm-miqat-card').count(), 5);
      for (const image of await page.locator('.sm-miqat-photo').all()) {
        assert.ok((await image.getAttribute('src')).startsWith('./assets/miqat/'));
      }
      await noOverflow(page, size.name + ' miqat');
      await open(page, base, 'ilm', '.sm-ilm-topic-list .step');
      assert.equal(await page.locator('.sm-ilm-topic-list .step').count(), 4);
      await page.locator('.sm-ilm-topic-list .step').first().click();
      await page.locator('.sm-ilm-detail').waitFor();
      assert.ok((await page.locator('.sm-ilm-detail').innerText()).length > 100);
      await noOverflow(page, size.name + ' rukun detail');
      await page.screenshot({path: `qa-screenshots/${size.name}-rukun.png`, fullPage: true});
      await open(page, base, 'language', '.phase3-lang');
      await page.getByRole('button', {name: 'English', exact: true}).click();
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      await page.reload();
      await page.locator('.phase3-lang').waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      await open(page, base, 'steps', '.steps .step');
      assert.match(await page.locator('.steps').innerText(), /Preparing for Ihram/);
      await open(page, base, 'language', '.phase3-lang');
      await page.getByRole('button', {name: 'Bahasa Indonesia', exact: true}).click();
      await open(page, base, 'steps', '.steps .step');
      assert.match(await page.locator('.steps').innerText(), /Persiapan Ihram/);
      await open(page, base, 'language', '.phase3-lang');
      await page.getByRole('button', {name: 'Bahasa Melayu', exact: true}).click();
      await open(page, base, 'home', '.sm53-hero');
      await page.locator('#settings-trigger').click();
      await page.locator('#bigger').click();
      assert.equal(await page.evaluate(() => localStorage.getItem('sm-font')), '1.1');
      await page.locator('#theme').click();
      assert.equal(await page.locator('body').evaluate(element => element.classList.contains('dark')), true);
      await page.locator('#theme').click();
      await page.locator('#reset-font').click();
      await page.locator('#settings-trigger').click();
      await page.getByRole('button', {name: 'Cari panduan, doa atau artikel', exact: true}).click();
      await page.locator('#sm-search-query').fill('miqat');
      await page.locator('.sm-react-search-results button').filter({hasText: 'Miqat & Peta'}).click();
      await page.locator('.sm-miqat-card').first().waitFor();
      await open(page, base, 'home', '.sm53-hero');
      await page.getByRole('button', {name: 'Cari panduan, doa atau artikel', exact: true}).click();
      await page.locator('#sm-search-query').fill('akhirat dunia');
      await page.locator('.sm-search-categories button').filter({hasText: 'Doa'}).click();
      await page.locator('.sm-react-search-results button').filter({hasText: 'Kebaikan Dunia dan Akhirat'}).click();
      await page.locator('#results .card').waitFor();
      assert.equal(await page.locator('#results .card').count(), 1, 'Selecting a prayer search result should open that prayer');
      await open(page, base, 'home', '.sm53-hero');
      await page.getByRole('button', {name: 'Cari panduan, doa atau artikel', exact: true}).click();
      await page.locator('#sm-search-query').fill('ربنا اتنا');
      await page.locator('.sm-react-search-results button').filter({hasText: 'Kebaikan Dunia dan Akhirat'}).waitFor();
      await page.locator('#sm-search-query').fill('tawaf');
      await page.locator('.sm-search-categories button').filter({hasText: 'FAQ'}).click();
      await page.locator('.sm-search-result-group').waitFor();
      assert.equal(await page.locator('.sm-search-result-group').count(), 1);
      await page.screenshot({path: `qa-screenshots/${size.name}-search.png`, fullPage: true});
      await page.locator('.sm-search-result-group button').first().click();
      await page.locator('#phase2-faq-results details[open]').waitFor();
      assert.equal(await page.locator('#phase2-faq-results details').count(), 1, 'FAQ search should open the matching question');
      await open(page, base, 'articles', '#sm-articles-results .sm-article-tile');
      await page.locator('#sm-articles-results .sm-article-tile').first().click();
      await page.locator('.sm-single-title').waitFor();
      assert.match(await page.locator('.sm-single-title').innerText(), /Artikel Ujian/);
      assert.match(await page.locator('#sm-article-body').innerText(), /Kandungan artikel/);
      assert.equal(await page.locator('#sm-article-body script,#sm-article-body [onclick],#sm-article-body [href^="javascript:"]').count(), 0);
      assert.equal(await page.evaluate(() => !!window.unsafeArticle), false);
      await page.locator('.sm-single-bookmark').click();
      assert.equal(await page.locator('.sm-single-bookmark').getAttribute('aria-pressed'), 'true');
      await noOverflow(page, size.name + ' article');
      await page.screenshot({path: `qa-screenshots/${size.name}-article.png`, fullPage: true});
      assert.deepEqual(errors, [], 'JavaScript errors');
      await context.close();
      console.log('PASS ' + size.name + ': all published modules, language, persistence, search, articles and responsive layout');
    }

    // Production cache must contain the actual React JS/CSS and Miqat images.
    const offlineContext = await browser.newContext({serviceWorkers: 'allow'});
    const offlinePage = await offlineContext.newPage();
    await fixtures(offlinePage, base);
    await offlinePage.goto(base);
    await offlinePage.locator('.sm53-hero').waitFor();
    await offlinePage.evaluate(async () => {await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, {once: true}));});
    await offlinePage.locator('[data-offline-state="ready"]').waitFor();
    const manifest = JSON.parse(fs.readFileSync('dist/.vite/manifest.json', 'utf8'));
    const guideFile = manifest['src/pages/Guides.jsx'].file;
    await offlinePage.evaluate(async file => {
      const cacheName = (await caches.keys()).find(name => name.startsWith('safamarwah-react-'));
      await (await caches.open(cacheName)).delete(new URL(file, location.href));
    }, guideFile);
    await offlinePage.locator('.sm-offline-status summary').click();
    await offlinePage.getByRole('button', {name: 'Semak semula', exact: true}).click();
    await offlinePage.locator('[data-offline-state="incomplete"]').waitFor();
    await offlinePage.getByRole('button', {name: 'Simpan panduan offline', exact: true}).click();
    await offlinePage.locator('[data-offline-state="ready"]').waitFor();
    await offlineContext.setOffline(true);
    await offlinePage.reload();
    await offlinePage.locator('.sm53-hero').waitFor();
    await offlinePage.locator('[data-offline-state="ready"]').waitFor();
    for (const [route, selector] of [['steps', '.steps .step'], ['dua', '#results .card'], ['faq', '#phase2-faq-results details'], ['ilm', '.sm-ilm-topic-list .step']]) {
      await offlinePage.evaluate(route => {location.hash = '#' + route;}, route);
      await offlinePage.locator(selector).first().waitFor();
    }
    await offlinePage.evaluate(() => {location.hash = '#miqat';});
    await offlinePage.locator('.sm-miqat-photo').first().waitFor();
    await offlinePage.waitForFunction(() => [...document.querySelectorAll('.sm-miqat-photo')].every(image => image.complete && image.naturalWidth > 0));
    await offlineContext.close();
    console.log('PASS offline: truthful readiness, missing-chunk detection/repair, offline reload, lazy pages and five cached Miqat images');

    const nativeContext = await browser.newContext({serviceWorkers: 'block'});
    const nativePage = await nativeContext.newPage();
    await fixtures(nativePage, base);
    await nativePage.goto(base + '/native/offline.html');
    await nativePage.locator('[data-offline-state="bundled"]').waitFor();
    await nativeContext.close();
    const android = 'android-capacitor/www';
    assert.equal(fs.readFileSync(path.join(android, 'offline.html'), 'utf8'), fs.readFileSync('dist/index.html', 'utf8'));
    for (const filename of fs.readdirSync('dist/assets')) {
      if (!/\.(js|css)$/.test(filename)) continue;
      assert.ok(fs.readFileSync(path.join(android, 'assets', filename)).equals(fs.readFileSync(path.join('dist/assets', filename))));
    }
    console.log('PASS Android: offline entry, hashed JavaScript and CSS match the web build byte for byte');
  } finally {await browser.close(); await new Promise(resolve => server.close(resolve));}
})().catch(error => {console.error(error); process.exitCode = 1; server.close();});
