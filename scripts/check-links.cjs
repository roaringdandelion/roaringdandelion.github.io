const fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||'_site');let count=0,errors=[];
if(!fs.existsSync(root))throw Error('Build Jekyll first: _site is missing');
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.name.endsWith('.html')){
const html=fs.readFileSync(p,'utf8');for(const m of html.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/g)){
const url=m[1];if(/^(?:[a-z]+:|\/\/|#|\$\{)/i.test(url)||url.includes('${'))continue;
let target;try{const clean=decodeURIComponent(url.split(/[?#]/)[0].replaceAll('&amp;','&'));if(!clean)continue;target=path.resolve(url.startsWith('/')?root:path.dirname(p),'.'+(url.startsWith('/')?'':'/')+clean);}catch{errors.push(p+': invalid URL '+url);continue;}
count++;if(!fs.existsSync(target))errors.push(path.relative(root,p)+' → '+url);
else if(fs.statSync(target).isDirectory()&&!fs.existsSync(path.join(target,'index.html')))errors.push(path.relative(root,p)+' → missing index '+url);
}}}}
walk(root);
for (const file of fs.readdirSync('_projects')) {
  const text = fs.readFileSync('_projects/'+file,'utf8');
  const link = JSON.parse(text.match(/^link: (.+)$/m)[1]);
  const kind = text.match(/^kind: "?(\w+)/m)[1];
  const catalog = {note:'notes',game:'play',tool:'tools'}[kind];
  const html = fs.readFileSync(path.join(root,catalog,'index.html'),'utf8');
  if (!html.includes('href="'+link+'"')) errors.push('Missing '+catalog+' entry: '+link);
}
if(errors.length){console.error(errors.join('\n'));process.exit(1)}console.log(count+' local links/assets checked.');
