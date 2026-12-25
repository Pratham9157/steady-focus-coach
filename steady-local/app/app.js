import {PUZZLES} from './puzzles.js';
import {GAMES,warmUp} from './games.js';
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

/* ---------- state ---------- */
const DEF={wake:'07:00',sleep:'23:30',goal:180,goals:'',interests:'AI, tech, startups, self-improvement'};
let profile={...DEF}, hasProfile=false;
const days={};
const blankDay=k=>({date:k,tasks:[],sessions:[],wins:[],checks:[]});
const day=(k=dayKey())=>days[k]||(days[k]=blankDay(k));

/* ---------- storage: one JSON file on this PC, through the local server ---------- */
const LOCAL_DEF={coach:'full',model:'',voiceName:'',rWake:true,rWind:true,rBed:true,rStretch:true};
let priv={...LOCAL_DEF};
let puzzles=PUZZLES.map(p=>({...p})),best={}; // your puzzle list, and your best game scores
let loaded=false,saveT=0,saving=false,again=false,seenBadges=null;
const note=t=>$('saveNote').textContent=t;
const stateText=()=>JSON.stringify({app:'steady',v:2,profile,hasProfile,days,settings:priv,badges:seenBadges,puzzles,best,chat:chat.slice(-30)});
function save(){if(!loaded)return;clearTimeout(saveT);saveT=setTimeout(flush,600)}
async function flush(){
  if(saving){again=true;return}
  saving=true;
  try{const r=await fetch('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:stateText()});if(!r.ok)throw 0;note('Saved on this PC. Nothing leaves your computer.')}
  catch(e){note('Could not save. Is the Steady server window still open?')}
  saving=false;if(again){again=false;flush()}
}
const saveDay=()=>save();
async function boot(){
  render();
  try{
    const o=await (await fetch('/api/state')).json();
    if(o&&o.app==='steady'){
      Object.assign(profile,o.profile||{});hasProfile=!!o.hasProfile;
      for(const k of Object.keys(o.days||{}))days[k]={...blankDay(k),...o.days[k]};
      Object.assign(priv,o.settings||{});seenBadges=o.badges||null;if(Array.isArray(o.chat))chat=o.chat;
      if(Array.isArray(o.puzzles))puzzles=o.puzzles;Object.assign(best,o.best||{});
    }
    loaded=true;carry();drawChat();applyLocal();render();
    note('Saved on this PC. Nothing leaves your computer.');
  }catch(e){note('Could not reach the Steady server. Start Steady with start.bat.')}
}
// tomorrow's top 3 from yesterday become today's first tasks, once
function carry(){
  const k=dayKey(),y=days[dayKey(Date.now()-864e5)],d=day(k);
  if(d.carried||!y||!(y.tomorrow||[]).length)return;
  y.tomorrow.forEach(t=>d.tasks.push({id:uid(),t,done:false}));d.carried=true;saveDay(k);render();
  toast('Your top 3 from last night are on today\'s list.');
}
setInterval(()=>{if(loaded)carry()},600000);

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
const CHEERS=['That counts. Seriously.','One more brick in the wall you are building.','Momentum unlocked.','Future you says thanks.','Small win, real progress.','You said you would, and you did.','Proof that you can. Keep it rolling.'];
let toastT;
function toast(msg,ms=3800){const t=$('toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
function win(text,big){
  const d=day();d.wins.unshift({at:Date.now(),text});saveDay();
  toast(text+'  '+CHEERS[Math.floor(Math.random()*CHEERS.length)]);
  confetti(big?160:70);render();
}
const fx=$('fx'),cx=fx.getContext('2d');let parts=[],raf=0;
function confetti(n){
  if(reduce)return;
  fx.width=innerWidth;fx.height=innerHeight;
  const cols=['#f4c27a','#8cc7d8','#f2b5c4','#74b383','#fff4e0'];
  for(let i=0;i<n;i++)parts.push({x:innerWidth/2,y:innerHeight*.35,vx:(Math.random()-.5)*14,vy:Math.random()*-12-4,r:Math.random()*6+4,c:cols[i%5],a:Math.random()*6,life:90+Math.random()*40});
  if(!raf)raf=requestAnimationFrame(tick);
}
function tick(){
  cx.clearRect(0,0,fx.width,fx.height);
  parts=parts.filter(p=>p.life-->0);
  for(const p of parts){p.vy+=.35;p.x+=p.vx;p.y+=p.vy;p.a+=.2;cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.fillStyle=p.c;cx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);cx.restore()}
  raf=parts.length?requestAnimationFrame(tick):0;
}
let actx;
function chime(){try{actx=actx||new AudioContext();[523,659,784].forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,actx.currentTime+i*.15);g.gain.exponentialRampToValueAtTime(.2,actx.currentTime+i*.15+.02);g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+i*.15+.6);o.connect(g).connect(actx.destination);o.start(actx.currentTime+i*.15);o.stop(actx.currentTime+i*.15+.7)})}catch(e){}}

/* ---------- timer ---------- */
let timer=null; // {kind,len(sec),start,task,next}; next = minutes a 2-minute start grows into
let lenMin=25;
try{timer=JSON.parse(localStorage.getItem('steady.timer')||'null')}catch(e){}
const keepTimer=()=>{try{localStorage.setItem('steady.timer',JSON.stringify(timer))}catch(e){}};
function startTimer(kind,min,task,next){
  try{actx=actx||new AudioContext();actx.resume()}catch(e){}
  timer={kind,len:min*60,start:Date.now(),task:task||'',...(next?{next,easy:true}:{})};keepTimer();$('breakState').textContent='';paint();
}
// "Just 2 minutes" ran out and you're still here: carry on into a full session, same start time
function growTimer(){
  timer.len=timer.next*60;delete timer.next;keepTimer();chime();
  const m='Two minutes done. The hard part is over, so keep going. Finish whenever you like; it all counts.';
  toast(m,7000);if(document.hidden)notify('You started',m);paint();
}
function endTimer(completed){
  if(!timer||!loaded)return; // before the saved data loads, a finished session would be overwritten
  const t=timer;timer=null;keepTimer();
  const min=Math.round(Math.min(Date.now()-t.start,t.len*1000)/60000);
  if(min>=1){const d=day(dayKey(t.start));d.sessions.push({start:t.start,min,kind:t.kind,task:t.task});saveDay(dayKey(t.start))}
  if(t.kind==='focus'){
    if(completed){chime();if(document.hidden)notify('Session complete','Nice work. Take a short break, you earned it.');win(`Finished a ${min}-minute focus session${t.task?' on "'+t.task+'"':''}.`,true);nextMoment(true)}
    else if(min>=10)win(`Put in ${min} focused minutes.`);
    else if(t.easy&&min>=2)win(`Got started, and put in ${min} minutes.`);
    else render();
  }else{
    if(GAMES[playing])$('play').close();
    chime();if(document.hidden)notify('Break over','Back to it, refreshed. Pick your next task.');$('breakState').textContent='Break over. Back to it, refreshed.';
    toast('Break over. Pick your next task and start a session.');render();
  }
}
function paint(){
  const goBtn=$('btnGo'),stop=$('btnStop'),inFocus=!!timer&&timer.kind==='focus';
  $('easyRow').hidden=inFocus;
  for(const b of $('games').children)b.disabled=inFocus;
  $('gameNote').textContent=inFocus?'These open on your break. Finish your session first.':timer?'They close when your break ends.':'Opening one starts a 5-minute break, and it closes when the break ends.';
  if(timer){
    const left=Math.max(0,timer.len-(Date.now()-timer.start)/1000);
    $('clock').textContent=pad(Math.floor(left/60))+':'+pad(Math.floor(left%60));
    $('clockMode').textContent=timer.next?'Just 2 minutes':inFocus?'Focus':'Break';
    $('arc').style.strokeDashoffset=String(553*(1-left/timer.len));
    goBtn.textContent='Restart';stop.disabled=false;
    if(timer.kind==='break')$('playTime').textContent=($('breakState').textContent=`Break: ${pad(Math.floor(left/60))}:${pad(Math.floor(left%60))} left`);
    if(left<=0&&loaded)timer.next?growTimer():endTimer(true);
  }else{
    $('clock').textContent=pad(lenMin)+':00';$('clockMode').textContent='Ready';
    $('arc').style.strokeDashoffset='0';goBtn.textContent='Start focus';stop.disabled=true;
  }
}
setInterval(paint,1000);
$('lens').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;lenMin=+b.dataset.m;for(const x of $('lens').children)x.setAttribute('aria-pressed',String(x===b));paint()});
$('btnGo').addEventListener('click',()=>{if(timer&&timer.kind==='focus')endTimer(false);startTimer('focus',lenMin,$('curTask').value)});
$('btnStop').addEventListener('click',()=>endTimer(false));
$('btnTwo').addEventListener('click',()=>{startTimer('focus',2,$('curTask').value,lenMin);toast('Just two minutes. Do the smallest first step.')});

/* ---------- wake / sleep ---------- */
$('btnWake').addEventListener('click',()=>{
  const d=day();if(d.wake){toast('Already logged your wake-up at '+hm(d.wake)+'.');return}
  d.wake=Date.now();saveDay();
  if(wakeOk(d))win(`Up at ${hm(d.wake)}, on target.`);else{toast(`Morning. Up at ${hm(d.wake)}; target was ${profile.wake}. Start with one small task.`);render()}
});
$('btnSleep').addEventListener('click',()=>{
  const d=day();d.sleep=Date.now();saveDay();
  if(sleepOk(d))win(`In bed by ${hm(d.sleep)}. That's how tomorrow gets better.`);
  else{toast(`Logged ${hm(d.sleep)}. Phone away now; tomorrow you'll thank yourself.`);render()}
});

/* ---------- tasks ---------- */
const STARTERS=['Plan tomorrow in 5 minutes','30 min on my main course','Solve 2 practice problems','Read 10 pages','Tidy my desk','Go for a 15 min walk'];
function addTask(t){t=t.trim();if(!t)return;day().tasks.push({id:uid(),t,done:false});saveDay();render()}
$('addForm').addEventListener('submit',e=>{e.preventDefault();addTask($('taskIn').value);$('taskIn').value='';snap()});
$('starters').innerHTML=STARTERS.map(s=>`<button type="button">${esc(s)}</button>`).join('');
$('starters').addEventListener('click',e=>{const b=e.target.closest('button');if(b)addTask(b.textContent)});
$('taskList').addEventListener('change',e=>{
  const li=e.target.closest('li');if(!li)return;
  const t=day().tasks.find(x=>x.id===li.dataset.id);if(!t)return;
  t.done=e.target.checked;t.doneAt=t.done?Date.now():null;saveDay();
  if(t.done){const left=day().tasks.filter(x=>!x.done).length;win(`Done: ${t.t}.`+(left?'':' Every task for today is finished!'),!left)}else render();
});
$('taskList').addEventListener('click',e=>{
  const b=e.target.closest('button[data-del]');if(!b)return;
  const d=day();d.tasks=d.tasks.filter(x=>x.id!==b.dataset.del);saveDay();render();
});

/* ---------- focus watch: MediaPipe face + phone detection on this PC ---------- */
let stream=null,video=null,watcher=null,watcherP=null,loopT=0;
const pres=d=>{const p=d.presence||(d.presence={});for(const k of ['focused','looking','phone','drowsy','away','talk'])p[k]=p[k]||0;return p};
let sig={face:false,facing:false,eyes:true,phone:false,person:false},lastFace=0,lastPerson=0,lastPhone=0,closedSince=0,
  epi={st:'focused',since:Date.now(),nudged:false},win5={},secs=0,tickN=0,lastSec=0;
const LOCAL_TXT={focused:'Facing your work',looking:'Looking away from your work',phone:'Phone spotted',drowsy:'Eyes closing. Sleepy?',away:'Away from your desk'};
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
    const live=document.createElement('span');live.className='live';live.textContent='Live';
    const box=document.createElement('i');box.className='face';box.id='faceBox';
    $('vidBox').replaceChildren(video,box,live);
    await video.play();
    $('btnCam').textContent='Turn camera off';
    lastFace=lastPerson=Date.now();
    $('camStatus').textContent='Loading the on-device vision models…';
    const ok=await loadWatcher();
    if(!ok){$('camStatus').textContent='Vision models could not load. Run setup.bat once, then restart Steady.';return}
    $('camStatus').textContent='Watching on this PC.';
    loop();
  }catch(e){
    stream=null;
    $('camStatus').textContent=e&&e.name==='NotFoundError'?'No camera found on this PC.':e&&e.name==='NotAllowedError'?'Camera permission was refused. Allow it in the address bar, then try again.':'Camera is unavailable. Everything else still works.';
  }
});
function stopCam(){
  clearTimeout(loopT);
  stream&&stream.getTracks().forEach(t=>t.stop());stream=null;video=null;
  $('vidBox').replaceChildren(Object.assign(document.createElement('span'),{textContent:'Camera off.'}));
  $('btnCam').textContent='Turn camera on';$('camStatus').textContent='Camera off';
  document.querySelectorAll('#signals span').forEach(s=>s.className='');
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
        const b=$('faceBox');if(b)Object.assign(b.style,{display:'block',left:(1-f.box.x-f.box.w)*100+'%',top:f.box.y*100+'%',width:f.box.w*100+'%',height:f.box.h*100+'%'});
      }else{sig.facing=false;sig.eyes=true;closedSince=0;const b=$('faceBox');if(b)b.style.display='none'}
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
  const chips={face:sig.face,gaze:sig.facing,eyes:sig.face&&sig.eyes,phone:now-lastPhone<3000};
  document.querySelectorAll('#signals span').forEach(s=>{const v=chips[s.dataset.s];s.className=s.dataset.s==='phone'?(v?'warn':''):(v?'on':'')});
  if(st!==epi.st){if(st==='focused'&&epi.nudged)toast('Welcome back. Keep going.');epi={st,since:now,nudged:false}}
  const inFocus=timer&&timer.kind==='focus';
  $('camStatus').textContent=LOCAL_TXT[st]+(inFocus?'':' (counted during focus sessions)');
  if(!inFocus)return;
  const d=day(),p=pres(d);p[st]++;win5[st]=(win5[st]||0)+1;secs++;
  const after=+$('nudgeAfter').value*1000*(st==='away'?2.5:st==='phone'?.5:1);
  if(st!=='focused'&&!epi.nudged&&now-epi.since>after){
    epi.nudged=true;const m=NUDGE[st][Math.floor(Math.random()*NUDGE[st].length)];
    toast(m,6000);chime();if(document.hidden)notify('Steady',m);
    d.checks.push({at:now,state:st==='looking'?'distracted':st});
  }
  if(secs%300===0){const top=Object.entries(win5).sort((a,b)=>b[1]-a[1])[0][0];d.checks.push({at:now,state:top==='looking'?'distracted':top});win5={}}
  if(secs%60===0){saveDay();render()}
}

/* ---------- on-device sound check: levels only, nothing recorded ---------- */
let mic=null,an=null,loud=0,talkN=0,noisyTold=false;
$('btnMicLocal').addEventListener('click',async()=>{
  if(mic){mic.getTracks().forEach(t=>t.stop());mic=null;an=null;$('btnMicLocal').textContent='Sound check on';$('micStatus').textContent='Sound check off';$('noise').style.width='0';return}
  try{
    mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false}});
    actx=actx||new AudioContext();actx.resume();
    an=actx.createAnalyser();an.fftSize=2048;actx.createMediaStreamSource(mic).connect(an);
    $('btnMicLocal').textContent='Sound check off';$('micStatus').textContent='Listening for noise levels on this device';
  }catch(e){mic=null;$('micStatus').textContent=e&&e.name==='NotFoundError'?'No microphone found.':'Microphone is unavailable here.'}
});
setInterval(()=>{
  if(!an)return;
  const td=new Float32Array(an.fftSize);an.getFloatTimeDomainData(td);
  let rms=0;for(const v of td)rms+=v*v;rms=Math.sqrt(rms/td.length);
  const dbv=20*Math.log10(rms+1e-8);
  const fd=new Float32Array(an.frequencyBinCount);an.getFloatFrequencyData(fd);
  const hz=actx.sampleRate/an.fftSize;let vb=0,all=0;
  fd.forEach((v,i)=>{const p=10**(v/10);all+=p;if(i*hz>300&&i*hz<3400)vb+=p});
  const talking=dbv>-42&&vb/all>.65;talkN=talking?talkN+1:0;
  loud=dbv>-30?loud+1:0;
  $('noise').style.width=Math.max(0,Math.min(100,(dbv+70)*1.6))+'%';
  $('micStatus').textContent=talkN>=4?'Sounds like talking nearby':dbv>-30?'It\'s noisy around you':dbv>-48?'Some background sound':'Nice and quiet';
  if(timer&&timer.kind==='focus'){
    if(talkN>=4)pres(day()).talk+=.5;
    if(loud>=60&&!noisyTold){noisyTold=true;toast('It\'s loud around you. Try headphones, or Soft noise from the Sound menu.',6000)}
  }else noisyTold=false;
},500);

/* ---------- coach: an AI model on this PC, through Ollama ---------- */
let chat=[],speakOn=false,status={},coachReady=false;
function context(){
  const t=day(),ks=Object.keys(days).sort().slice(-7);
  const full=priv.coach==='full',hbs=profile.habits||[];
  const lines=ks.map(k=>{const d=days[k],p=d.presence;return `${k}: focus ${focusMin(d)}m, tasks ${tasksDone(d)}/${d.tasks.length}, habits ${hbs.filter(h=>d.hb&&d.hb[h.id]).length}/${hbs.length}, woke ${d.wake?hm(d.wake):'not logged'}, slept ${d.sleep?hm(d.sleep):'not logged'}, mood ${d.mood||'-'}/5, energy ${d.energy||'-'}/5`+(p?`, during focus: facing work ${Math.round(p.focused/60)}m, looking away ${Math.round((p.looking||0)/60)}m, on phone ${Math.round((p.phone||0)/60)}m, sleepy ${Math.round((p.drowsy||0)/60)}m, away ${Math.round((p.away||0)/60)}m`:'')+(full&&d.note?`, note: "${d.note}"`:'')});
  return `Now: ${new Date().toLocaleString()}
Targets: wake ${profile.wake}, bed ${profile.sleep}, focus goal ${profile.goal} min/day.`+(full?` Goals: ${profile.goals||'not set'}. Habits: ${hbs.map(h=>h.n).join(', ')||'none'}.`:'')+`
Streak ${streak()} days, level ${level(totalXp())}.
Today's tasks: `+(full?(t.tasks.map(x=>(x.done?'[x] ':'[ ] ')+x.t).join('; ')||'none'):`${tasksDone(t)} of ${t.tasks.length} done (names kept private)`)+`.
Timer: ${timer?timer.kind+' session running':'idle'}.
Last 7 days:
${lines.join('\n')||'no history yet'}`;
}
const COACH=`You are Steady, a personal focus and life coach inside a productivity app. The user is a learner trying to stop wasting days, fix a late sleep schedule, and stay consistent. Be warm, direct and brief (under 120 words unless asked for a plan). Use their data below; notice patterns; celebrate real wins specifically; never shame. Give one concrete next action. Plain text, no markdown, no headings.
To add tasks to the user's list for today, write each one on its own line starting exactly with "ADD TASK:" (for example "ADD TASK: Revise chapter 4 for 45 minutes"). Only add tasks when the user asks you to plan or agrees to it.
When planning a day: do not ask questions, just plan from their data. Add 3 to 5 tasks. Each task is under 10 words, concrete and finishable in one 25 to 90 minute focus session (for example "ADD TASK: Solve 3 DSA array problems"). Do not put clock times or wake-up or sleep in tasks; Steady tracks those. Build on their goals and any unfinished tasks. Keep the message before the tasks to two sentences.`;
const visible=t=>String(t).replace(/^\s*ADD TASK:.*$/gim,'').replace(/\n{3,}/g,'\n\n').trim();
function bubble(role,text){const b=document.createElement('div');b.className='msg '+(role==='user'?'u':'a');b.textContent=text;$('log').append(b);$('log').scrollTop=1e9;return b}
function drawChat(){$('log').replaceChildren();if(!chat.length)bubble('assistant','Hi, I\'m your coach, and I live on this PC. Tell me what you want to get done today, or tap "Plan my day".');chat.forEach(m=>bubble(m.role,m.role==='assistant'?visible(m.content):m.content))}
async function llm(messages,onText,opts={}){
  const model=priv.model&&(status.models||[]).includes(priv.model)?priv.model:(status.models||[])[0];
  if(!model)throw new Error('nomodel');
  const r=await fetch('/ollama/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,messages,stream:true,keep_alive:'15m',options:{temperature:opts.temperature??.7,num_ctx:4096},...(opts.format?{format:opts.format}:{})})});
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
  if(/review/i.test(q))return `Today: ${fm} of ${goal} focused minutes, ${tasksDone(d)} of ${d.tasks.length} tasks done${d.presence&&d.presence.phone?', and about '+Math.round(d.presence.phone/60)+' minutes on your phone during sessions':''}. ${fm>=goal?'You hit your goal. That\'s a real win.':'Every minute counts; tomorrow, start your first session within 30 minutes of waking.'} Write tomorrow's top 3 in "Close the day" before bed.`;
  if(/plan/i.test(q)){
    const picks=open.length?open.slice(0,3).map(t=>t.t):['Spend 25 minutes on your most important course or project','Review yesterday\'s notes for 15 minutes','Plan tomorrow\'s top 3 before bed'];
    if(!open.length)picks.forEach(t=>d.tasks.push({id:uid(),t,done:false}));saveDay();render();
    return `Here's a simple plan for today:\n1. ${picks[0]}\n2. ${picks[1]||'A 25-minute review block'}\n3. ${picks[2]||'Plan tomorrow\'s top 3'}\n\nStart with number 1 now: pick it under "Working on" and press Start focus. ${open.length?'':'I added these to your list.'}`;
  }
  if(/start|procrast|stuck|can't/i.test(q))return `Try the 2-minute rule: open ${open[0]?'"'+open[0].t+'"':'your most important task'} and do only the first tiny step, like opening the file or writing one line. Set a 25-minute session and give yourself permission to stop after 2 minutes. You usually won't.`;
  if(/celebrat|win|finish/i.test(q))return `That's worth celebrating. You did the thing, and that's how momentum is built. Take a 5-minute break, then pick the next small task while you're still warm.`;
  return `I'm the built-in offline coach. I can plan your day, help you get started, review your day or fix your sleep: tap one of the buttons. For full conversations, set up the local AI model (see the note above).`;
}
async function ask(q){
  q=q.trim();if(!q||priv.coach==='off')return;
  chat.push({role:'user',content:q});bubble('user',q);save();
  const out=bubble('assistant','Thinking…');$('btnSend').disabled=true;
  if(!coachReady){const a=offlineReply(q);out.textContent=a;chat.push({role:'assistant',content:a});save();speak(a);$('btnSend').disabled=false;return}
  try{
    const text=await llm([{role:'system',content:COACH+'\n\nUser data:\n'+context()},...chat.slice(-12)],t=>{out.textContent=visible(t)||'Thinking…';$('log').scrollTop=1e9});
    const adds=[...text.matchAll(/^\s*ADD TASK:\s*(.+)$/gim)].map(m=>m[1].trim()).filter(Boolean).slice(0,8);
    adds.forEach(t=>day().tasks.push({id:uid(),t:t.slice(0,140),done:false}));
    let shown=visible(text);
    if(adds.length){shown+=(shown?'\n\n':'')+'Added to today: '+adds.join('; ');saveDay();render()}
    out.textContent=shown;chat.push({role:'assistant',content:text});save();speak(shown);
  }catch(e){out.textContent=e.message==='nomodel'?'No AI model is installed yet. See the note above.':'I couldn\'t reach the local AI. Make sure Ollama is running (it starts from the Start menu).';chat.pop()}
  $('btnSend').disabled=false;
}
$('chatForm').addEventListener('submit',e=>{e.preventDefault();const q=$('chatIn').value;$('chatIn').value='';snap();ask(q)});
$('chatIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('chatForm').requestSubmit()}});
document.querySelector('.quick').addEventListener('click',e=>{const b=e.target.closest('button[data-q]');if(b){location.hash='coach';ask(b.dataset.q)}});
// read aloud with Windows' own voices (local only, never online voices)
const localVoices=()=>(window.speechSynthesis?speechSynthesis.getVoices():[]).filter(v=>v.localService);
$('speakOn').addEventListener('change',e=>{speakOn=e.target.checked;if(!speakOn&&window.speechSynthesis)speechSynthesis.cancel()});
function speak(t){
  if(!speakOn||!t||!window.speechSynthesis)return;
  const vs=localVoices(),v=vs.find(x=>x.name===priv.voiceName)||vs.find(x=>/^en/i.test(x.lang));if(!v)return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(t).slice(0,1500));u.voice=v;u.rate=1;speechSynthesis.speak(u);
}
// speak to the coach: recorded and transcribed by Whisper on this PC
let rec=null;
$('btnMic').addEventListener('click',async()=>{
  const b=$('btnMic');
  if(rec){const r=rec;rec=null;b.setAttribute('aria-pressed','false');b.textContent='…';b.disabled=true;$('micNote').textContent='Turning your voice into text on this PC…';
    try{const text=await r.stop();if(text){$('chatIn').value=($('chatIn').value+' '+text).trim();snap();$('chatIn').focus()}$('micNote').textContent=text?'Done. Edit it if you like, then Send.':'I didn\'t catch anything. Try again a little closer to the mic.'}
    catch(e){$('micNote').textContent='Voice typing failed: '+(e.message||e)}
    b.textContent='Speak';b.disabled=false;return}
  try{
    const V=await import('./voice.js');
    rec=await V.startRecording(60000);b.setAttribute('aria-pressed','true');b.textContent='Stop';$('micNote').textContent='Listening… press Stop when you\'re done (up to 1 minute). Audio stays in memory and is never saved.';
    V.warmUp().catch(()=>{});
  }catch(e){rec=null;$('micNote').textContent=e&&e.name==='NotAllowedError'?'Microphone permission was refused.':'Microphone is unavailable.'}
});

/* ---------- break ---------- */
const CATS=[
 {h:'Tech and AI, explained well',l:[
  ['3Blue1Brown','Visual intuition for neural nets and maths','https://www.youtube.com/@3blue1brown'],
  ['Andrej Karpathy','Build GPT from scratch, LLMs for everyone','https://www.youtube.com/@AndrejKarpathy'],
  ['Two Minute Papers','The latest AI research in short bites','https://www.youtube.com/@TwoMinutePapers'],
  ['Fireship','Fast, fun dev and tech news','https://www.youtube.com/@Fireship']]},
 {h:'Podcasts that build character',l:[
  ['Huberman Lab','Sleep, focus and habits, backed by science','https://www.youtube.com/@hubermanlab'],
  ['Lex Fridman Podcast','Long talks with scientists and builders','https://www.youtube.com/@lexfridman'],
  ['Dwarkesh Podcast','Deep interviews on AI and history','https://www.youtube.com/@DwarkeshPatel'],
  ['The Knowledge Project','Mental models and decision-making','https://fs.blog/knowledge-project-podcast/']]},
 {h:'Ideas that widen your view',l:[
  ['Veritasium','Science stories that surprise you','https://www.youtube.com/@veritasium'],
  ['Kurzgesagt','Big questions in beautiful animation','https://www.youtube.com/@kurzgesagt'],
  ['Talks on discipline and habits','A search for short talks','https://www.youtube.com/results?search_query=ted+talk+discipline+habits'],
  ['Stoicism in 10 minutes','A search for short explainers','https://www.youtube.com/results?search_query=stoicism+explained+10+minutes']]},
 {h:'Screen-free resets',l:[
  ['Breathe with me','Box breathing, right here: tap the button above','#break'],
  ['10-minute walk, no phone','Daylight resets your body clock','#break'],
  ['Drink water and stretch','Neck, shoulders, wrists, hips','#break'],
  ['Write tomorrow\'s top 3','The best defence against a wasted morning','#today']]}
];
$('cats').innerHTML=CATS.map(c=>`<div class="cat"><h3>${esc(c.h)}</h3><ul>${c.l.map(([t,s,u])=>`<li><a href="${esc(u)}"${u.startsWith('http')?' target="_blank" rel="noopener"':''}>${esc(t)}<small>${esc(s)}</small></a></li>`).join('')}</ul></div>`).join('');
function startBreak(min){
  const already=timer&&timer.kind==='break';
  if(timer&&!already)endTimer(false);
  startTimer('break',min);
  const p=already?curPuzzle():nextPuzzle(); // changing the length of a break keeps its puzzle
  renderPuzzles();toast('Break started. Steady will call you back.'+(p?' Puzzle for this break: '+p.name+'.':''));
}
document.querySelectorAll('[data-b]').forEach(b=>b.addEventListener('click',()=>startBreak(+b.dataset.b)));

/* ---------- break puzzles: one from your list each break, never the same one twice in a day ---------- */
// day().puz lists what was given today, newest last: {id,url,at,done}
const web=u=>/^https?:\/\//i.test(u||'')?u:'';
const curPuzzle=()=>{const l=(day().puz||[]).slice(-1)[0];return l&&puzzles.find(p=>p.id===l.id)};
function givePuzzle(p){
  const d=day(),was=(d.puz||[]).find(x=>x.id===p.id);
  d.puz=[...(d.puz||[]).filter(x=>x.id!==p.id),was||{id:p.id,url:p.url||'',at:Date.now(),done:false}];saveDay();return p;
}
function nextPuzzle(){
  const had=day().puz||[],left=puzzles.filter(p=>p.on!==false&&!had.some(x=>x.id===p.id));
  // the same site can be listed twice (daily and unlimited): offer the first, and the other only when nothing else is left
  const fresh=left.filter(p=>!p.url||(!had.some(x=>x.url===p.url)&&left.find(x=>x.url===p.url)===p)),pool=fresh.length?fresh:left;
  return pool.length?givePuzzle(pool[Math.floor(Math.random()*pool.length)]):null;
}
function renderPuzzles(){
  const had=day().puz||[],p=curPuzzle(),on=puzzles.filter(x=>x.on!==false),left=on.filter(x=>!had.some(h=>h.id===x.id)).length;
  const done=p&&had[had.length-1].done,more=left?`<button type="button" data-pz="next">${p?'Another one':'Give me one now'}</button>`:'';
  $('pzCard').innerHTML=p?`<p class="small">Puzzle for your break</p><h3>${esc(p.name)}</h3><p>${esc(p.desc||'Your puzzle for this break.')}</p><div class="act">${web(p.url)?`<a class="btn pri" data-pz="open" href="${esc(web(p.url))}" target="_blank" rel="noopener">Open puzzle</a>`:''}<button type="button" data-pz="done" aria-pressed="${!!done}">${done?'Solved ✓':'I solved it'}</button>${more}</div><p class="small">${left?`${left} more for today's breaks.`:'That was the last one for today. They all come back tomorrow.'}</p>`
    :`<h3>A puzzle for your break</h3><p>${!on.length?'No puzzles are ticked. Open "My puzzles" below to add or tick some.':left?'Start a break and Steady picks one from your list.':'You\'ve been through every puzzle for today. They all come back tomorrow.'}</p><div class="act">${more}</div>`;
  $('pzCount').textContent=`${on.length} of ${puzzles.length} in rotation, ${had.filter(x=>x.done).length} solved today`;
  $('pzRestore').hidden=PUZZLES.every(x=>puzzles.some(y=>y.id===x.id));
  const keep=document.activeElement&&document.activeElement.closest('#pzList li'),keepId=keep&&document.activeElement.type==='checkbox'?keep.dataset.id:'';
  $('pzList').innerHTML=puzzles.map(x=>{const h=had.find(y=>y.id===x.id);
    return `<li data-id="${esc(x.id)}" class="${x.on===false?'off':''}"><input type="checkbox" aria-label="In rotation: ${esc(x.name)}" ${x.on===false?'':'checked'}><span>${web(x.url)?`<a href="${esc(web(x.url))}" target="_blank" rel="noopener">${esc(x.name)}</a>`:`<b>${esc(x.name)}</b>`}<small>${esc(x.desc||'')}</small></span>${h?`<em>${h.done?'Solved today':'Seen today'}</em>`:''}<button type="button" data-rm="1" aria-label="Remove ${esc(x.name)}">✕</button></li>`}).join('')||'<li class="small">Your list is empty. Add a puzzle above.</li>';
  if(keepId)[...$('pzList').children].find(li=>li.dataset.id===keepId)?.querySelector('input').focus();
}
$('pzCard').addEventListener('click',e=>{
  const b=e.target.closest('button[data-pz]');if(!b)return;
  if(b.dataset.pz==='next'){nextPuzzle();renderPuzzles();return}
  const l=day().puz.slice(-1)[0];l.done=!l.done;saveDay();
  if(l.done)win(`Solved ${curPuzzle().name}.`);else renderPuzzles();
});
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
    try{const u=new URL(url);if(!web(u.href)||!u.hostname.includes('.'))throw 0;url=u.href}catch(x){msg('That link doesn\'t look right. It should be something like https://example.com');return}
  }
  puzzles.unshift({id:uid(),name,url,desc:$('pzDesc').value.trim()});save();renderPuzzles();e.target.reset();msg(`Added ${name}. It can come up from your next break.`);$('pzName').focus();
});
$('pzRestore').addEventListener('click',()=>{const back=PUZZLES.filter(x=>!puzzles.some(y=>y.id===x.id));puzzles.push(...back.map(p=>({...p})));save();renderPuzzles();$('pzMsg').textContent=`Brought back ${back.length} ${back.length===1?'puzzle':'puzzles'}.`});

/* ---------- warm-up and break games (games.js) ---------- */
let playing='',stopPlay=null; // 'warm' or a key of GAMES
const say=t=>$('playMsg').textContent=t;
function haltPlay(){if(stopPlay)stopPlay();stopPlay=null}
function renderScores(){for(const b of $('games').children){const k=b.dataset.game;b.querySelector('small').textContent=best[k]?'Best: '+GAMES[k].text(best[k]):'No score yet'}}
function openPlay(kind,title){
  haltPlay();playing=kind;$('playTitle').textContent=title;
  const warm=kind==='warm';$('playProg').hidden=!warm;$('playTime').hidden=warm;
  $('playMain').textContent=warm?'Skip to focus':'Play again';$('playMain').hidden=!warm;
  if(!$('play').open)$('play').showModal();
}
function runGame(kind){
  const g=GAMES[kind];openPlay(kind,g.title);
  stopPlay=g.start($('stage'),{say,done:r=>{
    const old=best[kind],isBest=!old||g.better(r,old);
    if(isBest){best[kind]=r;save();renderScores()}
    say(`${g.text(r)}. ${!old?'That\'s your first score to beat.':isBest?'A new best!':'Your best is '+g.text(old)+'.'}`);
    $('playMain').hidden=false;$('playMain').focus();
  }});
}
function focusNow(msg){$('play').close();if(timer&&timer.kind==='focus')endTimer(false);startTimer('focus',lenMin,$('curTask').value);toast(msg)}
$('btnWarm').addEventListener('click',()=>{
  openPlay('warm','Warm up');$('stage').focus();
  stopPlay=warmUp($('stage'),{say,progress:f=>$('playProg').firstElementChild.style.width=f*100+'%',
    done:r=>focusNow(`Warmed up: ${r.hits} of ${r.golds} gold circles${r.slips?`, ${r.slips} ${r.slips===1?'slip':'slips'}`:''}. Your ${lenMin} minutes start now.`)});
});
$('games').addEventListener('click',e=>{const b=e.target.closest('button[data-game]');if(!b)return;if(!timer)startBreak(5);runGame(b.dataset.game)});
$('playMain').addEventListener('click',()=>playing==='warm'?focusNow(`Your ${lenMin} minutes start now.`):runGame(playing));
$('playClose').addEventListener('click',()=>$('play').close());
$('play').addEventListener('close',()=>{if(!$('play').open){haltPlay();playing='';$('stage').replaceChildren()}}); // also runs on Esc
let breathT=0;
$('btnBreathe').addEventListener('click',()=>{
  if(breathT){clearInterval(breathT);breathT=0;$('btext').textContent='Ready';$('bball').style.transform='scale(.55)';$('btnBreathe').textContent='Breathe with me';return}
  const steps=[['Breathe in',1],['Hold',1],['Breathe out',.55],['Hold',.55]];let i=0;
  const go=()=>{const [t,s]=steps[i++%4];$('btext').textContent=t;$('bball').style.transform=`scale(${s})`};
  go();breathT=setInterval(go,4000);$('btnBreathe').textContent='Stop breathing';
});
$('btnFresh').addEventListener('click',async()=>{
  const list=$('freshList');$('btnFresh').disabled=true;
  const yt=q=>'https://www.youtube.com/results?search_query='+encodeURIComponent(q);
  const show=items=>list.innerHTML=items.map(it=>`<li><a href="${esc(yt(it.query))}" target="_blank" rel="noopener">${esc(it.topic)}</a><time>${esc(it.why||'')}</time></li>`).join('');
  if(!coachReady){
    const pool=(profile.interests||DEF.interests).split(',').map(s=>s.trim()).filter(Boolean);
    show(pool.slice(0,4).map(t=>({topic:t+': a '+$('freshLen').value+'-minute explainer',query:t+' explained '+($('freshLen').value>30?'podcast':'in 10 minutes'),why:'From your interests'})));
    $('btnFresh').disabled=false;return;
  }
  list.innerHTML='<li>Thinking of ideas…</li>';
  try{
    const txt=await llm([{role:'user',content:`Suggest exactly 4 different things to watch or listen to on a break of about ${$('freshLen').value} minutes, for someone interested in: ${profile.interests}. Mix tech or AI learning with character, mindset or wellbeing. Reply with JSON only: {"items":[{"topic":"short title","query":"a YouTube search query","why":"one short line"}, ... 4 items]}`}],null,{format:'json',temperature:.8});
    let items=[];try{items=JSON.parse(txt).items||[]}catch(e){}
    items=items.filter(x=>x&&x.topic&&x.query).slice(0,5);
    if(items.length)show(items);else list.innerHTML='<li>No ideas this time. Try again, or use the lists above.</li>';
  }catch(e){list.innerHTML='<li>The local AI isn\'t reachable right now. The lists above are always there.</li>'}
  $('btnFresh').disabled=false;
});

/* ---------- weekly review ---------- */
$('btnWeek').addEventListener('click',async()=>{
  const r=$('review');r.hidden=false;
  if(!coachReady){r.textContent=offlineReply('review my week');return}
  r.textContent='Writing…';
  try{r.textContent=visible(await llm([{role:'system',content:COACH+'\n\nUser data:\n'+context()},{role:'user',content:'Write my weekly review: 3 real wins (specific), the biggest time leak you see, my sleep pattern in one line, and 3 commitments for next week. Under 180 words. Do not add tasks.'}],t=>r.textContent=visible(t)))}
  catch(e){r.textContent='Could not write the review right now.'}
});

/* ---------- settings ---------- */
const REM=['rWake','rWind','rBed','rStretch'];
function fillVoices(){
  const vs=localVoices(),sel=$('pVoiceName');
  sel.innerHTML=vs.length?vs.map(v=>`<option value="${esc(v.name)}">${esc(v.name.replace(/^Microsoft /,'').replace(/ - .*$/,''))} (${esc(v.lang)})</option>`).join(''):'<option value="">No local voices found</option>';
  if(priv.voiceName&&vs.some(v=>v.name===priv.voiceName))sel.value=priv.voiceName;
}
if(window.speechSynthesis)speechSynthesis.onvoiceschanged=fillVoices;
function statusHtml(){
  const s=status,ok=b=>b?'<b class="ok">ready</b>':'<b class="no">not set up</b>';
  return `<p>Camera AI (MediaPipe face and phone detection): ${ok(s.vision)}</p>
<p>Voice typing (Whisper speech-to-text): ${ok(s.voice)}</p>
<p>AI coach (Ollama): ${s.ollama?(s.models&&s.models.length?'<b class="ok">ready</b>, '+esc(s.models.length)+' model'+(s.models.length>1?'s':''):'<b class="no">running, but no model yet</b>. Run <code>ollama pull llama3.2:3b</code>'):'<b class="no">not running</b>. Using the built-in offline coach.'}</p>
<p>Read-aloud: Windows voices on this PC only.</p>
<p>The app can only talk to this PC: outside connections are blocked.</p>`;
}
const openSet=()=>{$('fWake').value=profile.wake;$('fSleep').value=profile.sleep;$('fGoal').value=profile.goal;$('fGoals').value=profile.goals;$('fInt').value=profile.interests;
  REM.forEach(k=>$(k).checked=priv[k]!==false);
  $('pCoach').value=priv.coach;
  const ms=status.models||[];$('pModel').innerHTML=ms.length?ms.map(m=>`<option>${esc(m)}</option>`).join(''):'<option value="">No local AI model installed</option>';
  if(ms.includes(priv.model))$('pModel').value=priv.model;
  fillVoices();
  $('localStatus').innerHTML=statusHtml();$('dataPath').textContent=status.dataFile?'Your data file: '+status.dataFile+'. A backup is kept automatically for each of the last 14 days.':'';
  $('dataMsg').textContent='';$('restoreBox').hidden=true;$('dlg').showModal()};
$('btnSettings').addEventListener('click',openSet);$('btnSetup').addEventListener('click',openSet);
$('setCancel').addEventListener('click',()=>$('dlg').close());
$('setForm').addEventListener('submit',()=>{
  profile={...profile,wake:$('fWake').value||DEF.wake,sleep:$('fSleep').value||DEF.sleep,goal:Math.max(15,+$('fGoal').value||DEF.goal),goals:$('fGoals').value.trim(),interests:$('fInt').value.trim()||DEF.interests};
  hasProfile=true;
  REM.forEach(k=>priv[k]=$(k).checked);
  priv.coach=$('pCoach').value;priv.model=$('pModel').value;priv.voiceName=$('pVoiceName').value;
  if(REM.some(k=>priv[k])&&window.Notification&&Notification.permission==='default')Notification.requestPermission();
  save();applyLocal();render();toast('Settings saved.');
});
$('btnBackup').addEventListener('click',()=>{
  const txt=stateText();
  navigator.clipboard.writeText(txt).then(()=>$('dataMsg').textContent='Backup copied. Paste it somewhere safe.',()=>{$('restoreBox').hidden=false;$('restoreIn').value=txt;$('restoreIn').select();$('dataMsg').textContent='Copy the text above and keep it somewhere safe.'});
});
$('btnRestoreOpen').addEventListener('click',()=>{$('restoreBox').hidden=false;$('restoreIn').value='';$('restoreIn').focus()});
$('btnRestore').addEventListener('click',()=>{
  try{const o=JSON.parse($('restoreIn').value);if(o.app!=='steady'||!o.days)throw 0;
    Object.assign(profile,o.profile||{});hasProfile=true;
    for(const k of Object.keys(o.days))if(/^\d{4}-\d\d-\d\d$/.test(k))days[k]={...blankDay(k),...o.days[k]};
    if(o.settings)Object.assign(priv,o.settings);
    if(Array.isArray(o.puzzles))puzzles=o.puzzles;if(o.best)best=o.best;
    save();render();$('dataMsg').textContent='Backup restored.';
  }catch(e){$('dataMsg').textContent='That doesn\'t look like a Steady backup.'}
});
let wipeArm=0;
$('btnWipe').addEventListener('click',async()=>{
  if(Date.now()-wipeArm>5000){wipeArm=Date.now();$('btnWipe').textContent='Tap again to delete everything';setTimeout(()=>$('btnWipe').textContent='Delete all my data',5000);return}
  wipeArm=0;$('btnWipe').textContent='Delete all my data';
  clearTimeout(saveT);
  try{await fetch('/api/state',{method:'DELETE'})}catch(e){}
  for(const k of Object.keys(days))delete days[k];
  profile={...DEF};hasProfile=false;priv={...LOCAL_DEF};seenBadges=null;puzzles=PUZZLES.map(p=>({...p}));best={};
  try{['steady.timer','steady.draft','steady.rem'].forEach(k=>localStorage.removeItem(k))}catch(e){}
  timer=null;chat=[];drawChat();render();$('dataMsg').textContent='All your data and backups on this PC are deleted.';
});
function applyLocal(){
  coachReady=!!(status.ollama&&(status.models||[]).length);
  const off=priv.coach==='off';
  document.querySelectorAll('.quick button,#btnSend').forEach(b=>b.disabled=off);
  const box=$('coachOff');
  if(off){box.hidden=false;box.textContent='Coach is turned off in Settings.'}
  else if(!coachReady){box.hidden=false;box.innerHTML=status.ollama?'The local AI is running but has no model yet. Open a terminal and run <code>ollama pull llama3.2:3b</code> (about 2 GB, once). Until then, the built-in offline coach answers.':'Right now the built-in offline coach answers. For full conversations, install <b>Ollama</b> (free, from ollama.com), then run <code>ollama pull llama3.2:3b</code>. Steady finds it automatically, and it runs entirely on this PC.'}
  else box.hidden=true;
  $('coachNote').textContent=(coachReady?'Your coach is an AI model running on this PC ('+((status.models||[]).includes(priv.model)?priv.model:status.models[0])+'). ':'')+(priv.coach==='totals'?'It sees only your numbers, never task names or notes.':'It sees your tasks, habits, notes and stats, and can add tasks for you.');
  $('btnMic').hidden=!status.voice;
  $('micNote').textContent=status.voice?'Speak: Whisper turns your voice into text on this PC. Audio is never saved.':'';
}
async function refreshStatus(){try{status=await (await fetch('/api/status')).json()}catch(e){status={}}if(loaded)applyLocal()}

/* ---------- reminders: desktop notifications while Steady is open ---------- */
function notify(title,body){
  try{if(window.Notification&&Notification.permission==='granted'){const n=new Notification(title,{body,icon:'/icon.svg',tag:title});n.onclick=()=>{window.focus();n.close()}}}catch(e){}
}
let fired={};try{fired=JSON.parse(localStorage.getItem('steady.rem')||'{}')}catch(e){}
const fire=(key,title,body)=>{const k=dayKey()+':'+key;if(fired[k])return;fired[k]=1;try{localStorage.setItem('steady.rem',JSON.stringify(fired))}catch(e){}notify(title,body);toast(body,8000);chime()};
let stretchTold=false;
setInterval(()=>{
  if(!loaded)return;
  const n=new Date(),now=n.getHours()*60+n.getMinutes(),near=(m,t)=>{const d=(m-t+1440)%1440;return d<3};
  const wake=minOf(profile.wake),bed=minOf(profile.sleep),d=day();
  if(priv.rWake!==false&&near(now,wake)&&!d.wake)fire('wake','Good morning','Time to get up. Tap "I\'m up" in Steady, drink some water, and start with one small task.');
  if(priv.rWind!==false&&near(now,(bed-45+1440)%1440))fire('wind','Wind down','45 minutes to bedtime. Dim the screens, close the day, and set tomorrow\'s top 3.');
  if(priv.rBed!==false&&near(now,bed)&&!d.sleep)fire('bed','Bedtime','Tap "Going to sleep" and put your phone across the room. Tomorrow starts tonight.');
  // stand up after 50 minutes of focus without a break
  if(priv.rStretch!==false){
    const ss=d.sessions,lastBreak=ss.filter(s=>s.kind==='break').reduce((a,s)=>Math.max(a,s.start),0);
    let run=ss.filter(s=>s.kind==='focus'&&s.start>lastBreak&&Date.now()-s.start<3*3600e3).reduce((a,s)=>a+s.min,0);
    if(timer&&timer.kind==='focus')run+=(Date.now()-timer.start)/60000;
    if(timer&&timer.kind==='break')stretchTold=false;
    if(run>=50&&!stretchTold){stretchTold=true;notify('Stand up for a minute','You\'ve focused for 50 minutes. Stand, stretch, and look at something far away.');toast('50 minutes of focus. Stand up and stretch for a minute.',7000)}
  }
},30000);

/* ---------- habits ---------- */
const HB_START=['No phone for the first 30 min','Move for 20 min','Read 20 pages','Meditate 5 min','No social media before noon','Screens off 30 min before bed'];
const hbStreak=id=>{let n=0,t=Date.now();if(!(days[dayKey(t)]?.hb||{})[id])t-=864e5;while((days[dayKey(t)]?.hb||{})[id]){n++;t-=864e5}return n};
function addHabit(n){n=n.trim();if(!n)return;profile.habits=[...(profile.habits||[]),{id:uid(),n:n.slice(0,80)}];hasProfile=true;save('profile');render()}
$('hbForm').addEventListener('submit',e=>{e.preventDefault();addHabit($('hbIn').value);$('hbIn').value=''});
$('hbEmpty').innerHTML=HB_START.map(s=>`<button type="button">${esc(s)}</button>`).join('');
$('hbEmpty').addEventListener('click',e=>{const b=e.target.closest('button');if(b)addHabit(b.textContent)});
$('habits').addEventListener('change',e=>{
  const r=e.target.closest('[data-h]');if(!r)return;const d=day();d.hb=d.hb||{};d.hb[r.dataset.h]=e.target.checked;saveDay();
  const hs=profile.habits||[],h=hs.find(x=>x.id===r.dataset.h);
  if(e.target.checked){const all=hs.every(x=>d.hb[x.id]);win(all?'Every habit done today. That\'s who you are becoming.':`Habit kept: ${h?h.n:''}.`,all)}else render();
});
$('habits').addEventListener('click',e=>{const b=e.target.closest('button[data-hdel]');if(!b)return;const h=(profile.habits||[]).find(x=>x.id===b.dataset.hdel);profile.habits=(profile.habits||[]).filter(x=>x.id!==b.dataset.hdel);save('profile');render();if(h)toast(`Removed "${h.n}".`)});

/* ---------- close the day ---------- */
const scaleBtns=(id,key)=>{$(id).innerHTML=[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} of 5" aria-pressed="false">${n}</button>`).join('');
  $(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;day()[key]=+b.dataset.n;saveDay();render()})};
scaleBtns('moodS','mood');scaleBtns('enS','energy');
$('btnClose').addEventListener('click',()=>{
  const d=day();d.note=$('jNote').value.trim();d.tomorrow=['tm1','tm2','tm3'].map(i=>$(i).value.trim()).filter(Boolean);d.closed=Date.now();saveDay();
  win('Closed the day'+(d.tomorrow.length?', and tomorrow already has a plan.':'.'),true);
  if(new Date().getHours()>=21||new Date().getHours()<4)setTimeout(()=>toast('Now tap "Going to sleep" and put the phone away. Good night.',6000),4200);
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
function badgeCheck(){
  const got=BADGES.filter(b=>b[3]()).map(b=>b[0]);
  $('badges').innerHTML=BADGES.map(([id,t,s])=>`<div class="badge${got.includes(id)?' got':''}"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M11 2h12l-3 9h-6z" fill="var(--lake)"/><circle cx="17" cy="21" r="11" fill="${got.includes(id)?'#f4c27a':'var(--line)'}"/><path d="M17 14l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill="#fff" opacity=".85"/></svg><b>${esc(t)}</b><small>${esc(s)}</small></div>`).join('');
  if(!loaded)return;
  const seen=seenBadges;
  const fresh=seen?got.filter(id=>!seen.includes(id)):[];
  if(!seen||fresh.length){seenBadges=got;save()}
  if(fresh.length){const b=BADGES.find(x=>x[0]===fresh[0]);setTimeout(()=>{toast('New badge: '+b[1]+'. '+b[2]+'.',5000);confetti(120)},4000)}
}

/* ---------- daily thought ---------- */
const THOUGHTS=['Start before you feel ready.','Small steps every day beat big plans someday.','You don\'t need more time. You need fewer distractions.','Do the hard thing first, while you\'re fresh.','A good day is built the night before.','Consistency is more important than intensity.','Progress, not perfection.','Your future self is watching. Make them proud.','Focus is saying no to a hundred good things.','Rest is part of the work.'];
$('thought').textContent=THOUGHTS[Math.floor((Date.now()/864e5))%THOUGHTS.length];

function renderMore(){
  const d=day(),hs=profile.habits||[];
  $('habits').innerHTML=hs.map(h=>`<div class="hb" data-h="${esc(h.id)}"><input type="checkbox" aria-label="Done today" ${d.hb&&d.hb[h.id]?'checked':''}><span>${esc(h.n)}</span><em>${hbStreak(h.id)?hbStreak(h.id)+'-day streak':''}</em><button data-hdel="${esc(h.id)}" aria-label="Remove habit">✕</button></div>`).join('');
  $('hbEmpty').hidden=hs.length>0;
  for(const [id,k] of [['moodS','mood'],['enS','energy']])for(const b of $(id).children)b.setAttribute('aria-pressed',String(+b.dataset.n===d[k]));
  const act=document.activeElement&&document.activeElement.id;
  if(act!=='jNote'&&!$('jNote').value&&d.note)$('jNote').value=d.note;
  ['tm1','tm2','tm3'].forEach((i,n)=>{if(act!==i&&!$(i).value&&d.tomorrow&&d.tomorrow[n])$(i).value=d.tomorrow[n]});
  // heatmap
  const goal=+profile.goal||180,start=new Date(Date.now()-83*864e5-4*3600e3);
  let cells='<i style="visibility:hidden"></i>'.repeat(start.getDay());
  for(let i=83;i>=0;i--){const k=dayKey(Date.now()-i*864e5),f=days[k]?focusMin(days[k]):0,r=Math.min(1,f/goal);cells+=`<i title="${esc(k)}: ${f} min" style="background:${f?`color-mix(in srgb,var(--lake) ${Math.round(20+80*r)}%,var(--card))`:'var(--card)'}"></i>`}
  $('heat').innerHTML=cells;
  // mood rows
  const wk=[];for(let i=6;i>=0;i--){const k=dayKey(Date.now()-i*864e5);wk.push([k,days[k]])}
  $('moodRows').innerHTML=wk.map(([k,x])=>`<div class="rw"><span>${esc(new Date(k+'T12:00').toLocaleDateString([], {weekday:'short',day:'numeric'}))}</span><div style="display:grid;gap:3px"><div class="track" style="height:7px"><i style="left:0;width:${(x&&x.mood||0)*20}%;background:var(--lake)"></i></div><div class="track" style="height:7px"><i style="left:0;width:${(x&&x.energy||0)*20}%;background:var(--sun)"></i></div></div><span>${x&&x.mood?esc(x.mood+' / '+(x.energy||'-')):'–'}</span></div>`).join('');
  // on-track share from on-device presence
  const p=d.presence,tot=p?['focused','looking','phone','drowsy','away'].reduce((a,k)=>a+(p[k]||0),0):0;
  if(tot>=60)$('sOnTrack').textContent=Math.round(100*p.focused/tot)+'%';
  badgeCheck();
}

/* ---------- living scene ---------- */
const PAL={
  night:{sky:['#0d1b2e','#2a4560'],h:['#2c4256','#213646','#182a35'],leaf:['#2f5b47','#244a3a'],cloud:.12},
  dawn:{sky:['#88aed0','#f8cba6'],h:['#c7bcc6','#8fa79c','#5a806f'],leaf:['#6aa57a','#4b8560'],cloud:.75},
  day:{sky:['#8cc5da','#e4f3ef'],h:['#b8d8ce','#7fb09f','#4e8a75'],leaf:['#74b383','#4f8e62'],cloud:.85},
  dusk:{sky:['#4d6898','#f1a97f'],h:['#9a8fa8','#6a7f86','#3f6260'],leaf:['#4f8a68','#3a6e55'],cloud:.5}};
function drawScene(){
  const now=new Date(),hr=now.getHours()+now.getMinutes()/60;
  const p=hr<5||hr>=21?'night':hr<8?'dawn':hr<17?'day':'dusk',c=PAL[p];
  const d=day(),g=Math.min(1,focusMin(d)/(+profile.goal||180)),n=Math.min(24,tasksDone(d));
  let s=`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient>
  <radialGradient id="sg"><stop offset="0" stop-color="#fff3d6"/><stop offset="1" stop-color="#f4c27a"/></radialGradient></defs>
  <rect width="1200" height="260" fill="url(#sk)"/>`;
  if(p==='night'){for(let i=0;i<60;i++){const x=(i*197)%1200,y=(i*83)%150;s+=`<circle cx="${x}" cy="${y}" r="${i%5?1:1.8}" fill="#fff" opacity="${.35+(i%3)*.2}"/>`}
    s+=`<circle cx="960" cy="62" r="26" fill="#f3efe0"/><circle cx="972" cy="54" r="24" fill="${c.sky[0]}"/>`}
  else{const t=Math.min(1,Math.max(0,(hr-6)/13)),x=100+1000*t,y=190-150*Math.sin(Math.PI*t);
    s+=`<circle cx="${x}" cy="${y}" r="58" fill="#fff3d6" opacity=".25"/><circle cx="${x}" cy="${y}" r="30" fill="url(#sg)"/>`}
  s+=`<g class="drift" opacity="${c.cloud}">${[[80,60,1],[420,40,.8],[760,78,1.1]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="0" rx="46" ry="14" fill="#fff"/><ellipse cx="-14" cy="-10" rx="22" ry="14" fill="#fff"/><ellipse cx="14" cy="-12" rx="18" ry="12" fill="#fff"/></g>`).join('')}</g>`;
  s+=`<path d="M0 170C200 122 380 152 560 132S900 112 1200 152V260H0Z" fill="${c.h[0]}"/>
  <path d="M0 202C180 162 360 192 520 177S860 152 1200 192V260H0Z" fill="${c.h[1]}"/>
  <path d="M0 230C250 207 450 217 600 214S950 207 1200 224V260H0Z" fill="${c.h[2]}"/>`;
  // flowers, one per finished task
  const fc=['#f4c27a','#f2b5c4','#fff4e0','#e98f6a'];
  for(let i=0;i<n;i++){const side=i%2?1:-1,x=600+side*(70+Math.floor(i/2)*42),y=222+((i*7)%6);
    s+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y-14}" stroke="${c.leaf[1]}" stroke-width="2"/>`+[0,72,144,216,288].map(a=>`<circle cx="${x+5*Math.cos(a*Math.PI/180)}" cy="${y-16+5*Math.sin(a*Math.PI/180)}" r="3.6" fill="${fc[i%4]}"/>`).join('')+`<circle cx="${x}" cy="${y-16}" r="2.4" fill="#d9773a"/>`}
  // tree grows with focus time
  const th=14+96*g,tw=4+8*g,top=216-th;
  s+=`<ellipse cx="610" cy="218" rx="${20+50*g}" ry="5" fill="#000" opacity=".12"/><g class="sway">`;
  s+=`<path d="M${600-tw/2} 218L${600-tw/3} ${top}H${600+tw/3}L${600+tw/2} 218Z" fill="#6b4f3a"/><path d="M600 218L${600+tw/3} ${top}L${600+tw/2} 218Z" fill="#54402f"/>`;
  if(g<.08)s+=`<ellipse cx="592" cy="${top}" rx="9" ry="4" fill="${c.leaf[0]}" transform="rotate(-25 592 ${top})"/><ellipse cx="608" cy="${top-2}" rx="9" ry="4" fill="${c.leaf[0]}" transform="rotate(25 608 ${top-2})"/>`;
  else{const r=12+48*g;s+=`<circle cx="${600+r*.35}" cy="${top-r*.15}" r="${r*.8}" fill="${c.leaf[1]}"/><circle cx="${600-r*.4}" cy="${top}" r="${r*.75}" fill="${c.leaf[1]}"/><circle cx="600" cy="${top-r*.45}" r="${r}" fill="${c.leaf[0]}"/><circle cx="${600-r*.35}" cy="${top-r*.75}" r="${r*.35}" fill="#fff" opacity=".14"/>`;
    if(g>=1)s+=[[-.4,-.2],[.3,-.6],[.1,.1],[-.1,-.9],[.5,-.1]].map(([a,b])=>`<circle cx="${600+a*r}" cy="${top+b*r}" r="5" fill="#e98f6a"/>`).join('')}
  s+=`</g><rect y="234" width="1200" height="26" style="fill:var(--lake)"/>`+[180,470,830,1040].map((x,i)=>`<rect x="${x}" y="${242+(i%2)*7}" width="${60+i*12}" height="2" rx="1" fill="#fff" opacity=".18"/>`).join('');
  $('scene').innerHTML=s;
}
setInterval(drawScene,300000);

/* ---------- ambient sound (made in the browser) ---------- */
let amb=null;
$('ambient').addEventListener('change',e=>{
  if(amb){amb.forEach(n=>{try{n.stop?n.stop():n.disconnect()}catch(x){}});amb=null}
  const k=e.target.value;if(!k)return;
  try{
    actx=actx||new AudioContext();actx.resume();
    const len=actx.sampleRate*4,buf=actx.createBuffer(1,len,actx.sampleRate),ch=buf.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){const w=Math.random()*2-1;if(k==='rain')ch[i]=w;else{last=(last+.02*w)/1.02;ch[i]=last*3.5}}
    const src=actx.createBufferSource();src.buffer=buf;src.loop=true;
    const gain=actx.createGain();gain.gain.value=k==='rain'?.05:.35;
    let head=src;const nodes=[src,gain];
    if(k==='rain'){const f=actx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.6;src.connect(f);head=f;nodes.push(f)}
    if(k==='waves'){const lfo=actx.createOscillator(),lg=actx.createGain();lfo.frequency.value=.09;lg.gain.value=.25;lfo.connect(lg).connect(gain.gain);lfo.start();nodes.push(lfo,lg)}
    head.connect(gain).connect(actx.destination);src.start();amb=nodes;
  }catch(x){toast('Sound is unavailable in this browser.')}
});

/* ---------- little moments ---------- */
const RIDDLES=[['I speak without a mouth and hear without ears. I come alive with wind. What am I?','An echo.'],['The more you take, the more you leave behind. What are they?','Footsteps.'],['What gets wetter the more it dries?','A towel.'],['What has a head and a tail but no body?','A coin.'],['A programmer is told: "Buy a loaf of bread, and if they have eggs, get a dozen." They come home with 12 loaves. Why?','The shop had eggs.'],['What has keys but can\'t open locks?','A keyboard.'],['There are 10 kinds of people in the world. Who are they?','Those who understand binary, and those who don\'t.']];
const TINY=['Drink a full glass of water.','Sit up tall and unclench your jaw.','Step into daylight for one minute.','Send a kind message to someone you appreciate.','Clear three things off your desk.','Smile, even if it feels silly. It works a little.'];
const MOMENTS=[
  ()=>{const [q,a]=RIDDLES[Math.floor(Math.random()*RIDDLES.length)];return{t:'Riddle break',b:q,ui:'<button id="mGo">Reveal</button>',go:()=>{$('mBody').textContent=q+'  '+a;$('mUi').innerHTML=''}}},
  ()=>({t:'One good thing',b:'Write one thing that went well today, however small.',ui:'<input id="mIn" aria-label="Something good" placeholder="e.g. I started before I felt ready"><button id="mGo">Keep it</button>',go:()=>{const v=$('mIn').value.trim();if(v){(day().grat||(day().grat=[])).push(v);win('Noticed something good: '+v);nextMoment()}}}),
  ()=>({t:'20-20-20 eye rest',b:'Look at something about 6 metres away for 20 seconds. Let your eyes go soft.',ui:'<button id="mGo">Start 20 s</button>',go:()=>countdown(20,'Rested your eyes.')}),
  ()=>({t:'Shoulder reset',b:'Roll your shoulders back five times, reach your arms overhead, and breathe out slowly.',ui:'<button id="mGo">Start 30 s</button>',go:()=>countdown(30,'Took a stretch break.')}),
  ()=>{const t=TINY[Math.floor(Math.random()*TINY.length)];return{t:'Tiny challenge',b:t,ui:'<button id="mGo">Done it</button>',go:()=>{win('Tiny challenge: '+t);nextMoment()}}},
  ()=>({t:'Quick reflection',b:'Which one task would make today feel like a win?',ui:'<input id="mIn" aria-label="Your one task" placeholder="Type it and I\'ll add it"><button id="mGo">Add task</button>',go:()=>{const v=$('mIn').value.trim();if(v){addTask(v);toast('Added. Make it your next session.');nextMoment()}}})
];
let mCur=-1,mObj=null,mT=0;
function countdown(sec,msg){clearInterval(mT);let s=sec;$('mUi').innerHTML='';const tick=()=>{$('mBody').textContent=s>0?`${s}…  breathe slowly.`:'';if(s--<=0){clearInterval(mT);win(msg);nextMoment()}};tick();mT=setInterval(tick,1000)}
function nextMoment(glow){
  clearInterval(mT);let i;do{i=Math.floor(Math.random()*MOMENTS.length)}while(i===mCur&&MOMENTS.length>1);mCur=i;mObj=MOMENTS[i]();
  $('mTitle').textContent=mObj.t;$('mBody').textContent=mObj.b;$('mUi').innerHTML=mObj.ui;
  if(glow){$('moment').classList.add('glow');setTimeout(()=>$('moment').classList.remove('glow'),9000)}
}
$('mUi').addEventListener('click',e=>{if(e.target.id==='mGo'&&mObj)mObj.go()});
$('mUi').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='mIn'&&mObj){e.preventDefault();mObj.go()}});
$('mNext').addEventListener('click',()=>nextMoment());
nextMoment();
setInterval(()=>{if(!timer||timer.kind!=='focus'){nextMoment(true);toast('A little moment is waiting for you in Today.')}},25*60000);

/* ---------- thought parking ---------- */
$('parkForm').addEventListener('submit',e=>{e.preventDefault();const v=$('parkIn').value.trim();if(!v)return;const d=day();(d.parked||(d.parked=[])).push({id:uid(),t:v});$('parkIn').value='';saveDay();render();toast('Parked. Back to your task; it\'ll be here later.')});
$('parked').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(!b)return;const d=day();d.parked=(d.parked||[]).filter(x=>x.id!==b.dataset.p);saveDay();render()});

/* ---------- render ---------- */
function render(){
  drawScene();
  $('parked').innerHTML=(day().parked||[]).map(x=>`<button data-p="${esc(x.id)}" title="Let it go">${esc(x.t)} ✕</button>`).join('');
  const d=day(),h=new Date().getHours();
  $('greet').textContent=h<5?'Still up?':h<12?'Good morning':h<17?'Good afternoon':'Good evening';
  const fm=focusMin(d),goal=+profile.goal||180;
  $('dayline').textContent=h<5?'It\'s late. The most productive thing now is sleep.':fm>=goal?`Goal hit: ${fm} of ${goal} focused minutes. Anything more is a bonus.`:`${fm} of ${goal} focused minutes so far. ${tasksDone(d)} of ${d.tasks.length} tasks done.`;
  $('rhythmNote').textContent=[d.wake?'Up at '+hm(d.wake):'',d.sleep?'Bed at '+hm(d.sleep):''].filter(Boolean).join(' · ');
  $('setupBanner').hidden=hasProfile;
  // tasks
  $('taskList').innerHTML=d.tasks.map(t=>`<li data-id="${esc(t.id)}" class="${t.done?'done':''}"><input type="checkbox" aria-label="Done" ${t.done?'checked':''}><span>${esc(t.t)}</span><button data-del="${esc(t.id)}" aria-label="Delete task">✕</button></li>`).join('');
  $('emptyTasks').hidden=d.tasks.length>0;
  const cur=$('curTask').value;
  $('curTask').innerHTML='<option value="">Something not on my list</option>'+d.tasks.filter(t=>!t.done).map(t=>`<option>${esc(t.t)}</option>`).join('');
  if([...$('curTask').options].some(o=>o.value===cur))$('curTask').value=cur;
  // stats
  $('sFocus').textContent=fm>=60?Math.floor(fm/60)+'h '+fm%60+'m':fm+'m';
  $('sTasks').textContent=tasksDone(d);$('sSess').textContent=d.sessions.filter(s=>s.kind==='focus').length;
  $('sOnTrack').textContent=d.checks.length?Math.round(100*d.checks.filter(c=>c.state==='focused').length/d.checks.length)+'%':'–';
  $('winFeed').innerHTML=d.wins.length?d.wins.slice(0,6).map(w=>`<li>${esc(w.text)}<time>${esc(hm(w.at))}</time></li>`).join(''):'<li class="small">Your wins show up here: finished tasks, focus sessions, on-time mornings.</li>';
  const st=streak();$('streakChip').textContent=st+'-day streak';
  // progress
  const xp=totalXp(),lv=level(xp),next=(lv**2)*60;
  $('pLevel').textContent=lv;$('pXp').textContent=` · ${xp} XP, ${next-xp} to next`;$('pStreak').textContent=st;
  const last=[];for(let i=13;i>=0;i--){const k=dayKey(Date.now()-i*864e5);last.push([k,days[k]||blankDay(k)])}
  const wk=last.slice(-7);
  $('pWeek').textContent=(wk.reduce((a,[,x])=>a+focusMin(x),0)/60).toFixed(1)+'h';
  $('pWake').textContent=wk.filter(([,x])=>wakeOk(x)).length+' of 7';
  const max=Math.max(goal,...last.map(([,x])=>focusMin(x)))*1.1;
  $('bars').innerHTML=`<div class="goal" style="bottom:${goal/max*100}%"><span>goal ${goal}m</span></div>`+last.map(([k,x],i)=>`<div class="c${i===13?' today':''}" title="${esc(k)}: ${focusMin(x)} min"><i style="height:${focusMin(x)/max*100}%"></i></div>`).join('');
  $('barsX').innerHTML=last.map(([k],i)=>`<span>${i%2&&i!==13?'':esc(new Date(k+'T12:00').toLocaleDateString([], {weekday:'narrow'}))}</span>`).join('');
  // sleep rows: scale 8pm..noon (16h)
  const wT=minOf(profile.wake),pos=ts=>{const d0=new Date(ts);let m=d0.getHours()*60+d0.getMinutes()-1200;if(m<0)m+=1440;return Math.min(100,Math.max(0,m/960*100))};
  const tgt=((wT-1200+1440)%1440)/960*100;
  $('sleepRows').innerHTML=wk.map(([k])=>{
    const prevD=days[dayKey(new Date(k+'T12:00').getTime()-864e5)],cur=days[k],s=prevD&&prevD.sleep,w=cur&&cur.wake;
    const bar=s&&w?`<i style="left:${pos(s)}%;width:${Math.max(2,pos(w)-pos(s))}%"></i>`:'';
    return `<div class="rw"><span>${esc(new Date(k+'T12:00').toLocaleDateString([], {weekday:'short',day:'numeric'}))}</span><div class="track">${bar}<b style="left:${tgt}%"></b></div><span>${w?esc(hm(w)):'–'}</span></div>`}).join('')+
    `<div class="rw small"><span></span><div style="display:flex;justify-content:space-between"><span>8pm</span><span>midnight</span><span>4am</span><span>8am</span><span>noon</span></div><span>woke</span></div>`;
  const all=Object.values(days).flatMap(x=>x.wins).sort((a,b)=>b.at-a.at).slice(0,10);
  renderMore();renderPuzzles();renderScores();
  $('wall').innerHTML=all.length?all.map(w=>`<li>${esc(w.text)}<time>${esc(new Date(w.at).toLocaleDateString([], {weekday:'short',month:'short',day:'numeric'}))}</time></li>`).join(''):'<li class="small">Your first win is one finished task away.</li>';
  paint();
}

/* ---------- routing ---------- */
function route(){
  const v=['today','coach','break','progress'].includes(location.hash.slice(1))?location.hash.slice(1):'today';
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('nav a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
}
addEventListener('hashchange',route);route();

/* ---------- drafts survive a reload ---------- */
function snap(){try{localStorage.setItem('steady.draft',JSON.stringify({task:$('taskIn').value,msg:$('chatIn').value}))}catch(e){}}
$('taskIn').addEventListener('input',snap);$('chatIn').addEventListener('input',snap);
try{const s=JSON.parse(localStorage.getItem('steady.draft')||'{}');if(s.task)$('taskIn').value=s.task;if(s.msg)$('chatIn').value=s.msg}catch(e){}

/* ---------- start ---------- */
drawChat();
refreshStatus().then(boot);
setInterval(refreshStatus,60000);
}
