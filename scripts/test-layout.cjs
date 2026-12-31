// Run against a local build served on loopback.
const {chromium} = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:' + Number(process.argv[2] || 4173);
const pages = new Set(require('../_data/navigation.json').map(item => item.url));
for (const name of ['booklife','movielife']) pages.add('/liferecords/'+name+'.html');
pages.add('/records/games/');
for (const file of fs.readdirSync('_projects')) {
  const text = fs.readFileSync('_projects/'+file,'utf8');
  pages.add(JSON.parse(text.match(/^link: (.+)$/m)[1]));
}

async function run() {
  const browser = await chromium.launch(process.platform==='win32' ? {channel:'msedge'} : {});
  const failures = [];
  try {
    for (const [width,colorScheme] of [[375,'dark'],[1366,'light']]) {
      const page = await browser.newPage({viewport:{width,height:820}, colorScheme});
      await page.route('**/*', route => new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
      for (const url of pages) {
        const fail = error => failures.push(width+' '+url+' '+error);
        page.on('pageerror',fail);
        const response = await page.goto(origin+url);
        assert(response.ok(),url);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (overflow>1) fail('overflow '+overflow+'px');
        if (url.endsWith('Gamelist.html')) assert.equal(await page.locator('#shelf .game').count(),require('../_data/xbox.json').length);
        if (url.endsWith('movielife.html')) assert.equal(await page.locator('[data-movie]').count(),require('../_data/movies.json').length);
        if (url==='/records/games/') assert.equal(await page.locator('tr[data-record]').count(),require('../_data/games.json').length);
        if (url.endsWith('booklife.html')) assert.equal(await page.locator('.record-card').count(),require('../_data/books.json').length);
        if (require('../_data/navigation.json').some(item => item.url===url)) assert.equal(await page.locator('nav [aria-current="page"]').count(),1,url);
        page.off('pageerror',fail);
      }
      await page.close();
    }
    assert.equal(failures.length,0,failures.join('\n'));
    console.log(pages.size+' pages passed at 375px (dark) and 1366px (light).');
  } finally { await browser.close(); }
}
run().catch(error => {console.error(error);process.exitCode=1;});
