const fs = require('node:fs');
const assert = require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname,'..'));

function date(value, label) {
  const parsed = new Date(value+'T00:00:00Z');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(parsed) &&
    parsed.toISOString().slice(0,10)===value, label+' invalid date '+value);
}
function image(file, maxKiB) {
  assert(file && fs.existsSync(file),'Missing image '+file);
  const size = fs.statSync(file).size;
  assert(size>0 && size<=maxKiB*1024,file+' empty or exceeds '+maxKiB+' KiB');
}
for (const name of ['books','movies','games']) {
  const rows = require('../_data/'+name+'.json');
  const seen = new Set();
  assert(rows.length,name+' is empty');
  for (const row of rows) {
    const title = row.title || row.name;
    assert(title,'Missing title in '+name);
    date(row.date,title);
    const key = title+row.date;
    assert(!seen.has(key),'Duplicate '+key);
    seen.add(key);
    if (name==='books') {
      assert(/^#[a-f\d]{6}$/i.test(row.color),title+' missing color');
      image('.'+row.cover,100);
    } else if (name==='movies') {
      assert(Number.isInteger(row.minutes) && row.minutes>0,title+' invalid minutes');
      image('.'+row.poster,100);
    } else assert(Number.isFinite(row.duration) && row.duration>=0,title+' invalid hours');
  }
  console.log(name+': '+rows.length+' valid records');
}

const ids = new Set(), products = new Map();
const xbox = require('../_data/xbox.json');
assert(xbox.length,'Missing Xbox catalog');
for (const {id,title,productId,purchaseDate} of xbox) {
  assert(title && id && !ids.has(id),'Missing or duplicate Xbox entry '+id);
  ids.add(id);
  const parts = purchaseDate.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);
  assert(parts,title+' invalid purchase date');
  date(parts.slice(1).map(n=>n.padStart(2,'0')).join('-'),title);
  assert(/^[A-Z0-9]{12}$/.test(productId),title+' invalid product ID');
  if (products.has(productId)) {
    assert(productId==='9NCNBWZSHZR5' &&
      new Set([products.get(productId),title]).size===2 &&
      [products.get(productId),title].every(t=>/^博德之门2? 增强版$/.test(t)),
      'Duplicate product '+productId+' '+title);
    products.set(productId,'shared');
  } else products.set(productId,title);
  const dir = 'liferecords/Lifenotes/Gamelist/';
  image(dir+'thumbs/'+productId+'.webp',80);
  assert(fs.existsSync(dir+'posters/'+productId+'.jpg'),'Missing poster '+productId);
}
for (let m=0;m<12;m++) for (let i=0;i<4;i++) image('apps/koikoi/cards/'+m+'-'+i+'.webp',64);
console.log(xbox.length+' Xbox entries and 48 KoiKoi cards checked.');

const links = new Set();
for (const file of fs.readdirSync('_projects')) {
  const text = fs.readFileSync('_projects/'+file,'utf8');
  const field = key => JSON.parse(text.match(new RegExp('^'+key+': (.+)$','m'))?.[1] || 'null');
  const link = field('link'), kind = text.match(/^kind: "?(\w+)/m)?.[1];
  assert(['game','tool','note'].includes(kind) && field('title'),file+' invalid card');
  if (kind!=='note') assert(Number.isInteger(field('order')),file+' missing order');
  assert(link && !links.has(link) && fs.existsSync('.'+link+(link.endsWith('/')?'index.html':'')),file+' invalid or duplicate link '+link);
  links.add(link);
}
for (const app of fs.readdirSync('apps')) {
  if (fs.existsSync('apps/'+app+'/index.html')) assert(links.has('/apps/'+app+'/'),'Unlisted app '+app);
}
console.log(links.size+' project destinations checked.');
