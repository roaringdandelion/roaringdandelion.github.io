const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.resolve(__dirname,'..'));

async function convert(src,dst,width,quality) {
  const bytes = await sharp(src).rotate().resize({width,withoutEnlargement:true}).webp({quality}).toBuffer();
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  fs.writeFileSync(dst,bytes);
  console.log(dst,bytes.length);
}

async function main() {
  const dir='liferecords/Lifenotes/Gamelist';
  for (const {productId} of require('../_data/xbox.json')) {
    const dst=dir+'/thumbs/'+productId+'.webp';
    if (!fs.existsSync(dst) || process.argv.includes('--refresh-xbox'))
      await convert(dir+'/posters/'+productId+'.jpg',dst,352,78);
  }
  for (const [name,key] of [['books','cover'],['movies','poster']]) {
    const file='_data/'+name+'.json';
    const rows=JSON.parse(fs.readFileSync(file,'utf8'));
    let changed=false;
    for (const row of rows) {
      const src=row[key];
      if (!/^\/assets\/images\/[\w-]+\/[^/\\]+\.(png|jpe?g)$/i.test(src)) continue;
      const dst=src.replace(/\.[^.]+$/,'.webp');
      await convert('.'+src,'.'+dst,360,81);
      row[key]=dst;
      changed=true;
    }
    if (changed) fs.writeFileSync(file,JSON.stringify(rows,null,2)+'\n');
  }
}
main().catch(error => {console.error(error);process.exitCode=1;});
