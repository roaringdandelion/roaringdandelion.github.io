(()=>{'use strict';
const names=['松','梅','樱','藤','菖蒲','牡丹','萩','芒','菊','枫','柳','桐'];
const types=[['light','ribbon','plain','plain'],['animal','ribbon','plain','plain'],['light','ribbon','plain','plain'],['animal','ribbon','plain','plain'],['animal','ribbon','plain','plain'],['animal','ribbon','plain','plain'],['animal','ribbon','plain','plain'],['light','animal','plain','plain'],['animal','ribbon','plain','plain'],['animal','ribbon','plain','plain'],['light','animal','ribbon','plain'],['light','plain','plain','plain']];
const labels={light:'光',animal:'种',ribbon:'短册',plain:'小牌'};
const $=id=>document.getElementById(id);
let season,first,orderCards;
let deck,field,hands,captured,selected,busy,finished,history,turnNumber,computerTimer,calledKoi,lastScored;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function card(c,clickable=false){
  const b=document.createElement('button');
  b.type='button';
  b.className='card '+c.kind+(season===c.month?' season':'');
  b.innerHTML='<img decoding="async" src="'+cardPath(c.id)+'" alt="" draggable="false"><span class="month">'+(c.month+1)+'月<span> · '+names[c.month]+'</span></span>';
  b.title=(c.month+1)+'月'+names[c.month]+'，'+labels[c.kind];
  b.setAttribute('aria-label',b.title);
  b.disabled=!clickable;
  return b;
}
function evaluate(cards){
  const has=(m,k)=>cards.some(c=>c.month===m&&c.kind===k);
  const count=k=>cards.filter(c=>c.kind===k).length;
  const light=count('light'),dryLight=cards.filter(c=>c.kind==='light'&&c.month!==10).length,animal=count('animal'),ribbon=count('ribbon');
  const boarDeerButterfly=has(5,'animal')&&has(6,'animal')&&has(9,'animal');
  const red=[0,1,2].every(m=>has(m,'ribbon'));
  const blue=[5,8,9].every(m=>has(m,'ribbon'));
  const sake=has(8,'animal');
  const results=[];const add=(name,points)=>results.push({name,points});
  if(cards.filter(c=>c.month===season).length===4)add('旬',4);
  if(light===5)add('五光',10);
  else if(dryLight===4)add('四光',8);
  else if(light>=4&&has(10,'light'))add('雨四光',7);
  else if(dryLight>=3)add('三光',5);
  if(boarDeerButterfly)add('猪鹿蝶',5+animal-3);
  else if(animal>=5)add('种牌',animal-4);
  if(sake&&has(7,'light'))add('月见酒',5);
  if(sake&&has(2,'light'))add('花见酒',5);
  if(blue)add('青短',5+(red?0:ribbon-3));
  if(red)add('赤短',5+(blue?ribbon-6:ribbon-3));
  if(!red&&!blue&&ribbon>=5)add('短册',ribbon-4);
  const plain=count('plain')+(sake?1:0);
  if(plain>=10)add('小牌',plain-9);
  return {results,total:results.reduce((n,r)=>n+r.points,0),progress:{light,animal,ribbon,plain}};
}
function summary(side){const e=evaluate(captured[side]);return e.results.length?e.results.map(r=>`${r.name} ${r.points}`).join(' · '):`尚未成役（光 ${e.progress.light} / 种 ${e.progress.animal} / 短 ${e.progress.ribbon} / 小 ${e.progress.plain}）`}
function say(s){$('message').textContent=s}
function render(){
  const f=document.createDocumentFragment();field.forEach((c,i)=>{const b=card(c,!busy&&selected!==null);if(selected!==null&&hands[0][selected]?.month===c.month)b.classList.add('match');b.onclick=()=>chooseField(i);f.append(b)});$('field').replaceChildren(f);
  const h=document.createDocumentFragment();hands[0].forEach((c,i)=>{const b=card(c,!busy);if(i===selected)b.classList.add('selected');b.onclick=()=>chooseHand(i);h.append(b)});$('hand').replaceChildren(h);
  const ch=document.createDocumentFragment();hands[1].forEach(()=>{const b=document.createElement('div');b.className='card back';ch.append(b)});$('computer-hand').replaceChildren(ch);
  $('deck-count').textContent=`牌堆剩余 ${deck.length} 张`;
  for(let side=0;side<2;side++){
    const area=$(side?'computer-collected':'player-collected');
    const cards=document.createDocumentFragment();
    captured[side].forEach(c=>cards.append(card(c)));
    area.replaceChildren(cards);
    const n=captured[side].filter(c=>c.month===season).length;
    area.previousElementSibling.textContent='已收集 · 旬 '+n+'/4'+(calledKoi[side]?' · 已叫牌 '+calledKoi[side]+' 次':'');
  }
  $('player-capture').textContent=summary(0);$('computer-capture').textContent=summary(1);
  $('turn').textContent=finished?'对局结束':$('koi-dialog').open?'是否叫牌？':busy?'电脑回合':'你的回合';
}
function record(side,handAction,drawAction){
  history.push({turn:turnNumber++,side,handAction,drawAction});
  renderHistory();
}
function renderHistory(){
  const list=document.createDocumentFragment();
  for(const entry of history){const li=document.createElement('li');li.textContent=`第 ${entry.turn} 回合 · ${entry.side?'电脑':'你'}：${entry.handAction} ${entry.drawAction}`;if(entry.notes)li.textContent+=' '+entry.notes.join(' ');list.append(li)}
  $('log').replaceChildren(list);$('log-count').textContent=`${history.length} 次出牌`;
}
function recordDecision(side,decision){
  const entry=history.at(-1);
  (entry.notes??=[]).push((side?'电脑':'你')+decision+'。');
  renderHistory();
}
function matching(c){return field.map((v,i)=>v.month===c.month?i:-1).filter(i=>i>=0)}
function resolve(c,side,index){if(index===null){field.push(c);return `${side?'电脑':'你'}放下了 ${names[c.month]}。`}const taken=field.splice(index,1)[0];captured[side].push(c,taken);return `${side?'电脑':'你'}收集了两张 ${names[c.month]}。`}
function draw(side){if(!deck.length)return '';const c=deck.pop(),matches=matching(c);return `翻牌：${resolve(c,side,matches.length?matches[0]:null)}`}
function finish(winner,reason='',declined=false){
  finished=true;busy=true;clearTimeout(computerTimer);
  if($('koi-dialog').open)$('koi-dialog').close();
  if(winner===null){say(`本局结束，双方均未完成可结算的新役，本局无得分。${reason||''}`);render();return}
  const base=evaluate(captured[winner]).total;
  const sevenBonus=base>=7?2:1,opponentKoi=calledKoi[1-winner]?2:1;
  const points=base*sevenBonus*opponentKoi;
  const factors=[sevenBonus===2?'满 7 分翻倍':'',opponentKoi===2?'对手已叫牌，再翻倍':''].filter(Boolean).join('、');
  say(`${winner?'电脑':'你'}胜利！${summary(winner)}，基础 ${base} 分${factors?'（'+factors+'）':''}，本局获得 ${points} 分。${reason||''}`);
  recordDecision(winner,`${declined?"选择不叫牌，":""}胜利，获得 ${points} 分`);render();
  if($('album').open)$('album').close();
  if($('rules').open)$('rules').close();
  if($('roles').open)$('roles').close();
  $('result-title').textContent=winner?'电脑胜利':'你胜利了！';
  $('result-score').textContent='本局获得 '+points+' 分';
  const ending=!hands[winner].length && calledKoi[winner]
    ? '叫牌后打出最后一张手牌，基础分从 '+lastScored[winner]+' 分升至 '+base+' 分。'
    : declined?'选择不叫牌，立即结算。':'';
  $('result-detail').textContent=ending+summary(winner)+'。基础 '+base+' 分'+(factors?'，'+factors:'')+'。';
  $('result').showModal();
}
function checkAfterTurn(side){
  const total=evaluate(captured[side]).total;
  if(total>lastScored[side]){
    if(calledKoi[1-side]||!hands[side].length){finish(side);return true}
    if(side===0){busy=true;$('koi-title').textContent=calledKoi[0]?'再次成役，继续叫牌？':'成役了！';$('koi-points').textContent=`已完成：${summary(0)}。基础 ${total} 分。叫牌继续对局，不叫牌立即结算。`;$('koi-dialog').showModal();render();return true}
    if(total<=5&&hands[1].length>=3){calledKoi[1]++;lastScored[1]=total;recordDecision(1,'第 '+calledKoi[1]+' 次叫牌');render();say(`电脑完成了 ${summary(1)}，选择叫牌，继续对局。`);return false}
    finish(1,'',true);return true;
  }
  if(!hands[0].length&& !hands[1].length){finish(null,'手牌已出完。');return true}
  return false;
}
function scheduleComputer(){busy=true;render();computerTimer=setTimeout(computerTurn,650)}
function afterPlayer(text){const drawn=draw(0);record(0,text,drawn);render();say(text+' '+drawn);if(checkAfterTurn(0))return;scheduleComputer()}
function chooseHand(i){if(busy||finished)return;selected=i;const c=hands[0][i],matches=matching(c);render();if(!matches.length){hands[0].splice(i,1);selected=null;afterPlayer(resolve(c,0,null))}else say(`已选择 ${names[c.month]}。请选择场上一张同月份的牌。`)}
function chooseField(i){if(busy||selected===null)return;const c=hands[0][selected];if(field[i]?.month!==c.month){say('请选择蓝色标记的同月份牌。');return}hands[0].splice(selected,1);selected=null;afterPlayer(resolve(c,0,i))}
function computerTurn(){if(finished)return;let best=0,bestValue=-1;hands[1].forEach((c,i)=>{const m=matching(c);const value=m.length?Math.max(...m.map(j=>evaluate([...captured[1],c,field[j]]).total-evaluate(captured[1]).total+2)):0;if(value>bestValue){bestValue=value;best=i}});const c=hands[1].splice(best,1)[0],m=matching(c);const index=m.length?m.reduce((a,b)=>evaluate([...captured[1],c,field[a]]).total>=evaluate([...captured[1],c,field[b]]).total?a:b):null;const text=resolve(c,1,index),drawn=draw(1);record(1,text,drawn);busy=false;render();say(text+' '+drawn+' 轮到你。');checkAfterTurn(1)}
function pack(){
  return shuffle(types.flatMap((list,month)=>list.map((kind,n)=>({month,kind,id:month+'-'+n}))));
}
function start(){
  clearTimeout(computerTimer);
  if($('koi-dialog').open)$('koi-dialog').close();
  busy=true;finished=false;selected=null;season=null;first=null;
  deck=[];field=[];hands=[[],[]];captured=[[],[]];calledKoi=[0,0];lastScored=[0,0];
  history=[];turnNumber=1;renderHistory();render();
  $('opening').textContent='';$('turn').textContent='抽牌定先手';
  $('season').textContent='旬待定';say('请选择一张暗牌。');
  orderCards=pack().slice(0,2);
  $('order-text').textContent='选一张牌，另一张归电脑。月份小的一方先手。';
  $('begin').hidden=true;
  $('picks').replaceChildren(...orderCards.map((_,i)=>{
    const b=document.createElement('button');
    b.className='card back';b.type='button';b.setAttribute('aria-label',i?'选右边的牌':'选左边的牌');
    b.onclick=()=>reveal(i);return b;
  }));
  if(!$('order').open)$('order').showModal();
  $('picks').firstElementChild.focus();
}
function reveal(i){
  const a=orderCards[i].month,b=orderCards[1-i].month;
  first=a===b?null:a<b?0:1;
  $('picks').replaceChildren(...orderCards.map((c,j)=>{
    const box=document.createElement('section'),face=card(c);
    if(i===j)face.classList.add('chosen');
    box.append(face,i===j?'你':'电脑');return box;
  }));
  const result='你抽到 '+(a+1)+' 月，电脑抽到 '+(b+1)+' 月。'+(first===null?'同月，请重抽。':first?'电脑先手。':'你先手。');
  $('order-text').textContent=result;$('opening').textContent=result;
  $('begin').textContent=first===null?'重新抽牌':'开始对局';$('begin').hidden=false;$('begin').focus();
}
$('order').addEventListener('cancel',e=>e.preventDefault());
$('begin').onclick=()=>first===null?start():deal();
function deal(){
  $('order').close();season=Math.floor(Math.random()*12);
  $('season').textContent='旬 · '+(season+1)+'月 '+names[season];
  $('opening').textContent+=' 本局'+$('season').textContent+'。';
  let all,initial;do{all=pack();initial=all.slice(16,24)}while(names.some((_,m)=>initial.filter(c=>c.month===m).length===4));hands=[all.splice(0,8),all.splice(0,8)];field=all.splice(0,8);deck=all;
  if(first===1){say('电脑先手。');scheduleComputer()}
  else{busy=false;render();say('你先手。请选择一张手牌。')}
}
$('stop').onclick=()=>finish(0,'',true);
$('call-koi').onclick=()=>{if(!$('koi-dialog').open)return;$('koi-dialog').close();calledKoi[0]++;lastScored[0]=evaluate(captured[0]).total;recordDecision(0,'第 '+calledKoi[0]+' 次叫牌');say(`你选择叫牌，继续对局。`);scheduleComputer()};
$('koi-dialog').addEventListener('cancel',e=>e.preventDefault());
$('review').onclick=()=>$('result').close();
$('again').onclick=()=>{$('result').close();start()};
function thumbnail(id){
  const [m,n]=id.split('-').map(Number);
  const alt=(m+1)+'月'+names[m]+'，'+labels[types[m][n]];
  return '<img loading="lazy" decoding="async" src="'+cardPath(id)+'" alt="'+alt+'" draggable="false">';
}
$('catalog').onclick=()=>{
  $('months').innerHTML=types.map((list,m)=>{
    const cells=list.map((_,n)=>'<td>'+thumbnail(m+'-'+n)+'</td>').join('');
    return '<tr><th scope="row" class="'+(m===season?'current':'')+'">'+(m+1)+'月 · '+names[m]+'</th>'+cells+'</tr>';
  }).join('');
  $('album').showModal();
  $('album').scrollTop=0;
};
const roleExamples={
  五光:['0-0','2-0','7-0','10-0','11-0'],
  四光:['0-0','2-0','7-0','11-0'],
  雨四光:['10-0','0-0','2-0','7-0'],
  三光:['0-0','2-0','7-0'],
  月见酒:['7-0','8-0'],
  花见酒:['2-0','8-0'],
  猪鹿蝶:['6-0','9-0','5-0'],
  青短:['5-1','8-1','9-1'],
  赤短:['0-1','1-1','2-1'],
  种牌:['1-0','3-0','4-0','7-1','10-1'],
  短册:['0-1','3-1','4-1','5-1','6-1'],
  小牌:['0-2','1-2','2-2','3-2','4-2','5-2','6-2','7-2','8-2','9-2']
};
$('help').onclick=()=>{
  const dialog=$('rules');
  dialog.showModal();
  dialog.scrollTop=0;
};
$('guide').onclick=()=>{
  const dialog=$('roles');
  for(const row of dialog.querySelectorAll('tbody tr')){
    const role=row.querySelector('strong').textContent;
    const examples=row.querySelector('.examples');
    const ids=role==='旬'?types[season].map((_,n)=>season+'-'+n):roleExamples[role];
    if(role==='旬')row.querySelector('span').textContent='集齐 '+(season+1)+' 月'+names[season]+'的 4 张牌';
    else if(examples.childElementCount)continue;
    examples.innerHTML=ids.map(thumbnail).join('');
  }
  dialog.showModal();
  dialog.scrollTop=0;
};
$('restart').onclick=start;start();
})();


function cardPath(id){return './cards/'+id+'.webp'}
