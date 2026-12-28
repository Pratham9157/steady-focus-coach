import {PUZZLES} from './puzzles.js';
import {GAMES,warmUp} from './games.js';
import {Lake} from './scene.js';
import {QUOTES,praise} from './words.js';
import {SOUNDS,soundscape} from './sounds.js';
import {gameSounds} from './taps.js';
import {split,pen,reader} from './answer.js';
import {TOPICS,suggest,play,find,fitting} from './watch.js';
import {SHOW_NAMES,hitsOf,prepare,playMusic,stopMusic} from './cheer.js';
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dayKey=(ts=Date.now())=>ymd(new Date(ts-4*3600e3)); // a day runs 4am to 4am
const hm=ts=>{const d=new Date(ts);return d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})};
const minOf=str=>{const [h,m]=str.split(':').map(Number);return h*60+m};
const since4=ts=>{const d=new Date(ts);return (d.getHours()*60+d.getMinutes()-240+1440)%1440};
const uid=()=>Math.random().toString(36).slice(2,9);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const mmss=t=>{t=Math.max(0,Math.ceil(t));return pad(Math.floor(t/60))+':'+pad(t%60)};
const mid=e=>{const b=e.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2,w:b.width*.6,h:b.height*.6}};

/* ---------- state ---------- */
const DEF={wake:'07:00',sleep:'23:30',goal:180,goals:'',interests:'AI, tech, startups, self-improvement'};
let profile={...DEF}, view='today';
const days={};
const blankDay=k=>({date:k,tasks:[],sessions:[],wins:[]});
const day=(k=dayKey())=>days[k]||(days[k]=blankDay(k));

/* ---------- the panels: one for each menu, each in its own place at the left or the right ---------- */
const panels=[...document.querySelectorAll('.panel')],box=id=>$('p-'+id);
const shown={today:[],coach:[],break:[],progress:[]},openers={}; // which are open on each page, in the order you opened them. None at the start
for(const s of panels){
  const id=s.dataset.p,parts=document.createElement('div');parts.className='parts';parts.append(...s.childNodes);s.id='p-'+id;s.tabIndex=-1;s.setAttribute('aria-labelledby','t-'+id);
  s.innerHTML=`<div class="head"><h2 id="t-${id}">${s.dataset.title}</h2><button type="button" class="link sq" data-close="${id}" aria-label="Close" title="Close">${ic('x')}</button></div>`;s.append(parts);
}
const title=(id,t)=>{const h=$('t-'+id);if(h.textContent!==t)h.textContent=t};

/* ---------- storage: one JSON file on this PC, through the local server ---------- */
const LOCAL_DEF={coach:'full',model:'',voice:'af_heart',rWake:true,rWind:true,rBed:true,rStretch:true,look:'afterglow',vic:70,seen:[],said:[],vids:[],vGone:[],vidVol:100,taps:true,noTip:false,tree:''}; // taps: the sounds of the games. vids: videos in the order in which they were offered. vGone: those YouTube no longer plays. noTip: no more hints about the AI coach. look: colours. vic: volume of the victory music. seen, said: shows and quotes you already had in this round
let priv={...LOCAL_DEF};
let puzzles=PUZZLES.map(p=>({...p})),best={}; // your puzzle list, and your best game scores
let loaded=false,saveT=0,saving=false,again=false,seenBadges=null;
const note=t=>{const n=$('saveNote');n.hidden=!t;if(n.textContent!==t)n.textContent=t}; // only speaks up when saving fails
const stateText=()=>JSON.stringify({app:'steady',v:2,profile,days,settings:priv,badges:seenBadges,puzzles,best,chat:chat.slice(-30)});
function save(){if(!loaded)return;clearTimeout(saveT);saveT=setTimeout(flush,600)}
async function flush(){
  if(saving){again=true;return}
  saving=true;
  try{const r=await fetch('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:stateText()});if(!r.ok)throw 0;note('')}
  catch{note('Could not save. Close Steady and open it again.')}
  saving=false;if(again){again=false;flush()}
}
async function boot(){
  render();
  try{
    const o=await (await fetch('/api/state')).json();
    if(o&&o.app==='steady'){
      Object.assign(profile,o.profile||{});
      for(const k of Object.keys(o.days||{}))days[k]={...blankDay(k),...o.days[k]};
      Object.assign(priv,o.settings||{});seenBadges=o.badges||null;if(Array.isArray(o.chat))chat=o.chat;
      if(Array.isArray(o.puzzles))puzzles=o.puzzles;Object.assign(best,o.best||{});
    }
    loaded=true;carry();dawn(true);setTimeout(farewell,4200);drawChat();applyLocal();applyLook(priv.look);$('vicVol').value=priv.vic??70;render();tuneUp();rehearse();
    note('');
  }catch{note('Your data could not be loaded. Close Steady and open it again.')}
}
// tomorrow's top 3 from yesterday become today's first tasks, once
function carry(){
  const k=dayKey(),y=days[dayKey(Date.now()-864e5)],d=day(k);
  if(d.carried||!y||!(y.tomorrow||[]).length)return;
  y.tomorrow.forEach(t=>d.tasks.push({id:uid(),t,done:false}));d.carried=true;save();render();
}
let shownDay=dayKey(); // when Steady stays open overnight, the new day still begins with its own tasks and an empty count. A running timer finishes first
setInterval(()=>{if(!loaded||timer)return;carry();if(dayKey()!==shownDay){shownDay=dayKey();dawn(false);render()}},30000);
/* coming back on a new day: the flowers of the last one still hang on the tree, and then the wind takes them. If Steady stayed open overnight, they
   wait until you were away and are back. priv.tree: the day they belong to. seen: when you last moved the mouse or pressed a key */
let hung=null,seen=Date.now();
function dawn(back){const k=dayKey();priv.tree||=Object.keys(days).filter(d=>d<k).sort().at(-1)||k;if(priv.tree===k||hung)return;Lake.hang(days[priv.tree]?blooms(days[priv.tree]):0);hung={at:Date.now(),back}}
function farewell(){if(!hung?.back||Date.now()-hung.at<4000||timer||view!=='today'||document.hidden||inParty())return;hung=null;priv.tree=dayKey();save();Lake.blow()}
for(const e of ['pointermove','keydown'])addEventListener(e,()=>{if(hung&&Date.now()-seen>6e5)hung.back=true;seen=Date.now();farewell()},{passive:true});

/* ---------- scoring ---------- */
const focusMin=d=>d.sessions.filter(s=>s.kind==='focus').reduce((a,s)=>a+s.min,0);
const tasksDone=d=>d.tasks.filter(t=>t.done).length;
const wakeOk=d=>d.wake&&since4(d.wake)<=((minOf(profile.wake)-240+1440)%1440)+15;
const sleepOk=d=>d.sleep&&since4(d.sleep)<=((minOf(profile.sleep)-240+1440)%1440)+15;
const xpOf=d=>focusMin(d)+tasksDone(d)*20+(d.hb?Object.values(d.hb).filter(Boolean).length*10:0)+(d.closed?10:0)+(wakeOk(d)?15:0)+(sleepOk(d)?15:0);
const active=d=>d&&(focusMin(d)>=25||tasksDone(d)>0);
function streak(){
  let n=0,t=Date.now();
  if(!active(days[dayKey(t)]))t-=864e5;
  while(active(days[dayKey(t)])){n++;t-=864e5}
  return n;
}
const totalXp=()=>Object.values(days).reduce((a,d)=>a+xpOf(d),0);
const level=xp=>Math.floor(Math.sqrt(xp/60))+1;

/* ---------- celebrations ---------- */
let toastT;
function toast(msg,ms=3800){const t=$('toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
// big: something larger than one task. quiet: a finished session, which gets its own celebration
function win(text,big,quiet){
  const d=day();d.wins.unshift({at:Date.now(),text});save();
  if(!quiet){toast(text);chime(!big)}
  render();
}
let actx;
function chime(small){try{actx=actx||new AudioContext();const v=small?.07:.16;(small?[659,988]:[523,659,784]).forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+i*.13;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.9);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+1)})}catch{}}
// victory music. Without a click since the app opened, the browser keeps sound off, and the show runs without it
async function tune(name){
  const v=(priv.vic??70)/100;if(!v)return;
  try{actx=actx||new AudioContext();await Promise.race([actx.resume(),new Promise(ok=>setTimeout(ok,400))]);if(actx.state!=='running')return;
    duck(true);if(!await playMusic(actx,name,v,()=>duck(false)))duck(false)}catch(e){console.error(e);duck(false)}
}
/* A session you finish is the only thing that starts this: music, a show on the lake, and what you did in large letters.
   Each show comes once before any comes again. If you can't see the window, the music plays on time and the show waits for you to look. */
let party=0,partyT=0,waiting=null,upNext='',later=[];
function planShow(){
  if(!upNext){const seen=priv.seen||[];let left=SHOW_NAMES.filter(n=>!seen.includes(n));if(!left.length){left=SHOW_NAMES.filter(n=>n!==seen.at(-1));priv.seen=[]}upNext=left[Math.floor(Math.random()*left.length)]}
  return upNext;
}
function celebrate(min,task,goalHit,k){
  const name=planShow(),d=day(k),n=streak(),same=k===dayKey();
  priv.seen=[...(priv.seen||[]),name];upNext='';save();
  wonText(goalHit?'You reached your goal for '+(same?'today':'that day'):'Session complete','+'+min+' min',(task?'“'+task+'”. ':'')+`${focusMin(d)} of ${+profile.goal||180} minutes ${same?'today':'that day'}`+(n>1?`, ${n} days in a row.`:'.'));
  if(document.hidden){waiting={name,at:Date.now()};tune(name)}else startShow(name,true);
}
function wonText(top,big,sub){$('wonTop').textContent=top;$('wonBig').textContent=big;$('wonSub').textContent=sub}
async function startShow(name,music){
  const id=++party;tip('');for(const x of document.querySelectorAll('dialog[open]'))x.close();
  if(view!=='today'){history.replaceState(null,'','#today');go('today')}tidy();$('timerBox').hidden=true;$('won').hidden=false;document.body.classList.add('party');clearTimeout(partyT);scrollTo(0,0);
  const sub=$('wonSub').textContent,slow=setTimeout(()=>{if(id===party)$('wonSub').textContent='The orchestra is tuning…'},350); // only if the session was so short that the music isn't ready
  if(music)await Promise.race([tune(name),new Promise(ok=>setTimeout(ok,6000))]); // the show starts with the first note
  clearTimeout(slow);if(id!==party||$('won').hidden)return;$('wonSub').textContent=sub;
  partyT=setTimeout(calm,Math.max(9,Lake.cheer(name,hitsOf(name))||0)*1000+3500);
}
// after the show the controls come back, but what you did stays on the screen until you choose what is next
function calm(){document.body.classList.remove('party');later.splice(0).forEach(f=>f())}
const inParty=()=>document.body.classList.contains('party');
function endShow(stop){
  if($('won').hidden)return;coachTip(900);clearTimeout(partyT);party++;if(stop){stopMusic();Lake.hush()}
  const had=$('won').contains(document.activeElement);$('won').hidden=true;$('timerBox').hidden=false;paint();if(had)$('btnGo').focus();calm();
}
$('wonOk').addEventListener('click',()=>endShow(true));
$('wonBreak').addEventListener('click',()=>{endShow(true);location.hash='break';startBreak(5)});
$('wonAgain').addEventListener('click',()=>{endShow(true);startTimer('focus',lenMin,cur)});
document.addEventListener('visibilitychange',()=>{if(document.hidden||!waiting)return;const w=waiting;waiting=null;startShow(w.name,Date.now()-w.at>20000)}); // much later the music comes again too
$('vicVol').addEventListener('input',e=>{priv.vic=+e.target.value;save()});


/* ---------- timer ---------- */
let timer=null; // {kind,len(sec),start,task,next}; next = minutes a 2-minute start grows into
let lenMin=25;
try{timer=JSON.parse(localStorage.getItem('steady.timer')||'null')}catch{}
const keepTimer=()=>{try{localStorage.setItem('steady.timer',JSON.stringify(timer))}catch{}};
function startTimer(kind,min,task,next){
  try{actx=actx||new AudioContext();actx.resume()}catch{}
  timer={kind,len:min*60,start:Date.now(),task:task||'',...(next?{next,easy:true}:{})};keepTimer();endShow(true);if(kind==='focus'){closeFilm();tip('');tidy()}paint();
  if(kind==='focus'){scrollTo(0,0);setTimeout(tuneUp,1500)}
}
// get the orchestra ready early, so that the music starts with the last second
function tuneUp(){if(!timer||timer.kind!=='focus'||!(priv.vic??70))return;prepare(planShow())}
// "Just 2 minutes" ran out and you're still here: carry on into a full session, same start time
function growTimer(){
  timer.len=timer.next*60;delete timer.next;keepTimer();chime();
  const m='Two minutes done. Keep going, or press Finish.';
  toast(m,7000);if(document.hidden)notify('You started',m);paint();
}
function endTimer(completed){
  if(!timer||!loaded)return; // before the saved data loads, a finished session would be overwritten
  const t=timer;timer=null;keepTimer();
  const min=Math.round(Math.min(Date.now()-t.start,t.len*1000)/60000),goal=+profile.goal||180,had=focusMin(day(dayKey(t.start)));
  if(min>=1){const d=day(dayKey(t.start));d.sessions.push({start:t.start,min,kind:t.kind,task:t.task});save()}
  if(t.kind==='focus'){
    const goalHit=had<goal&&had+min>=goal;
    if(completed){if(document.hidden)notify(goalHit?'Goal reached':'Session complete','Time for a short break.');win(`Finished a ${min}-minute focus session${t.task?' on "'+t.task+'"':''}.`,true,true);celebrate(min,t.task,goalHit,dayKey(t.start))}
    else if(goalHit)win(`Put in ${min} focused minutes and reached your goal for today.`,true);
    else if(min>=10)win(`Put in ${min} focused minutes.`,true);
    else if(t.easy&&min>=2)win(`Got started, and put in ${min} minutes.`);
    else render();
    if(!completed)coachTip(4200);
  }else{
    if(GAMES[playing])$('play').close();
    if(!film?.p?.on)chime();if(document.hidden)notify('Break over','Back to focus.');
    toast('Break over.');render();if(view==='break'&&!film)location.hash='today'; // a video may finish
  }
}
// digits that roll to their next value. A screen reader gets the plain text
function roll(el,text){
  if(el.dataset.v===text)return;const cs=[...text];
  if(el.dataset.n!==String(cs.length)){el.dataset.n=cs.length;el.innerHTML=cs.map(c=>/\d/.test(c)?`<span class="dg" aria-hidden="true"><span>${[...'0123456789'].map(d=>`<b>${d}</b>`).join('')}</span></span>`:`<span class="colon" aria-hidden="true">${esc(c)}</span>`).join('')+'<span class="sr"></span>'}
  el.dataset.v=text;cs.forEach((c,i)=>{if(/\d/.test(c))el.children[i].firstChild.style.transform=`translateY(${-c}em)`});el.lastChild.textContent=text;
}
function paint(){
  const inFocus=!!timer&&timer.kind==='focus',inBreak=!!timer&&!inFocus,left=timer?Math.max(0,timer.len-(Date.now()-timer.start)/1000):0;
  document.body.classList.toggle('zen',inFocus&&view==='today');Lake.state.warm=inFocus?1:0;
  $('easyRow').hidden=$('scrub').hidden=!!timer;$('runRow').hidden=$('bar').hidden=!timer;$('word').hidden=!inBreak;$('btnBack').hidden=!inBreak;renderCur();
  for(const b of [...$('games').children,...$('shelf').children,...$('vForm').elements])b.disabled=inFocus;
  $('gameNote').hidden=$('vNote').hidden=!inFocus;
  if(film)$('filmLeft').textContent=inBreak?`Break: ${mmss(left)} left`:'Break over';
  for(const b of $('blen').querySelectorAll('[data-b]'))b.setAttribute('aria-pressed',String(inBreak&&timer.len===b.dataset.b*60));
  $('breakState').textContent=inBreak?'On a break':inFocus?'A break ends your session':'How long?';
  roll($('btime'),mmss(inBreak?left:300));
  if(timer){
    roll($('clock'),mmss(left));$('bar').firstElementChild.style.setProperty('--p',1-left/timer.len);
    $('word').textContent='On a break';
    $('btnStop').textContent=inBreak?'End the break':'Finish';
    if(inBreak)$('playTime').textContent=`Break: ${mmss(left)} left`;
    if(left<=0&&loaded){timer.next?growTimer():endTimer(true);return}
  }else roll($('clock'),pad(lenMin)+':00');
  skyWords(inFocus&&view==='today');
}
/* words in the sky during a session: a quote on one side of the tree, praise on the other. New ones come every 30 minutes, and
   no quote comes again before you had them all */
const inWords=t=>t.split(' ').map((w,i)=>`<span style="--i:${i}">${esc(w)}</span>`).join(' ');
let saidKey='',saidT=0;
function skyWords(on){
  const q=$('quote'),p=$('praise');if(!on||!loaded){if(!on){q.hidden=p.hidden=true;saidKey=''}return}
  const half=Math.floor((Date.now()-timer.start)/18e5);
  if(!timer.say||timer.say.half!==half){
    let left=QUOTES.map((_,i)=>i).filter(i=>!priv.said.includes(i));if(!left.length){left=QUOTES.map((_,i)=>i).filter(i=>i!==priv.said.at(-1));priv.said=[]}
    const n=left[Math.floor(Math.random()*left.length)],d=day(),wk=a=>{let m=0;for(let i=a;i<a+7;i++)m+=focusMin(days[dayKey(Date.now()-i*864e5)]||blankDay(''));return m};
    const l=praise(half,{streak:streak(),minutes:focusMin(d)+half*30,tasks:tasksDone(d),better:wk(7)>0&&wk(0)>wk(7)}).filter(t=>t!==timer.say?.praise);
    priv.said=[...priv.said,n];timer.say={half,quote:n,praise:l[Math.floor(Math.random()*l.length)]};keepTimer();save();
  }
  const say=timer.say,key=say.quote+say.praise;if(key===saidKey)return;const change=!!saidKey;saidKey=key;clearTimeout(saidT);
  const show=()=>{const [t,who]=QUOTES[say.quote]||QUOTES[0];q.firstElementChild.innerHTML=inWords(t);q.lastElementChild.textContent=who;p.innerHTML=ic('spark')+inWords(say.praise);q.hidden=p.hidden=false;q.classList.remove('bye');p.classList.remove('bye')};
  if(change){q.classList.add('bye');p.classList.add('bye');saidT=setTimeout(show,900)}else show();
}
const tock=()=>{paint();if(scape)scape.beat()};
try{const w=new Worker('tick.js');w.onmessage=tock;w.onerror=()=>setInterval(tock,1000)}catch{setInterval(tock,1000)}
/* the length of a session: drag along the ticks, or use the arrow keys */
const TICKS=24;$('scrub').innerHTML='<i></i>'.repeat(TICKS)+[25,50,90].map(m=>`<span style="left:calc(14px + (100% - 28px)*${(m/5-1)/(TICKS-1)})">${m}</span>`).join('');
const ticks=[...$('scrub').querySelectorAll('i')];
function setLen(m,near){lenMin=Math.min(120,Math.max(5,Math.round(m/5)*5));const at=near??lenMin/5-1;ticks.forEach((t,i)=>{t.classList.toggle('on',i<=lenMin/5-1);t.style.setProperty('--s',.3+.7*Math.exp(-((i-at)**2)/5))});$('scrub').setAttribute('aria-valuenow',lenMin);$('scrub').setAttribute('aria-valuetext',lenMin+' minutes');if(!timer)roll($('clock'),pad(lenMin)+':00')}
{let hold=false;const sc=$('scrub'),at=e=>{const b=sc.getBoundingClientRect();return Math.min(TICKS-1,Math.max(0,(e.clientX-b.left-14)/(b.width-28)*(TICKS-1)))};
sc.addEventListener('pointerdown',e=>{hold=true;sc.setPointerCapture(e.pointerId);setLen((at(e)+1)*5,at(e))});
sc.addEventListener('pointermove',e=>hold?setLen((at(e)+1)*5,at(e)):setLen(lenMin,at(e)));
for(const n of ['pointerup','pointercancel','pointerleave'])sc.addEventListener(n,()=>{if(n!=='pointerleave')hold=false;if(!hold)setLen(lenMin)});
sc.addEventListener('keydown',e=>{const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:25,PageDown:-25}[e.key];if(d){e.preventDefault();setLen(lenMin+d)}})}
$('btnGo').addEventListener('click',()=>startTimer('focus',lenMin,cur));
$('btnStop').addEventListener('click',()=>endTimer(false));
$('btnTwo').addEventListener('click',()=>{startTimer('focus',2,cur,lenMin)});

/* ---------- wake / sleep ---------- */
$('btnWake').addEventListener('click',()=>{
  const d=day();d.wake=Date.now();save();
  if(wakeOk(d))win(`Up at ${hm(d.wake)}, on target.`);else{toast(`Up at ${hm(d.wake)}.`);render()}
});
$('btnSleep').addEventListener('click',()=>{
  const d=day();d.sleep=Date.now();save();
  if(sleepOk(d))win(`In bed at ${hm(d.sleep)}, on target.`);
  else{toast(`In bed at ${hm(d.sleep)}.`);render()}
});

/* ---------- tasks ---------- */
function addTask(t){t=t.trim();if(!t)return;day().tasks.push({id:uid(),t,done:false});save();render()}
let spread=false,cur='',picked=''; // cur: the task in the middle, '' when there is none. picked: the one you chose, otherwise it is the first open one
$('addForm').addEventListener('submit',e=>{e.preventDefault();addTask($('taskIn').value);$('taskIn').value='';snap()});
$('taskList').addEventListener('click',e=>{
  const li=e.target.closest('li'),t=li&&day().tasks.find(x=>x.id===li.dataset.id);if(!t)return;
  if(e.target.closest('[data-del]')){const d=day();d.tasks=d.tasks.filter(x=>x!==t);if(picked===t.t)picked='';save();render();return}
  if(e.target.closest('.t')){if(!t.done){picked=t.t;render()}return}
  if(e.target.closest('.tick'))toggleTask(t,li.querySelector('.tick'));
});
function toggleTask(t,from){
  t.done=!t.done;t.doneAt=t.done?Date.now():null;if(t.done&&picked===t.t)picked='';save();
  if(t.done){flower(from);const left=day().tasks.filter(x=>!x.done).length;win(`Done: ${t.t}.`+(left?'':' Every task for today is finished!'),!left)}else render();
}
$('curTick').addEventListener('click',()=>{const t=curTask();if(t)toggleTask(t,$('curTick'))});
// what you work on, in the middle of the page: tick it off there, or open the list of today
const curName=()=>timer&&timer.kind==='focus'?timer.task||'':cur,curTask=()=>{const n=curName(),l=day().tasks.filter(t=>t.t===n);return n?l.find(t=>!t.done)||l[0]:null};
function renderCur(){
  const inFocus=!!timer&&timer.kind==='focus',t=curTask(),title=curName()||'What do you want to work on?',key=[title,t&&t.done].join('|');
  $('workOn').hidden=!!timer&&(!inFocus||!curName());if($('workOn').dataset.key===key)return;$('workOn').dataset.key=key;const done=!!(t&&t.done);
  $('curTitle').textContent=title;$('curTick').hidden=!t;$('curOpen').firstElementChild.style.display=t?'none':'';$('workOn').classList.toggle('done',done);
  $('curTick').setAttribute('aria-pressed',String(done));$('curTick').setAttribute('aria-label','Done: '+title);
}
// the list opens like a hand of cards. Cards are kept and moved, not drawn again, so they glide to their place
function renderTasks(d){
  const ul=$('taskList'),open=d.tasks.filter(t=>!t.done);cur=open.some(t=>t.t===picked)?picked:(open[0]||{}).t||'';
  const order=[...open.filter(t=>t.t===cur),...open.filter(t=>t.t!==cur),...d.tasks.filter(t=>t.done)],many=order.length>1,wide=spread&&many;
  for(const li of [...ul.children])if(!order.some(t=>t.id===li.dataset.id))li.remove();
  order.forEach((t,i)=>{
    let li=[...ul.children].find(x=>x.dataset.id===t.id);const n=Math.min(i,3),min=d.sessions.filter(s=>s.kind==='focus'&&s.task===t.t).reduce((a,s)=>a+s.min,0);
    if(!li){li=document.createElement('li');li.dataset.id=t.id;li.innerHTML=`<button type="button" class="tick"><i>${ic('ok')}</i></button><button type="button" class="t" title="${esc(t.t)}"><span>${esc(t.t)}</span></button><small></small><button type="button" class="rm" data-del="1" aria-label="Delete: ${esc(t.t)}">${ic('x')}</button>`;ul.append(li)}
    li.className='task'+(t.done?' done':'')+(!t.done&&t.t===cur?' now':'');li.querySelector('.tick').setAttribute('aria-pressed',String(!!t.done));li.querySelector('.tick').setAttribute('aria-label','Done: '+t.t);li.querySelector('small').textContent=min?min+' min':'';if(!t.done&&t.t===cur)li.querySelector('.t').setAttribute('aria-current','true');else li.querySelector('.t').removeAttribute('aria-current');
    li.style.cssText=`--y:${wide?i*70:n*13}px;--k:${wide?1:1-n*.055};--z:${99-Math.min(i,90)};opacity:${wide||i<3?1:0}`;li.inert=!wide&&i>0;
  });
  ul.style.height=order.length?(wide?order.length*70-8:62+(Math.min(3,order.length)-1)*13)+'px':'0';
  title('tasks',!order.length?'Tasks':open.length?`Tasks, ${open.length} to go`:'Tasks, all done');
}
/* a flower on the tree for each finished task and habit. It opens when its light arrives */
let flying=0;
const blooms=(d=day())=>tasksDone(d)+(profile.habits||[]).filter(h=>d.hb&&d.hb[h.id]).length;
const syncFlowers=()=>Lake.flowers(Math.max(0,blooms()-flying));
function flower(el,colors){if(view!=='today'||inParty())return;flying++;Lake.fly(mid(el),Lake.spot(blooms()-1),()=>{flying--;syncFlowers()},{n:170,colors})}

/* ---------- focus watch: MediaPipe face + phone detection on this PC ---------- */
let stream=null,video=null,watcher=null,watcherP=null,loopT=0;
const pres=d=>{const p=d.presence||(d.presence={});for(const k of ['focused','looking','phone','drowsy','away'])p[k]=p[k]||0;return p};
let sig={face:false,facing:false,eyes:true,phone:false,person:false},lastFace=0,lastPerson=0,lastPhone=0,closedSince=0,
  epi={st:'focused',since:Date.now(),nudged:false},secs=0,tickN=0,lastSec=0;
const LOCAL_TXT={focused:'Facing your work',looking:'Looking away',phone:'Phone spotted',drowsy:'Eyes closing. Sleepy?',away:'Away from your desk'};
const NUDGE={
  looking:['Eyes back on the work. You were doing great.','Back to it. Two more minutes, then decide.'],
  phone:['Phone down. It will still be there on your break.','Put the phone face down, out of reach. You\'ve got this.','Your task can\'t wait as long as your phone can.'],
  drowsy:['Feeling sleepy? Stand up, drink water, or take a 5-minute break.','Low energy is a signal, not a failure. Splash some water and stretch.'],
  away:['Session is still running. Come back when you can.','Your work is waiting for you.']};
function loadWatcher(){return watcherP||(watcherP=import('./vision.js').then(m=>m.createWatcher()).then(w=>watcher=w).catch(e=>{console.error(e);watcherP=null;return null}))}
$('btnCam').addEventListener('click',async()=>{
  if(stream){stopCam();return}
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480}});
    video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;
    $('vidBox').replaceChildren(video);
    await video.play();
    camLive(true);
    lastFace=lastPerson=Date.now();
    $('camStatus').textContent='Starting…';
    const ok=await loadWatcher();
    if(!ok){$('camStatus').textContent='Not set up yet. Close Steady and open Steady.bat.';return}
    loop();
  }catch(e){
    stopCam();$('camStatus').hidden=false;
    $('camStatus').textContent=e&&e.name==='NotFoundError'?'No camera found on this PC.':e&&e.name==='NotAllowedError'?'Camera permission was refused. Allow it in Windows under Settings, Privacy, Camera.':'The camera is not available.';
  }
});
// while it is on, the panel shrinks to a small picture (style.css, .live)
function camLive(on){box('camera').classList.toggle('live',on);title('camera',on?'Camera':'Camera reminders');$('vidBox').hidden=$('camStatus').hidden=!on;$('btnWatch').classList.toggle('on',on);$('btnWatch').lastChild.textContent=on?'Camera on':'Camera';$('btnCam').textContent=on?'Stop':'Start camera';$('btnCam').setAttribute('aria-label',on?'Stop camera':'Start camera');lay()}
function stopCam(){
  clearTimeout(loopT);
  stream&&stream.getTracks().forEach(t=>t.stop());stream=null;video=null;
  $('vidBox').replaceChildren();camLive(false);
}
function loop(){
  if(!video||!watcher)return;
  if(video.readyState>=2){
    const now=Date.now();
    try{
      const f=watcher.face(video);
      sig.face=f.face;
      if(f.face){
        lastFace=now;
        sig.facing=Math.abs(f.yaw)<28&&Math.abs(f.pitch)<24&&f.lookDown<.6;
        sig.eyes=!f.eyesClosed;closedSince=f.eyesClosed?(closedSince||now):0;
      }else{sig.facing=false;closedSince=0}
      if(++tickN%4===0){const o=watcher.objects(video);sig.phone=o.phone;sig.person=o.person;if(o.phone)lastPhone=now;if(o.person)lastPerson=now}
    }catch(e){console.error(e)}
    if(now-lastSec>=1000){lastSec=now;second(now)}
  }
  loopT=setTimeout(loop,250);
}
function stateNow(now){
  if(now-lastPhone<3000)return 'phone';
  if(closedSince&&now-closedSince>4000)return 'drowsy';
  if(sig.face)return sig.facing?'focused':'looking';
  if(now-lastFace<4000)return 'focused';
  return now-lastPerson<10000?'looking':'away';
}
function second(now){
  const st=stateNow(now);
  if(st!==epi.st)epi={st,since:now,nudged:false};
  const inFocus=timer&&timer.kind==='focus';
  {const p=day().presence||{},all=Object.values(p).reduce((a,v)=>a+v,0);$('camStatus').textContent=LOCAL_TXT[st]+(all>=60?`. On track today: ${Math.round(100*p.focused/all)}%`:'')}
  if(!inFocus)return;
  const d=day(),p=pres(d);p[st]++;secs++;
  const after=+$('nudgeAfter').value*1000*(st==='away'?2.5:st==='phone'?.5:1);
  if(st!=='focused'&&!epi.nudged&&now-epi.since>after){
    epi.nudged=true;const m=NUDGE[st][Math.floor(Math.random()*NUDGE[st].length)];
    toast(m,6000);chime();if(document.hidden)notify('Steady',m);
  }
  if(secs%60===0){save();render()}
}

/* ---------- coach: an AI model on this PC, through Ollama ---------- */
let chat=[],speakOn=false,status={},coachReady=false;
function context(){
  const t=day(),ks=Object.keys(days).sort().slice(-7);
  const full=priv.coach==='full',hbs=profile.habits||[];
  const lines=ks.map(k=>{const d=days[k],p=d.presence;return `${k}: focus ${focusMin(d)}m, tasks ${tasksDone(d)}/${d.tasks.length}, habits ${hbs.filter(h=>d.hb&&d.hb[h.id]).length}/${hbs.length}, woke ${d.wake?hm(d.wake):'not logged'}, slept ${d.sleep?hm(d.sleep):'not logged'}, mood ${d.mood||'-'}/5, energy ${d.energy||'-'}/5`+(p?`, during focus: facing work ${Math.round(p.focused/60)}m, looking away ${Math.round((p.looking||0)/60)}m, on phone ${Math.round((p.phone||0)/60)}m, sleepy ${Math.round((p.drowsy||0)/60)}m, away ${Math.round((p.away||0)/60)}m`:'')+(full&&d.note?`, note: "${d.note}"`:'')});
  // what changes from minute to minute comes last: the AI remembers what it has read up to the first change, so it can answer sooner
  return `Last 7 days:
${lines.join('\n')||'no history yet'}
Targets: wake ${profile.wake}, bed ${profile.sleep}, focus goal ${profile.goal} min/day.`+(full?` Goals: ${profile.goals||'not set'}. Habits: ${hbs.map(h=>h.n).join(', ')||'none'}.`:'')+`
Streak ${streak()} days, level ${level(totalXp())}.
Today's tasks: `+(full?(t.tasks.map(x=>(x.done?'[x] ':'[ ] ')+x.t).join('; ')||'none'):`${tasksDone(t)} of ${t.tasks.length} done (names kept private)`)+`.
Timer: ${timer?timer.kind+' session running':'idle'}.
Now: ${new Date().toLocaleString()}`;
}
const COACH=`You are Steady, a personal focus and life coach inside a productivity app. The user is a learner trying to stop wasting days, fix a late sleep schedule, and stay consistent. Be warm, direct and brief (under 120 words unless asked for a plan). Use their data below; notice patterns; celebrate real wins specifically; never shame. Give one concrete next action. Plain text, no markdown, no headings. Always begin with one short sentence of three to eight words.
To add tasks to the user's list for today, write each one on its own line starting exactly with "ADD TASK:" (for example "ADD TASK: Revise chapter 4 for 45 minutes"). Only add tasks when the user asks you to plan or agrees to it.
When planning a day: do not ask questions, just plan from their data. Add 3 to 5 tasks. Each task is under 10 words, concrete and finishable in one 25 to 90 minute focus session (for example "ADD TASK: Solve 3 DSA array problems"). Do not put clock times or wake-up or sleep in tasks; Steady tracks those. Build on their goals and any unfinished tasks. Keep the message before the tasks to two sentences.`;
const brief=(more='')=>({role:'system',content:COACH+'\n\nUser data:\n'+context()+more});
function bubble(role,text){const b=document.createElement(role==='user'?'p':'div'),l=$('log');b.className=role==='user'?'me':'it';if(role==='user')b.textContent=text;else b.write=pen(b);$('log').append(b);if(text&&b.write)b.write(text);l.scrollTop=1e9;return b}
function drawChat(){$('log').replaceChildren();if(!chat.length)bubble('assistant','What do you want to get done today?');chat.forEach(m=>bubble(m.role,m.content))}
/* The AI needs a few seconds to wake up and read your data. It does that when you open the Coach page, so that the first words come at once */
let warmed=0;
function warmCoach(){if(!coachReady||!loaded||priv.coach==='off'||Date.now()-warmed<6e5)return;warmed=Date.now();llm([brief()],null,{only:1}).catch(()=>{warmed=0})}
async function llm(messages,onText,opts={}){
  const model=priv.model&&(status.models||[]).includes(priv.model)?priv.model:(status.models||[])[0];
  if(!model)throw new Error('nomodel');
  const r=await fetch('/ollama/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,messages,stream:true,keep_alive:'15m',options:{temperature:.7,num_ctx:4096,...(opts.only?{num_predict:opts.only}:{})}})});
  if(!r.ok||!r.body)throw new Error('http');
  const rd=r.body.getReader(),dec=new TextDecoder();let buf='',text='';
  for(;;){
    const {done,value}=await rd.read();if(done)break;
    buf+=dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line)continue;
      try{const j=JSON.parse(line);if(j.error)throw new Error(j.error);if(j.message&&j.message.content){text+=j.message.content;onText&&onText(text)}}catch(e){if(e.message&&!/JSON/.test(e.message))throw e}}
  }
  return text;
}
// A small built-in coach for when no AI model is installed yet. Works from your own numbers.
function offlineReply(q){
  const d=day(),fm=focusMin(d),goal=+profile.goal||180,open=d.tasks.filter(t=>!t.done);
  const wk=[];for(let i=0;i<7;i++){const x=days[dayKey(Date.now()-i*864e5)];if(x)wk.push(x)}
  const avg=f=>{const v=wk.map(f).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const t2=m=>{m=Math.round(m+240)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
  if(/sleep|bed/i.test(q)){
    const w=avg(x=>x.wake?since4(x.wake):null),s=avg(x=>x.sleep?since4(x.sleep):null);
    return `This week you ${w!=null?'woke around '+t2(w):'haven\'t logged wake-ups yet'}${s!=null?' and slept around '+t2(s):''}. Your targets are ${profile.wake} and ${profile.sleep}.\nMove your bedtime 15 to 20 minutes earlier every few days, not all at once. Get daylight within 30 minutes of waking, stop caffeine after 2pm, and put your phone outside the room at bedtime. Steady's wind-down reminder will help.`;
  }
  if(/review/i.test(q))return `Today: ${fm} of ${goal} focused minutes, ${tasksDone(d)} of ${d.tasks.length} tasks done${d.presence&&d.presence.phone?', and about '+Math.round(d.presence.phone/60)+' minutes on your phone during sessions':''}. ${fm>=goal?'You hit your goal. That\'s a real win.':'Every minute counts; tomorrow, start your first session within 30 minutes of waking.'} Choose tomorrow's first tasks in Habits, under Close the day.`;
  if(/plan/i.test(q)){
    const picks=open.length?open.slice(0,3).map(t=>t.t):['Spend 25 minutes on your most important course or project','Review yesterday\'s notes for 15 minutes','Plan tomorrow\'s top 3 before bed'];
    if(!open.length)picks.forEach(t=>d.tasks.push({id:uid(),t,done:false}));save();render();
    return `Here's a simple plan for today:\n1. ${picks[0]}\n2. ${picks[1]||'A 25-minute review block'}\n3. ${picks[2]||'Plan tomorrow\'s top 3'}\n\nStart with number 1 now: pick it in Tasks and press Start focus. ${open.length?'':'I added these to your list.'}`;
  }
  if(/start|procrast|stuck|can't/i.test(q))return `Try the 2-minute rule: open ${open[0]?'"'+open[0].t+'"':'your most important task'} and do only the first tiny step, like opening the file or writing one line. Set a 25-minute session and give yourself permission to stop after 2 minutes. You usually won't.`;
  return `I'm the built-in offline coach. I can plan your day, help you get started, review your day or fix your sleep: tap one of the buttons. For full conversations, set up the local AI: Settings shows how.`;
}
// what the question needs is said again right at the end, where a small AI model minds it best
const LIST='\nThe user wants tasks now. After one or two sentences, write 3 to 5 lines that each start with "ADD TASK:".',TALK='\nThe user wants advice this time, not a list: do not add any tasks.';
async function ask(q,more=/\b(plan|tasks?|to-?dos?)\b/i.test(q)?LIST:''){
  q=q.trim();if(!q||priv.coach==='off')return;
  chat.push({role:'user',content:q});bubble('user',q);save();
  hushCoach();const voice=speakOn?readOut():null,out=bubble('assistant'),log=$('log');out.classList.add('wide');out.write('',true);busy(true);
  if(!coachReady){const a=offlineReply(q);out.write(a);chat.push({role:'assistant',content:a});save();voice?.feed(a,true);busy(false);return}
  try{
    const text=await llm([brief(more),...chat.slice(-12)],t=>{const low=log.scrollHeight-log.scrollTop-log.clientHeight<40;out.write(t,true);voice?.feed(t);if(low)log.scrollTop=1e9}); // it follows the text, unless you scrolled up to read
    const {tasks}=split(text),had=day().tasks.map(t=>t.t.toLowerCase());out.write(text);log.scrollTop=1e9;
    tasks.filter(t=>!had.includes(t.toLowerCase())).forEach(t=>day().tasks.push({id:uid(),t,done:false}));if(tasks.length)render();
    chat.push({role:'assistant',content:text});save();voice?.feed(text,true);if(tasks.length&&view==='coach')Lake.fly(mid(out),mid($('dock').querySelector('[data-panel=tasks]')),()=>chime(true),{n:220,spread:14});
  }catch(e){hushCoach();out.write(e.message==='nomodel'?'No AI model is installed yet. Settings shows how to add one.':'I couldn\'t reach the local AI. Make sure Ollama is running (it starts from the Start menu).');chat.pop()}
  busy(false);
}
function busy(on){$('btnSend').disabled=on;$('askbox').classList.toggle('busy',on);Lake.state.talk=on?1:0}
$('chatForm').addEventListener('submit',e=>{e.preventDefault();const q=$('chatIn').value;$('chatIn').value='';snap();ask(q)});
$('chatIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('chatForm').requestSubmit()}});
$('asks').addEventListener('click',e=>{const b=e.target.closest('button[data-q]');if(b){location.hash='coach';ask(b.dataset.q,/^Plan/.test(b.dataset.q)?LIST:TALK)}});
// read aloud (answer.js) with a voice made on this PC. The sounds of the lake step back meanwhile
let aloud=null;
const hushCoach=()=>{aloud?.stop();aloud=null},readOut=(v=priv.voice)=>{hushCoach();return aloud=reader(v,on=>duck(on,.3))};
$('btnRead').addEventListener('click',()=>{speakOn=!speakOn;$('btnRead').setAttribute('aria-pressed',String(speakOn));if(speakOn)fetch('/api/say',{method:'POST',body:'{}'}).catch(()=>{});else hushCoach()}); // the empty question wakes the voice up
// speak to the coach: recorded and transcribed by Whisper on this PC
let rec=null;
$('btnMic').addEventListener('click',async()=>{
  const b=$('btnMic');
  if(rec){const r=rec;rec=null;b.setAttribute('aria-pressed','false');b.disabled=true;$('micNote').textContent='Writing it down…';
    try{const text=await r.stop();if(text){$('chatIn').value=($('chatIn').value+' '+text).trim();snap();$('chatIn').focus()}$('micNote').textContent=text?'':'I didn\'t catch anything. Try again a little closer to the microphone.'}
    catch(e){$('micNote').textContent='Voice typing failed: '+(e.message||e)}
    b.disabled=false;return}
  hushCoach();
  try{
    const V=await import('./voice.js');
    rec=await V.startRecording(60000);b.setAttribute('aria-pressed','true');$('micNote').textContent='Listening. Press the microphone again when you\'re done.';
    V.warmUp().catch(()=>{});
  }catch(e){rec=null;$('micNote').textContent=e&&e.name==='NotAllowedError'?'Microphone permission was refused.':'Microphone is unavailable.'}
});

/* ---------- break ---------- */
function startBreak(min){
  const already=timer&&timer.kind==='break';
  if(timer&&!already)endTimer(false);
  startTimer('break',min);
  if(!already)nextPuzzle(); // changing the length of a break keeps its puzzle
  const len=min<8?'5':min<16?'10':'20';if($('vLen').value!==len){$('vLen').value=len;offered=[];if(shown.break.includes('videos'))offer()}
  renderPuzzles();
}
document.querySelectorAll('[data-b]').forEach(b=>b.addEventListener('click',()=>startBreak(+b.dataset.b)));
$('btnBack').addEventListener('click',()=>{location.hash='today';if(timer&&timer.kind==='break')endTimer(false)});

/* ---------- break puzzles: one from your list each break, never the same one twice in a day ---------- */
// day().puz lists what was given today, newest last: {id,url,at,done}
const web=u=>/^https?:\/\//i.test(u||'')?u:'';
const curPuzzle=()=>{const l=(day().puz||[]).slice(-1)[0];return l&&puzzles.find(p=>p.id===l.id)};
function givePuzzle(p){
  const d=day(),was=(d.puz||[]).find(x=>x.id===p.id);
  d.puz=[...(d.puz||[]).filter(x=>x.id!==p.id),was||{id:p.id,url:p.url||'',at:Date.now(),done:false}];save();return p;
}
function nextPuzzle(){
  const had=day().puz||[],left=puzzles.filter(p=>p.on!==false&&!had.some(x=>x.id===p.id));
  // the same site can be listed twice (daily and unlimited): offer the first, and the other only when nothing else is left
  const fresh=left.filter(p=>!p.url||(!had.some(x=>x.url===p.url)&&left.find(x=>x.url===p.url)===p)),pool=fresh.length?fresh:left;
  return pool.length?givePuzzle(pool[Math.floor(Math.random()*pool.length)]):null;
}
function renderPuzzles(){
  const had=day().puz||[],p=curPuzzle(),on=puzzles.filter(x=>x.on!==false),left=on.filter(x=>!had.some(h=>h.id===x.id)).length;
  renderDeck(p,on.length,left,!!(p&&had[had.length-1].done));
  $('pzCount').textContent=`${on.length} of ${puzzles.length} in rotation`;
  $('pzRestore').hidden=PUZZLES.every(x=>puzzles.some(y=>y.id===x.id));
  const keep=document.activeElement&&document.activeElement.closest('#pzList li'),keepId=keep&&document.activeElement.type==='checkbox'?keep.dataset.id:'';
  $('pzList').innerHTML=puzzles.map(x=>{const h=had.find(y=>y.id===x.id);
    return `<li data-id="${esc(x.id)}" class="${x.on===false?'off':''}"><input type="checkbox" aria-label="In rotation: ${esc(x.name)}" ${x.on===false?'':'checked'}><span>${web(x.url)?`<a href="${esc(web(x.url))}" target="_blank" rel="noopener">${esc(x.name)}</a>`:`<b>${esc(x.name)}</b>`}<small>${esc(x.desc||'')}</small></span>${h?`<em>${h.done?'Solved today':'Seen today'}</em>`:''}<button type="button" data-rm="1" class="rm" aria-label="Remove ${esc(x.name)}">${ic('x')}</button></li>`}).join('')||'<li class="small">Your list is empty. Add a puzzle above.</li>';
  if(keepId)[...$('pzList').children].find(li=>li.dataset.id===keepId)?.querySelector('input').focus();
}
// the puzzle of this break lies on top of the pile. Throw it away, or press Another, for the next one
const CARD=[['#c2477d','#5b2a86'],['#2f7f9e','#2b3a8f'],['#b8623a','#7a2458'],['#3b8a6d','#1d4a6b'],['#8a4fc0','#3a2478'],['#a8763a','#5a3a1e']];
const cardOf=t=>CARD[[...t].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7)%CARD.length];
function renderDeck(p,on,left,done){
  const d=$('deck'),key=[p&&p.id,p&&p.name,p&&p.url,on>0,Math.min(left,3)].join('|');
  $('pzDone').hidden=!p;$('pzDone').textContent=done?'Solved ✓':'I solved it';$('pzDone').setAttribute('aria-pressed',String(done));$('pzNext').hidden=!left;$('pzNext').textContent=p?'Another':'Pick one';$('pzRow').hidden=!p&&!left;
  if(d.dataset.key===key||d.dataset.busy)return;d.dataset.key=key;
  const [c1,c2]=cardOf(p?p.id:'none'),name=p?p.name:!on?'No puzzles ticked':left?'A puzzle for your break':'All done for today',desc=p?p.desc:!on?'Add or tick some below.':left?'':'They all come back tomorrow.';
  d.innerHTML=`<div class="card${p&&left?' top':''}" style="--n:0;--r:0deg;z-index:9;--c1:${c1};--c2:${c2}"><h3>${esc(name)}</h3><p>${esc(desc)}</p>${p&&web(p.url)?`<a class="btn" href="${esc(web(p.url))}" target="_blank" rel="noopener" draggable="false">Open puzzle</a>`:''}</div>`+Array.from({length:Math.min(left,3)},(_,i)=>{const [a,b]=CARD[(CARD.findIndex(x=>x[0]===c1)+i+1)%CARD.length];return `<div class="card" aria-hidden="true" style="--n:${i+1};--r:${i%2?-2:2.4}deg;z-index:${8-i};--c1:${a};--c2:${b}"></div>`}).join('');
  const c=d.firstElementChild;if(!p||!left)return;let x0=null,dx=0;
  c.addEventListener('pointerdown',e=>{if(e.target.closest('a'))return;x0=e.clientX;c.setPointerCapture(e.pointerId);c.classList.add('drag')});
  c.addEventListener('pointermove',e=>{if(x0===null)return;dx=e.clientX-x0;c.style.transform=`translateX(${dx}px) rotate(${dx/14}deg) rotateY(${dx/9}deg)`});
  const up=()=>{if(x0===null)return;x0=null;c.classList.remove('drag');if(Math.abs(dx)>70)throwCard(Math.sign(dx));else c.style.transform='';dx=0};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
}
function throwCard(dir){
  const d=$('deck');if(d.dataset.busy)return;const [c,...rest]=d.children,on=()=>{delete d.dataset.busy;nextPuzzle();renderPuzzles()};
  if(reduce||!curPuzzle())return on();d.dataset.busy=1;c.style.transform=`translateX(${dir*420}px) rotate(${dir*26}deg)`;c.style.opacity=0;rest.forEach((x,i)=>x.style.setProperty('--n',i));setTimeout(on,430);
}
$('pzNext').addEventListener('click',()=>throwCard(1));
$('pzDone').addEventListener('click',()=>{
  const l=(day().puz||[]).slice(-1)[0];if(!l)return;l.done=!l.done;save();
  if(l.done){Lake.fly(mid($('pzDone')),{x:innerWidth/2,y:Lake.hor()-120},null,{n:200,spread:60});win(`Solved ${curPuzzle().name}.`)}else renderPuzzles();
});
$('btnPuzzles').addEventListener('click',()=>{$('pzMsg').textContent='';$('pzDlg').showModal()});$('pzClose').addEventListener('click',()=>$('pzDlg').close());
$('pzList').addEventListener('change',e=>{const p=puzzles.find(x=>x.id===e.target.closest('li').dataset.id);if(!p)return;p.on=e.target.checked;save();renderPuzzles()});
$('pzList').addEventListener('click',e=>{
  const li=e.target.closest('li'),p=li&&puzzles.find(x=>x.id===li.dataset.id);if(!p)return;
  if(e.target.closest('a')){setTimeout(()=>{givePuzzle(p);renderPuzzles()});return} // opened by hand: today's breaks won't suggest it again
  if(e.target.closest('[data-rm]')){puzzles=puzzles.filter(x=>x!==p);save();renderPuzzles();$('pzMsg').textContent=`Removed ${p.name}.`}
});
$('pzForm').addEventListener('submit',e=>{
  e.preventDefault();const name=$('pzName').value.trim(),msg=t=>$('pzMsg').textContent=t;let url=$('pzUrl').value.trim();
  if(!name)return;
  if(puzzles.some(p=>p.name.toLowerCase()===name.toLowerCase())){msg(`${name} is already on your list.`);return}
  if(url){
    if(!/^[a-z][a-z\d+.-]*:/i.test(url))url='https://'+url;
    try{const u=new URL(url);if(!web(u.href)||!u.hostname.includes('.'))throw 0;url=u.href}catch{msg('That link doesn\'t look right. It should be something like https://example.com');return}
  }
  puzzles.unshift({id:uid(),name,url,desc:$('pzDesc').value.trim()});save();renderPuzzles();e.target.reset();msg(`Added ${name}.`);$('pzName').focus();
});
$('pzRestore').addEventListener('click',()=>{const back=PUZZLES.filter(x=>!puzzles.some(y=>y.id===x.id));puzzles.push(...back.map(p=>({...p})));save();renderPuzzles();$('pzMsg').textContent=`Brought back ${back.length} ${back.length===1?'puzzle':'puzzles'}.`});

/* ---------- warm-up and break games (games.js) ---------- */
let playing='',stopPlay=null,taps=null; // playing: 'warm' or a key of GAMES. taps: their sounds (taps.js)
const tap=(what,n)=>{if(priv.taps&&taps)taps.play(what,n)},paintTaps=()=>$('playSound').lastElementChild.textContent=priv.taps?'Sound on':'Sound off';
const say=t=>$('playMsg').textContent=t,keep=(kind,r)=>{const old=best[kind],top=!old||GAMES[kind].better(r,old);if(top){best[kind]=r;save();renderScores()}return top};
$('games').innerHTML=Object.entries(GAMES).map(([k,g])=>`<button type="button" class="habit" data-game="${k}">${ic(g.pic)}<span class="t">${g.title}</span><small></small></button>`).join('');
function haltPlay(){if(stopPlay)stopPlay();stopPlay=null}
function renderScores(){for(const b of $('games').children){const k=b.dataset.game;b.querySelector('small').textContent=best[k]?GAMES[k].text(best[k]):''}}
function openPlay(kind,title){
  haltPlay();playing=kind;$('playTitle').textContent=title;
  const warm=kind==='warm';$('playProg').hidden=!warm;$('playTime').hidden=warm;
  $('playMain').textContent=warm?'Skip to focus':'Play again';$('playMain').hidden=!warm;
  try{actx=actx||new AudioContext();actx.resume();taps=taps||gameSounds(actx);taps.loud()}catch(e){console.error(e)}paintTaps();
  if(!$('play').open)$('play').showModal();
}
function runGame(kind){
  const g=GAMES[kind];openPlay(kind,g.title);
  stopPlay=g.start($('stage'),{say,play:tap,keep:r=>keep(kind,r),done:r=>{
    const old=best[kind],isBest=keep(kind,r);tap(old&&isBest?'best':g.ends?'over':'win');
    say(`${g.text(r)}. ${!old?'That\'s your first score to beat.':isBest?'A new best!':'Your best is '+g.text(old)+'.'}`);
    $('playMain').hidden=false;$('playMain').focus();
  }});
}
function focusNow(msg){$('play').close();if(timer&&timer.kind==='focus')endTimer(false);startTimer('focus',lenMin,cur);toast(msg)}
$('btnWarm').addEventListener('click',()=>{
  openPlay('warm','Warm up');$('stage').focus();
  stopPlay=warmUp($('stage'),{say,play:tap,progress:f=>$('playProg').firstElementChild.style.width=f*100+'%',
    done:r=>focusNow(`${r.hits} of ${r.golds} gold circles. Your ${lenMin} minutes start now.`)});
});
$('games').addEventListener('click',e=>{const b=e.target.closest('button[data-game]');if(!b)return;if(!timer)startBreak(5);runGame(b.dataset.game)});
$('playMain').addEventListener('click',()=>playing==='warm'?focusNow(`Your ${lenMin} minutes start now.`):runGame(playing));
$('playClose').addEventListener('click',()=>$('play').close());$('playSound').addEventListener('click',()=>{priv.taps=!priv.taps;paintTaps();save();if(priv.taps){taps?.loud();tap('step',5)}else taps?.quiet()});
$('play').addEventListener('close',()=>{if(!$('play').open){haltPlay();taps?.quiet();playing='';$('stage').replaceChildren()}}); // also runs on Esc
// the lotus opens and closes with four counts of four seconds
setInterval(()=>{if(view!=='break'||document.hidden)return;const k=Math.floor(Date.now()/4000%4),w=['Breathe in','Hold','Breathe out','Hold'][k];Lake.state.breath=k<2?1:0;if($('btext').textContent!==w)$('btext').textContent=w},100);

/* ---------- videos: picked for the length of your break (watch.js), and played right here ---------- */
let film=null,offered=[],news=[],hits=null; // film: what is on the screen, {v,p}. p is the player, or null once the video is over. news: new videos (tube.mjs). hits: what a search found, {list,at}
const clock=s=>Math.floor(s/60)+':'+pad(Math.round(s)%60);
$('vTopic').insertAdjacentHTML('beforeend',Object.entries(TOPICS).map(([k,t])=>`<option value="${k}">${t}</option>`).join(''));
const ago=t=>{const d=Math.round((Date.now()-t)/864e5),f=new Intl.RelativeTimeFormat('en',{numeric:'auto'});return d<14?f.format(-d,'day'):d<60?f.format(-Math.round(d/7),'week'):d<700?f.format(-Math.round(d/30.4),'month'):f.format(-Math.round(d/365),'year')};
const getNews=async()=>{try{news=await(await fetch('/api/new')).json()}catch{}};
function offer(){
  if(hits){const l=fitting(hits.list,+$('vLen').value,priv.vGone);if(hits.at>=l.length)hits.at=0;offered=l.slice(hits.at,hits.at+4);$('vNext').hidden=l.length<5}
  else{
    offered=suggest({topic:$('vTopic').value,min:+$('vLen').value,interests:profile.interests,had:priv.vids,gone:priv.vGone,news});$('vNext').hidden=false;
    const ids=offered.map(v=>v.id);priv.vids=[...priv.vids.filter(id=>!ids.includes(id)),...ids].slice(-900);save();
  }
  $('shelf').innerHTML=offered.map(v=>`<button type="button" class="tape" data-v="${v.id}"><span><img src="/thumb/${v.id}" alt="">${v.at?`<em>${ago(v.at)}</em>`:''}<i>${clock(v.secs)}</i></span><b>${esc(v.title)}</b><small>${esc(v.by)}</small></button>`).join('');paint();
}
$('shelf').addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true); // no internet: the card keeps its colours
$('vNext').addEventListener('click',()=>{if(hits)hits.at+=4;offer()});for(const id of ['vTopic','vLen'])$(id).addEventListener('change',()=>{if(hits)hits.at=0;offer()});
/* the search box. With a key it asks YouTube, without one it looks through Steady's own videos and the new ones. */
const OFF={key:['YouTube doesn’t accept your key any more.','Change the key'],off:['Your key is not switched on for YouTube Data API v3.','See the steps'],limit:['Your 100 searches for today are used up, so these are Steady’s own.'],net:['YouTube can’t be reached right now, so these are Steady’s own.']};
const keyName=()=>status.tube?'Change YouTube API key':'Add YouTube API key';
function found(text='',ask=status.tube?'':keyName()){$('btnKey').textContent=keyName();$('vSay').textContent=text;$('vSay').hidden=!text;$('vKey').textContent=ask;$('vKey').hidden=!ask;$('vTopic').hidden=!!hits}
async function look(){
  const q=$('vFind').value.trim();if(!q){hits=null;found();offer();return}
  const mine=hits={list:[],at:0},own=find(q,news);found('Searching…');let r={error:'none'};
  if(status.tube)try{r=await(await fetch('/api/search',{method:'POST',body:JSON.stringify({q})})).json()}catch{r={error:'net'}}
  if(hits!==mine)return;hits.list=r.error?own:r.list;
  if(r.error==='none')found(own.length?'From Steady’s own videos. A free key searches all of YouTube.':'Steady’s own videos have nothing on that. A free key searches all of YouTube.');
  else if(r.error)found(...OFF[r.error]);
  else found(r.list.length?'':'Nothing found.');
  offer();
}
$('vForm').addEventListener('submit',e=>{e.preventDefault();look()});$('vFind').addEventListener('input',e=>{if(!e.target.value&&hits)look()});
function askKey(){$('keyIn').value='';$('keyMsg').textContent='';$('keyDrop').hidden=!status.tube;$('keyDlg').showModal()}
const sendKey=async key=>{try{return(await(await fetch('/api/key',{method:'PUT',body:JSON.stringify({key})})).json()).error}catch{return'net'}};
for(const id of ['vKey','btnKey'])$(id).addEventListener('click',askKey);$('keyClose').addEventListener('click',()=>$('keyDlg').close());
$('keyDrop').addEventListener('click',async()=>{if(await sendKey(''))return;status.tube=false;$('keyDlg').close();toast('The key is removed.');if(hits)look();else found()});
$('keyForm').addEventListener('submit',async e=>{
  e.preventDefault();const key=$('keyIn').value.trim();if(!key)return;$('keyMsg').textContent='Trying it out…';const why=await sendKey(key);
  $('keyMsg').textContent={key:'Google doesn’t know this key. Copy it once more, all of it.',off:'The key is right, but step 1 is missing: press Enable for YouTube Data API v3. It can take a few minutes to work.',net:'Google can’t be reached right now.'}[why]||'';
  if(why&&why!=='limit')return;status.tube=true;$('keyDlg').close();toast('You can search all of YouTube now.');if(hits)look();else found();
});
$('shelf').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)showFilm(offered.find(v=>v.id===b.dataset.v))});
function showFilm(v){
  const left=timer?timer.len-(Date.now()-timer.start)/1000:0;
  if(!timer)startBreak(Math.ceil((v.secs+30)/60));else if(left<v.secs+15){timer.len+=Math.ceil(v.secs+15-left);keepTimer()} // the break lasts as long as the video
  film?.p?.stop();if(shown.break.length)tidy();$('after').hidden=true;$('filmName').textContent=v.title;$('filmBy').textContent=v.by;$('cinema').style.setProperty('--pic',`url(/thumb/${v.id})`);
  film={v,p:play($('film'),v,{loud:priv.vidVol,playing:on=>duck(on,0),ended:()=>filmOver('Ready for the next session?'),failed:why=>{if(why==='gone')priv.vGone=[...priv.vGone,v.id];filmOver(why==='gone'?'This video can’t be played any more.':'YouTube can’t be reached right now.')}})};
  offered=[];screenOn();$('film').firstChild.focus(); // asking for something else brings four new ones
}
function filmOver(text){
  duck(false);priv.vidVol=film.p.level;film.p=null;save();
  $('afterTop').textContent=text;$('afterSub').textContent=cur;$('afterGo').textContent=`Start ${lenMin} minutes`;$('after').hidden=false;if(view==='break')$('afterGo').focus({preventScroll:true});
}
function screenOn(){const on=!!film&&view==='break';$('cinema').hidden=!on;document.body.classList.toggle('watching',on);const p=film?.p;if(p&&p.on&&!on){p.pause();film.rest=true}else if(p&&on&&film.rest){p.go();film.rest=false}room();paint()} // it waits while you look at another page
function closeFilm(){if(!film)return;if(film.p){priv.vidVol=film.p.level;save();film.p.stop();duck(false)}film=null;screenOn()}
$('filmClose').addEventListener('click',()=>{closeFilm();document.querySelector('.tabs [data-panel=videos]').focus({preventScroll:true})});
$('afterMore').addEventListener('click',()=>panel('videos',true));
$('afterGo').addEventListener('click',()=>{closeFilm();if(timer)endTimer(false);location.hash='today';go('today');focusNow(`Your ${lenMin} minutes start now.`)});

/* ---------- weekly review ---------- */
let reviewed=''; // what the review was written from. It is only written again when there is something new
async function writeReview(){
  const r=$('review'),now=[dayKey(),focusMin(day()),tasksDone(day()),coachReady].join();if(now===reviewed)return;reviewed=now;
  if(!coachReady){r.textContent=offlineReply('review my week');return}
  r.textContent='Writing…';
  try{r.textContent=split(await llm([brief(),{role:'user',content:'Write my weekly review: 3 real wins (specific), the biggest time leak you see, my sleep pattern in one line, and 3 commitments for next week. Under 180 words. Do not add tasks.'}],t=>r.textContent=split(t,true).say||'Writing…')).say}
  catch{reviewed='';r.textContent='Could not write the review right now.'}
}

/* ---------- settings ---------- */
const REM=['rWake','rWind','rBed','rStretch'];
// only what still needs doing. When everything works there is nothing to read here
function missing(){
  const s=status,l=[];
  if(!coachReady)l.push(s.ollama?'<b>AI coach.</b> Run <code>ollama pull llama3.2:3b</code> in a terminal.':s.installed?'<b>AI coach.</b> Start Ollama from the Start menu.':'<b>AI coach.</b> Install Ollama (free, from ollama.com), then run <code>ollama pull llama3.2:3b</code> in a terminal.');
  if(!s.vision||!s.voice||!s.read)l.push(`<b>${[!s.vision&&'Camera reminders',!s.voice&&'Voice typing',!s.read&&'The coach\'s voice'].filter(Boolean).join(', ')}.</b> Close Steady, then open Steady.bat in its folder.`);
  return l;
}
const openSet=()=>{$('fWake').value=profile.wake;$('fSleep').value=profile.sleep;$('fGoal').value=profile.goal;$('fGoals').value=profile.goals;$('fInt').value=profile.interests;
  REM.forEach(k=>$(k).checked=priv[k]!==false);
  $('pCoach').value=priv.coach;
  const ms=status.models||[];$('pModel').innerHTML=ms.map(m=>`<option>${esc(m)}</option>`).join('');$('modelRow').hidden=ms.length<2;
  if(ms.includes(priv.model))$('pModel').value=priv.model;
  $('pVoice').value=priv.voice;
  {const l=missing();$('missing').hidden=!l.length;$('missingList').innerHTML=l.map(x=>`<p>${x}</p>`).join('')}
  $('dataMsg').textContent='';$('restoreBox').hidden=true;$('dlg').showModal()};
$('btnSettings').addEventListener('click',openSet);
$('setCancel').addEventListener('click',()=>$('dlg').close());$('dlg').addEventListener('close',()=>hushCoach());
$('pVoice').addEventListener('change',()=>{readOut($('pVoice').value).feed(`Hi, I'm ${$('pVoice').selectedOptions[0].text.split(',')[0]}. Let's make today count.`,true)}); // hear it before you choose
$('setForm').addEventListener('submit',()=>{
  profile={...profile,wake:$('fWake').value||DEF.wake,sleep:$('fSleep').value||DEF.sleep,goal:Math.max(15,+$('fGoal').value||DEF.goal),goals:$('fGoals').value.trim(),interests:$('fInt').value.trim()||DEF.interests};
  REM.forEach(k=>priv[k]=$(k).checked);
  priv.coach=$('pCoach').value;priv.model=$('pModel').value;priv.voice=$('pVoice').value;
  if(REM.some(k=>priv[k])&&window.Notification&&Notification.permission==='default')Notification.requestPermission();
  save();applyLocal();render();
});
$('btnBackup').addEventListener('click',()=>{
  const txt=stateText();
  navigator.clipboard.writeText(txt).then(()=>$('dataMsg').textContent='Copied. Paste it somewhere safe.',()=>{$('restoreBox').hidden=false;$('restoreIn').value=txt;$('restoreIn').select();$('dataMsg').textContent='Copy this text and keep it somewhere safe.'});
});
$('btnRestoreOpen').addEventListener('click',()=>{$('restoreBox').hidden=false;$('restoreIn').value='';$('restoreIn').focus()});
$('btnRestore').addEventListener('click',()=>{
  try{const o=JSON.parse($('restoreIn').value);if(o.app!=='steady'||!o.days)throw 0;
    Object.assign(profile,o.profile||{});
    for(const k of Object.keys(o.days))if(/^\d{4}-\d\d-\d\d$/.test(k))days[k]={...blankDay(k),...o.days[k]};
    if(o.settings){Object.assign(priv,o.settings);applyLook(priv.look);$('vicVol').value=priv.vic??70}
    if(Array.isArray(o.puzzles))puzzles=o.puzzles;if(o.best)best=o.best;
    save();render();$('dataMsg').textContent='Backup restored.';
  }catch{$('dataMsg').textContent='That doesn\'t look like a Steady backup.'}
});
let wipeArm=0;
$('btnWipe').addEventListener('click',async()=>{
  if(Date.now()-wipeArm>5000){wipeArm=Date.now();$('btnWipe').textContent='Tap again to delete everything';setTimeout(()=>$('btnWipe').textContent='Delete all my data',5000);return}
  wipeArm=0;$('btnWipe').textContent='Delete all my data';
  clearTimeout(saveT);
  try{await fetch('/api/state',{method:'DELETE'})}catch{}
  for(const k of Object.keys(days))delete days[k];
  profile={...DEF};priv={...LOCAL_DEF};seenBadges=null;puzzles=PUZZLES.map(p=>({...p}));best={};
  try{['steady.timer','steady.draft','steady.rem','steady.look'].forEach(k=>localStorage.removeItem(k))}catch{}
  timer=null;chat=[];picked='';applyLook(priv.look);$('vicVol').value=priv.vic;drawChat();render();$('dataMsg').textContent='Everything is deleted.';
});
function applyLocal(){
  coachReady=!!(status.ollama&&(status.models||[]).length);
  const off=priv.coach==='off';
  document.querySelectorAll('#asks button,#btnSend,#btnMic,#chatIn').forEach(b=>b.disabled=off);
  $('chatIn').placeholder=off?'The coach is turned off. You can turn it on in Settings.':"What's in your way today?";
  $('btnMic').hidden=!status.voice;$('btnRead').hidden=$('voiceRow').hidden=!status.read;
  $('micNote').textContent='';
}
let missed=false; // one unanswered question doesn't mean that the local AI is gone: ask again before saying so
async function refreshStatus(){
  let s;try{s=await (await fetch('/api/status')).json()}catch{return}
  if(coachReady&&!s.ollama&&!missed){missed=true;setTimeout(refreshStatus,5000);return}
  missed=false;status=s;if(!hits)found();if(loaded){applyLocal();if(view==='coach')warmCoach()}
}
/* a hint in the lower right corner, once after a session: five seconds, and never again if you say so.
   It waits while the pointer or the focus is on it */
let tipT=0,tipDue=0;
function tip(html){
  clearTimeout(tipT);clearTimeout(tipDue);const t=$('tip');t.classList.toggle('on',!!html);if(!html){t.inert=true;return}
  t.inert=false;t.innerHTML=`<p>${html}</p><div><button type="button" class="link" id="tipOff">Don't show again</button><button type="button" class="link" id="tipX">Close</button></div>`;tipT=setTimeout(tip,5000,'');
}
for(const n of ['pointerenter','focusin'])$('tip').addEventListener(n,()=>clearTimeout(tipT));
for(const n of ['pointerleave','focusout'])$('tip').addEventListener(n,()=>{clearTimeout(tipT);tipT=setTimeout(tip,2500,'')});
$('tip').addEventListener('click',e=>{if(e.target.id==='tipOff'){priv.noTip=true;save()}if(e.target.closest('button'))tip('')});
function coachTip(wait){
  clearTimeout(tipDue);if(coachReady||priv.noTip||priv.coach==='off')return;
  tipDue=setTimeout(()=>{if(coachReady||inParty()||(timer&&timer.kind==='focus'))return;const pull='<code>ollama pull llama3.2:3b</code>';
    tip(status.ollama?`Your coach needs one more step for real conversations: run ${pull} in a terminal.`:status.installed?'Your AI coach is asleep. Start Ollama from the Start menu and it wakes up.':`For real conversations with your coach, install Ollama (free, from ollama.com) and run ${pull}.`)},wait);
}

/* ---------- reminders: desktop notifications while Steady is open ---------- */
function notify(title,body){
  try{if(window.Notification&&Notification.permission==='granted'){const n=new Notification(title,{body,icon:'/icon.svg',tag:title});n.onclick=()=>{if(window.steadyWindow)window.steadyWindow.front();else window.focus();n.close()}}}catch{}
}
let fired={};try{fired=JSON.parse(localStorage.getItem('steady.rem')||'{}')}catch{}
const fire=(key,title,body)=>{const k=dayKey()+':'+key;if(fired[k])return;fired[k]=1;try{localStorage.setItem('steady.rem',JSON.stringify(fired))}catch{}notify(title,body);toast(body,8000);chime()};
let stretchTold=false;
setInterval(()=>{
  if(!loaded)return;
  const n=new Date(),now=n.getHours()*60+n.getMinutes(),near=(m,t)=>{const d=(m-t+1440)%1440;return d<3};
  const wake=minOf(profile.wake),bed=minOf(profile.sleep),d=day();
  if(priv.rWake!==false&&near(now,wake)&&!d.wake)fire('wake','Good morning','Time to get up. Tap "I\'m up" in Habits.');
  if(priv.rWind!==false&&near(now,(bed-45+1440)%1440))fire('wind','Wind down','45 minutes to bedtime. Close the day and choose tomorrow\'s tasks.');
  if(priv.rBed!==false&&near(now,bed)&&!d.sleep)fire('bed','Bedtime','Tap "Going to sleep" in Habits and put your phone away.');
  // stand up after 50 minutes of focus without a break
  if(priv.rStretch!==false){
    const ss=d.sessions,lastBreak=ss.filter(s=>s.kind==='break').reduce((a,s)=>Math.max(a,s.start),0);
    let run=ss.filter(s=>s.kind==='focus'&&s.start>lastBreak&&Date.now()-s.start<3*3600e3).reduce((a,s)=>a+s.min,0);
    if(timer&&timer.kind==='focus')run+=(Date.now()-timer.start)/60000;
    if(timer&&timer.kind==='break')stretchTold=false;
    if(run>=50&&!stretchTold){stretchTold=true;const m='50 minutes of focus. Stand up and stretch for a minute.';notify('Steady',m);toast(m,7000)}
  }
},30000);

/* ---------- habits ---------- */
const hbStreak=id=>{let n=0,t=Date.now();if(!(days[dayKey(t)]?.hb||{})[id])t-=864e5;while((days[dayKey(t)]?.hb||{})[id]){n++;t-=864e5}return n};
$('btnDay').addEventListener('click',()=>$('dayDlg').showModal());$('dayCancel').addEventListener('click',()=>$('dayDlg').close());
function addHabit(n){n=n.trim();if(!n)return;profile.habits=[...(profile.habits||[]),{id:uid(),n:n.slice(0,80)}];save();render()}
$('hbForm').addEventListener('submit',e=>{e.preventDefault();addHabit($('hbIn').value);$('hbIn').value=''});
$('habits').addEventListener('click',e=>{
  const row=e.target.closest('[data-h]'),h=row&&(profile.habits||[]).find(x=>x.id===row.dataset.h);if(!h)return;
  if(e.target.closest('.rm')){profile.habits=profile.habits.filter(x=>x!==h);save();render();return}
  const d=day(),hs=profile.habits;d.hb=d.hb||{};d.hb[h.id]=!d.hb[h.id];save();
  if(d.hb[h.id]){flower(row,['#ffffff','#ffe08a','#7dffd6']);const all=hs.every(x=>d.hb[x.id]);win(all?'Every habit done today.':`Habit kept: ${h.n}.`,all)}else render();
});
const habitIcon=n=>/read|book|page|study/i.test(n)?'book':/meditat|breath|pray|yoga|gratitude/i.test(n)?'lotus':/move|walk|run|gym|exercise|workout|stretch|push/i.test(n)?'run':/sleep|bed|screen|phone|night|social/i.test(n)?'moon':/water|drink/i.test(n)?'wave':'star';
function renderHabits(d){
  const hs=profile.habits||[],box=$('habits'),key=JSON.stringify(hs);
  if(box.dataset.key!==key){box.dataset.key=key;box.innerHTML=hs.map(h=>`<div class="habit" data-h="${esc(h.id)}"><span class="fill"></span><button type="button" class="do"><span></span><span class="t">${esc(h.n)}</span><small></small></button><button type="button" class="rm" aria-label="Remove habit: ${esc(h.n)}">${ic('x')}</button></div>`).join('')}
  hs.forEach((h,i)=>{const row=box.children[i],on=!!(d.hb&&d.hb[h.id]),n=hbStreak(h.id),b=row.querySelector('.do');row.classList.toggle('done',on);row.style.setProperty('--p',on?1:0);b.setAttribute('aria-pressed',String(on));b.firstChild.innerHTML=ic(on?'ok':habitIcon(h.n));b.lastChild.textContent=n>1?n+' days':on?'Done':''});
  title('habits',hs.length?`Habits, ${hs.filter(h=>d.hb&&d.hb[h.id]).length} of ${hs.length} done`:'Habits');
}

/* ---------- close the day ---------- */
const scaleBtns=(id,key)=>{$(id).innerHTML=[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} of 5" aria-pressed="false">${n}</button>`).join('');
  $(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;day()[key]=+b.dataset.n;save();render()})};
scaleBtns('moodS','mood');scaleBtns('enS','energy');
$('btnClose').addEventListener('click',()=>{
  $('dayDlg').close();const d=day();d.note=$('jNote').value.trim();d.tomorrow=['tm1','tm2','tm3'].map(i=>$(i).value.trim()).filter(Boolean);d.closed=Date.now();save();
  win('Closed the day'+(d.tomorrow.length?', and tomorrow has a plan.':'.'),true);
});

/* ---------- badges ---------- */
const allDays=()=>Object.values(days);
function bestStreak(){const ks=Object.keys(days).filter(k=>active(days[k])).sort();let best=0,run=0,prevT=0;for(const k of ks){const t=new Date(k+'T12:00').getTime();run=prevT&&Math.round((t-prevT)/864e5)===1?run+1:1;best=Math.max(best,run);prevT=t}return best}
const BADGES=[
  ['first','First step','Finish a focus session',()=>allDays().some(d=>d.sessions.some(s=>s.kind==='focus'))],
  ['deep','Deep diver','A 90-minute session',()=>allDays().some(d=>d.sessions.some(s=>s.kind==='focus'&&s.min>=85))],
  ['ten','Ten sessions','10 focus sessions',()=>allDays().reduce((a,d)=>a+d.sessions.filter(s=>s.kind==='focus').length,0)>=10],
  ['goal','Goal crusher','Hit your daily goal',()=>allDays().some(d=>focusMin(d)>=(+profile.goal||180))],
  ['s3','On a roll','3-day streak',()=>bestStreak()>=3],
  ['s7','Full week','7-day streak',()=>bestStreak()>=7],
  ['early','Early bird','Up on time 3 days',()=>allDays().filter(wakeOk).length>=3],
  ['owl','Night owl tamed','In bed on time 3 nights',()=>allDays().filter(sleepOk).length>=3],
  ['tasks','Finisher','25 tasks done',()=>allDays().reduce((a,d)=>a+tasksDone(d),0)>=25],
  ['habit','Habit hero','All habits done 5 days',()=>{const hs=profile.habits||[];return hs.length>0&&allDays().filter(d=>d.hb&&hs.every(h=>d.hb[h.id])).length>=5}],
  ['hours','Ten hours','10 hours focused',()=>allDays().reduce((a,d)=>a+focusMin(d),0)>=600],
  ['reflect','Self-aware','Close the day 5 times',()=>allDays().filter(d=>d.closed).length>=5]];
const BADGE_ICON={first:'star',deep:'wave',ten:'grid',goal:'bolt',s3:'flame',s7:'ok',early:'sun',owl:'moon',tasks:'book',habit:'run',hours:'tree',reflect:'lotus'};
function badgeCheck(){
  const got=BADGES.filter(b=>b[3]()).map(b=>b[0]);
  $('badges').innerHTML=BADGES.map(([id,t,x])=>`<li class="${got.includes(id)?'on':''}" title="${esc(x)}"><i class="${got.includes(id)?'got':''}">${ic(BADGE_ICON[id])}</i>${esc(t)}<span class="sr">: ${esc(x)}${got.includes(id)?', earned':''}</span></li>`).join('');$('badgeCount').textContent=got.length;$('badgeOf').textContent=`of ${BADGES.length} badges`;
  if(!loaded)return;
  const seen=seenBadges;
  const fresh=seen?got.filter(id=>!seen.includes(id)):[];
  if(!seen||fresh.length){seenBadges=got;save()}
  if(fresh.length){const b=BADGES.find(x=>x[0]===fresh[0]);const tell=()=>{toast('New badge: '+b[1]+'. '+b[2]+'.',5000);chime()};setTimeout(()=>!inParty()&&!waiting?tell():later.push(()=>setTimeout(tell,600)),4000)} // after the show of a finished session
}

function renderMore(){
  const d=day();renderHabits(d);
  for(const [id,k] of [['moodS','mood'],['enS','energy']])for(const b of $(id).children)b.setAttribute('aria-pressed',String(+b.dataset.n===d[k]));
  const act=document.activeElement&&document.activeElement.id;
  if(act!=='jNote'&&!$('jNote').value&&d.note)$('jNote').value=d.note;
  ['tm1','tm2','tm3'].forEach((i,n)=>{if(act!==i&&!$(i).value&&d.tomorrow&&d.tomorrow[n])$(i).value=d.tomorrow[n]});
  // heatmap
  const goal=+profile.goal||180,start=new Date(Date.now()-83*864e5-4*3600e3);
  let cells='<i style="visibility:hidden"></i>'.repeat(start.getDay());
  for(let i=83;i>=0;i--){const k=dayKey(Date.now()-i*864e5),f=days[k]?focusMin(days[k]):0,r=Math.min(1,f/goal);cells+=`<i title="${esc(k)}: ${f} min" ${f?`style="background:color-mix(in srgb,var(--g2) ${Math.round(20+80*r)}%,color-mix(in srgb,var(--g1) 30%,#0000))"`:''}></i>`}
  $('heat').innerHTML=cells;
  // mood rows
  const wk=[];for(let i=6;i>=0;i--){const k=dayKey(Date.now()-i*864e5);wk.push([k,days[k]])}
  $('moodRows').innerHTML=wk.map(([k,x])=>`<div class="rw"><span>${esc(new Date(k+'T12:00').toLocaleDateString([], {weekday:'short',day:'numeric'}))}</span><div style="display:grid;gap:3px"><div class="track thin"><i style="left:0;width:${(x&&x.mood||0)*20}%"></i></div><div class="track thin en"><i style="left:0;width:${(x&&x.energy||0)*20}%"></i></div></div><span>${x&&x.mood?esc(x.mood+' / '+(x.energy||'-')):'–'}</span></div>`).join('');
  badgeCheck();
}

/* ---------- the day as a river: your sessions between getting up and bedtime ---------- */
const RIVER='M6 40C40 8 66 8 98 34S156 66 188 40 236 12 258 30';
function renderRiver(d){
  const at=m=>{const x=new Date(Date.now()-4*3600e3);x.setHours(0,m,0,0);return +x};let from=d.wake||at(minOf(profile.wake)),to=at(minOf(profile.sleep));if(to<=from)to+=864e5;
  const f=t=>Math.min(1,Math.max(0,(t-from)/(to-from))),ss=d.sessions.filter(x=>x.kind==='focus'),line=(a,l,c,x='')=>`<path d="${RIVER}" pathLength="1" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${l.toFixed(4)} 2" stroke-dashoffset="${(-a).toFixed(4)}" ${x}/>`,now=f(Date.now());
  $('river').innerHTML=`<svg viewBox="0 0 264 74" width="100%" role="img" aria-label="${ss.length} focus sessions today, ${focusMin(d)} minutes"><defs><linearGradient id="rv"><stop stop-color="var(--g3)"/><stop offset=".5" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--g1)"/></linearGradient></defs>${line(0,1,'rgba(255,255,255,.14)')}${now>.01?line(0,now,'rgba(255,255,255,.20)'):''}${ss.map(x=>line(Math.min(.98,f(x.start)),Math.max(.008,x.min*60000/(to-from)),'url(#rv)','style="filter:drop-shadow(0 0 6px var(--g2))"')).join('')}</svg>`;
  $('riverNote').textContent=ss.length?`${ss.length} ${ss.length===1?'session':'sessions'}`:'';
  $('rhythmNote').textContent=(d.wake?'Up at '+hm(d.wake):'Up by '+hm(at(minOf(profile.wake))))+(d.sleep?', in bed at '+hm(d.sleep):', bed by '+hm(at(minOf(profile.sleep))));$('btnWake').hidden=!!d.wake;
}

/* ---------- sound (sounds.js). Some of the sliders also change the lake ---------- */
let master=null,scape=null;const vol=Object.fromEntries(SOUNDS.map(s=>[s[0],0]));
const duck=(on,to=.22)=>{if(master)master.gain.setTargetAtTime(on?to:.8,actx.currentTime,on?.25:1.2)}; // quieter while victory music plays, silent during a video
function sounds(){if(master)return;actx=actx||new AudioContext();master=actx.createGain();master.gain.value=.8;master.connect(actx.destination);scape=soundscape(actx,master)}
$('mix').innerHTML=SOUNDS.map(([k,name,pic])=>`<label><span class="tube" style="--v:0"><i></i>${ic(pic)}<input type="range" min="0" max="100" value="0" data-c="${k}" aria-label="${name}"></span>${name}</label>`).join('');
function mixer(k,v){
  vol[k]=v;$('quiet').hidden=!Object.values(vol).some(Boolean);const i=$('mix').querySelector(`[data-c=${k}]`),S=Lake.state,fail=e=>{console.error(e);toast('This sound could not be played.')};i.value=v*100;i.parentNode.style.setProperty('--v',v*100);
  try{if(v||master){sounds();actx.resume();scape.set(k,v).catch(fail)}}catch(e){fail(e)}
  if(k==='rain')S.rain=v;if(k==='wave')S.wave=.25+v*.75;if(k==='mist')S.mist=v;if(k==='bugs'||k==='wind')S.wind=.3+Math.max(vol.bugs,vol.wind)*.7;
}
$('mix').addEventListener('input',e=>mixer(e.target.dataset.c,e.target.value/100));$('quiet').addEventListener('click',()=>Object.keys(vol).forEach(k=>mixer(k,0)));

/* ---------- little moments ---------- */
const RIDDLES=[['I speak without a mouth and hear without ears. I come alive with wind. What am I?','An echo.'],['The more you take, the more you leave behind. What are they?','Footsteps.'],['What gets wetter the more it dries?','A towel.'],['What has a head and a tail but no body?','A coin.'],['A programmer is told: "Buy a loaf of bread, and if they have eggs, get a dozen." They come home with 12 loaves. Why?','The shop had eggs.'],['What has keys but can\'t open locks?','A keyboard.'],['There are 10 kinds of people in the world. Who are they?','Those who understand binary, and those who don\'t.']];
const TINY=['Drink a full glass of water.','Sit up tall and unclench your jaw.','Step into daylight for one minute.','Send a kind message to someone you appreciate.','Clear three things off your desk.','Smile, even if it feels silly. It works a little.'];
const MOMENTS=[
  ()=>{const [q,a]=RIDDLES[Math.floor(Math.random()*RIDDLES.length)];return{t:'Riddle break',b:q,ui:'<button type="button" class="btn" id="mGo">Reveal</button>',go:()=>{$('mBody').textContent=q+'  '+a;$('mUi').innerHTML=''}}},
  ()=>({t:'One good thing',b:'Write one thing that went well today, however small.',ui:'<input id="mIn" aria-label="Something good" placeholder="e.g. I started early"><button type="button" class="btn" id="mGo">Keep it</button>',go:()=>{const v=$('mIn').value.trim();if(v){win('Noticed something good: '+v);nextMoment()}}}),
  ()=>({t:'20-20-20 eye rest',b:'Look at something about 6 metres away for 20 seconds. Let your eyes go soft.',ui:'<button type="button" class="btn" id="mGo">Start 20 s</button>',go:()=>countdown(20,'Rested your eyes.')}),
  ()=>({t:'Shoulder reset',b:'Roll your shoulders back five times, reach your arms overhead, and breathe out slowly.',ui:'<button type="button" class="btn" id="mGo">Start 30 s</button>',go:()=>countdown(30,'Took a stretch break.')}),
  ()=>{const t=TINY[Math.floor(Math.random()*TINY.length)];return{t:'Tiny challenge',b:t,ui:'<button type="button" class="btn" id="mGo">Done it</button>',go:()=>{win('Tiny challenge: '+t);nextMoment()}}}
];
let mCur=-1,mObj=null,mT=0;
function countdown(sec,msg){clearInterval(mT);let s=sec;$('mUi').innerHTML='';const tick=()=>{$('mBody').textContent=s>0?`${s}…  breathe slowly.`:'';if(s--<=0){clearInterval(mT);win(msg);nextMoment()}};tick();mT=setInterval(tick,1000)}
function nextMoment(){
  clearInterval(mT);let i;do{i=Math.floor(Math.random()*MOMENTS.length)}while(i===mCur&&MOMENTS.length>1);mCur=i;mObj=MOMENTS[i]();
  title('moment',mObj.t);$('mBody').textContent=mObj.b;$('mUi').innerHTML=mObj.ui;
}
$('mUi').addEventListener('click',e=>{if(e.target.id==='mGo'&&mObj)mObj.go()});
$('mUi').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='mIn'&&mObj){e.preventDefault();mObj.go()}});
$('mNext').addEventListener('click',()=>nextMoment());
nextMoment();

/* ---------- thought parking ---------- */
// each one is a lantern on the lake (drawn by scene.js) with an invisible button on it, and a line in the Park a thought box
const lit=new Map(); // id of the thought -> {lamp,b}
$('parkForm').addEventListener('submit',e=>{e.preventDefault();const v=$('parkIn').value.trim();if(!v)return;const from=mid($('parkForm')),d=day();(d.parked||(d.parked=[])).push({id:uid(),t:v});$('parkIn').value='';save();panel('thoughts',false);syncLamps(from);render()});
function letGo(id){const d=day(),x=lit.get(id),next=x&&document.activeElement===x.b;d.parked=(d.parked||[]).filter(p=>p.id!==id);save();render();chime(true);if(next)([...lit.values()].find(y=>!y.b.hidden)?.b||$('dock').querySelector('[data-panel=thoughts]')).focus({preventScroll:true})}
$('parked').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b){letGo(b.dataset.p);$('parkIn').focus()}});
function syncLamps(from){
  if(!Lake.ok)return;const list=day().parked||[];
  for(const [id,x] of lit)if(!list.some(p=>p.id===id)){Lake.letGo(x.lamp);x.b.remove();lit.delete(id)}
  for(const p of list)if(!lit.has(p.id)){
    const b=document.createElement('button'),x={lamp:0,b};let touch=false;lit.set(p.id,x);b.type='button';b.className='lantern';b.setAttribute('aria-label','Parked thought: '+p.t+'. Let it go');b.innerHTML=`<span aria-hidden="true">${esc(p.t)}<small>${matchMedia('(hover:none)').matches?'Tap again':'Click'} to let it go</small></span>`;
    b.onpointerdown=e=>{touch=e.pointerType==='touch'};b.onpointerenter=b.onfocus=()=>Lake.lampHot(x.lamp,true);b.onpointerleave=e=>{if(e.pointerType!=='touch')Lake.lampHot(x.lamp,false)};b.onblur=()=>Lake.lampHot(x.lamp,false);
    b.onclick=()=>{if(touch&&!b.classList.contains('show')){hush();b.classList.add('show');Lake.lampHot(x.lamp,true);return}letGo(p.id)}; // a finger can't hover, so the first tap only shows the words
    b.hidden=true;$('app').append(b);x.lamp=Lake.park(from||null,placeLamps);if(!from)placeLamps();
  }
}
function placeLamps(){for(const {lamp,b} of lit.values()){
  const p=Lake.lampAt(lamp);if(!p)continue;b.hidden=view!=='today'&&view!=='break';b.style.cssText=`left:${p.x}px;top:${p.y}px;width:${Math.max(44,p.h*.92)}px;height:${Math.max(44,p.h*1.12)}px`;
  const w=b.lastChild.offsetWidth/2,edge=16;b.style.setProperty('--shift',Math.max(0,edge+w-p.x)-Math.max(0,p.x+w-innerWidth+edge)+'px')}}
function hush(but){for(const x of lit.values())if(x.b!==but&&x.b.classList.contains('show')){x.b.classList.remove('show');Lake.lampHot(x.lamp,false)}}
addEventListener('pointerdown',e=>hush(e.target.closest('.lantern')));

/* ---------- render ---------- */
function render(){
  $('parked').innerHTML=(day().parked||[]).map(x=>`<li><button type="button" data-p="${esc(x.id)}">${esc(x.t)}<small>Let it go</small></button></li>`).join('');
  syncLamps();syncFlowers();
  const d=day(),fm=focusMin(d),goal=+profile.goal||180;
  $('dayline').textContent=`${fm} of ${goal} min today`;
  renderTasks(d);renderRiver(d);
  const xp=totalXp(),lv=level(xp),next=(lv**2)*60;
  $('pLevel').textContent=lv;$('pXp').textContent=`${next-xp} XP to ${lv+1}`;$('pStreak').textContent=streak();
  const last=[];for(let i=13;i>=0;i--){const k=dayKey(Date.now()-i*864e5);last.push([k,days[k]||blankDay(k)])}
  const wk=last.slice(-7);
  const sum=l=>l.reduce((a,[,x])=>a+focusMin(x),0),w1=sum(wk),w0=sum(last.slice(0,7));
  $('pWeek').textContent=w1>=60?`${Math.floor(w1/60)}h ${w1%60}m`:w1+' min';
  $('pTrend').textContent=!w0?'':`${w1>=w0?`${Math.round((w1/w0-1)*100)}% more than`:`${Math.round((1-w1/w0)*100)}% less than`} the week before.`;
  const max=Math.max(goal*1.15,...last.map(([,x])=>focusMin(x)));
  Lake.bars(last.map(([,x])=>focusMin(x)/max),last.map(([,x])=>focusMin(x)>=goal));goalAt=goal/max;$('goalLine').firstElementChild.textContent=`goal ${goal} min`;{const hi=l=>Math.max(...l.map(([,x])=>focusMin(x)));$('goalLine').classList.toggle('l',hi(last.slice(-3))>goal*.95&&hi(last.slice(0,3))<hi(last.slice(-3)))} // the words go to the end where the columns are lower
  $('days').innerHTML=last.map(([k,x],i)=>{const t=esc(new Date(k+'T12:00').toLocaleDateString([], {weekday:'narrow'}));return `<span title="${esc(k)}: ${focusMin(x)} min">${i===13?`<b>${t}</b>`:t}</span>`}).join('');
  $('daysText').innerHTML=last.map(([k,x])=>`<li>${esc(new Date(k+'T12:00').toLocaleDateString([], {weekday:'long',day:'numeric',month:'long'}))}: ${focusMin(x)} minutes</li>`).join('');placeChart();
  // sleep rows: scale 8pm..noon (16h)
  const wT=minOf(profile.wake),pos=ts=>{const d0=new Date(ts);let m=d0.getHours()*60+d0.getMinutes()-1200;if(m<0)m+=1440;return Math.min(100,Math.max(0,m/960*100))};
  const tgt=((wT-1200+1440)%1440)/960*100;$('sleepGoal').textContent='up by '+profile.wake;
  $('sleepRows').innerHTML=wk.map(([k])=>{
    const prevD=days[dayKey(new Date(k+'T12:00').getTime()-864e5)],cur=days[k],s=prevD&&prevD.sleep,w=cur&&cur.wake;
    const bar=s&&w?`<i style="left:${pos(s)}%;width:${Math.max(2,pos(w)-pos(s))}%"></i>`:'';
    return `<div class="rw"><span>${esc(new Date(k+'T12:00').toLocaleDateString([], {weekday:'short',day:'numeric'}))}</span><div class="track">${bar}<b style="left:${tgt}%"></b></div><span>${w?esc(hm(w)):'–'}</span></div>`}).join('')+
    `<div class="rw"><span></span><div class="axis"><span>8pm</span><span>4am</span><span>noon</span></div><span>woke</span></div>`;
  const all=Object.values(days).flatMap(x=>x.wins).sort((a,b)=>b.at-a.at).slice(0,10);
  renderMore();renderPuzzles();renderScores();
  $('wall').innerHTML=all.length?all.map(w=>`<li>${esc(w.text)}<time>${esc(new Date(w.at).toLocaleDateString([], {weekday:'short',month:'short',day:'numeric'}))}</time></li>`).join(''):'<li class="small">Your first win is one finished task away.</li>';
  paint();
}

/* ---------- views, dock and panels ---------- */
let goalAt=0;
const placeChart=()=>{if(!Lake.ok){$('goalLine').hidden=$('days').hidden=true;return}for(const e of [$('days'),$('goalLine')])e.style.width=Lake.stage()+'px';$('goalLine').style.top=Lake.barY(goalAt)-Lake.hor()+'px'};
function go(v){
  view=v;if(v!=='today')endShow(true);Lake.view(v);
  document.querySelectorAll('.stage').forEach(x=>x.hidden=x.dataset.v!==v);
  document.querySelectorAll('#dock a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  for(const s of panels){s.hidden=!shown[v].includes(s.dataset.p);s.inert=false;s.classList.remove('in','out')} // each page keeps the panels you opened on it
  spread=shown[v].includes('tasks');renderTasks(day());lay();screenOn();
  if(v==='coach'){$('log').scrollTop=1e9;warmCoach()}if(v==='break')getNews();placeLamps();paint();
}
const route=()=>{const v=location.hash.slice(1);go(['today','coach','break','progress'].includes(v)?v:'today')};
addEventListener('hashchange',route);
/* open or close a panel. Its place never changes, and the others stay as they are */
function panel(id,on=!shown[view].includes(id)){
  const l=shown[view],s=box(id);if(on===l.includes(id))return;
  if(on){
    openers[id]=document.activeElement;l.push(id);s.hidden=s.inert=false;s.classList.remove('out');lay();s.querySelector('.parts').scrollTop=0;s.scrollIntoView({block:'nearest'});s.classList.add('in');
    (id==='thoughts'?$('parkIn'):id==='tasks'&&!day().tasks.length?$('taskIn'):s).focus({preventScroll:true});
    if(id==='review')writeReview();if(id==='videos'&&!offered.length)offer();
    if(id==='tasks'){const ul=$('taskList');spread=reduce;ul.classList.add('fast');renderTasks(day());void ul.offsetWidth;ul.classList.remove('fast');if(!reduce)setTimeout(()=>{if(shown[view].includes('tasks')){spread=true;renderTasks(day())}},140)}
  }else{
    l.splice(l.indexOf(id),1);if(s.contains(document.activeElement)&&openers[id]?.isConnected)openers[id].focus({preventScroll:true});
    s.classList.remove('in');if(reduce)s.hidden=true;else{s.inert=true;s.style.setProperty('--h',s.offsetHeight+'px');s.style.setProperty('--mt',getComputedStyle(s).marginTop);s.classList.add('out')}lay();
  }
}
const tidy=()=>[...shown[view]].forEach(id=>panel(id,false));
function lay(){
  const l=shown[view],small=id=>box(id).classList.contains('live')&&(view==='today'||view==='break'); // the small camera picture fits beside the timer
  for(const c of ['L','R'])document.body.classList.toggle('on'+c,l.some(id=>!small(id)&&box(id).parentNode.id==='col'+c));
  for(const b of document.querySelectorAll('[data-panel]')){b.setAttribute('aria-controls','p-'+b.dataset.panel);b.setAttribute('aria-expanded',String(l.includes(b.dataset.panel)))}room();
}
// style.css says how much room the open panels take from the middle of the page, and the lake makes way as well
function room(){const c=getComputedStyle(document.body),px=n=>parseFloat(c.getPropertyValue(n))||0;Lake.room(px('--l'),px('--r'));placeChart()}
// The first time glass and glow are drawn, the graphics card needs a moment. Drawing a copy of two panels unseen at the start keeps the first click smooth
function rehearse(){
  const c=document.createElement('div');c.className='col ghost';c.inert=true;c.setAttribute('aria-hidden','true');for(const id of ['tasks','sounds']){const s=box(id).cloneNode(true);s.hidden=false;c.append(s)}
  [...c.querySelectorAll('.task')].forEach((li,i)=>li.style.cssText=`--y:${i*70}px;--k:1;--z:9;opacity:1`);for(const e of c.querySelectorAll('[id]'))e.removeAttribute('id');
  $('app').append(c);setTimeout(()=>c.remove(),500);
}
for(const s of panels)s.addEventListener('animationend',e=>{if(e.animationName==='leave'&&s.classList.contains('out')){s.classList.remove('out');s.hidden=true}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-panel],[data-close]');if(b)b.dataset.close?panel(b.dataset.close,false):panel(b.dataset.panel)});
// icons grow near the pointer. Only the icon does, and never beyond its own place in the bar
$('dock').addEventListener('pointermove',e=>{if(reduce||e.pointerType==='touch')return;for(const b of $('dock').querySelectorAll('a,button')){const q=b.getBoundingClientRect(),d=Math.abs(e.clientX-q.left-q.width/2);b.style.setProperty('--m',1+.18*Math.max(0,Math.cos(Math.min(1,d/110)*Math.PI/2)))}});
$('dock').addEventListener('pointerleave',()=>$('dock').querySelectorAll('a,button').forEach(b=>b.style.setProperty('--m',1)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){const last=shown[view].at(-1);if(last)panel(last,false);else endShow(true)}}); // Esc closes the panel you opened last
addEventListener('resize',()=>{room();placeLamps()});
/* colours */
function applyLook(n){if(!Lake.SETS[n])n='afterglow';priv.look=n;document.documentElement.dataset.set=n;Lake.set(n);for(const b of $('sets').children){const on=b.dataset.s===n;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}try{localStorage.setItem('steady.look',n)}catch{}}
$('sets').addEventListener('click',e=>{const b=e.target.closest('button');if(b){applyLook(b.dataset.s);save()}});
$('sets').addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const l=[...$('sets').children],b=l[(l.indexOf(e.target)+d+l.length)%l.length];b.focus();b.click()});
try{applyLook(localStorage.getItem('steady.look')||'afterglow')}catch{} // before your data arrives, so that the colours don't jump
setLen(25);route();

/* ---------- drafts survive a reload ---------- */
function snap(){try{localStorage.setItem('steady.draft',JSON.stringify({task:$('taskIn').value,msg:$('chatIn').value}))}catch{}}
$('taskIn').addEventListener('input',snap);$('chatIn').addEventListener('input',snap);
try{const s=JSON.parse(localStorage.getItem('steady.draft')||'{}');if(s.task)$('taskIn').value=s.task;if(s.msg)$('chatIn').value=s.msg}catch{}

/* ---------- start ---------- */
drawChat();
refreshStatus();boot();
setInterval(refreshStatus,60000);
}
