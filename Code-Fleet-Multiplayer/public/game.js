import { topics } from './topics.js';

const app=document.querySelector('#app'), status=document.querySelector('#status');
const theme=document.querySelector('#theme'), leave=document.querySelector('#leave');
const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const key='code-fleet-session';
const storageFor=name=>name===key?sessionStorage:localStorage;
const read=key=>{try{return storageFor(key).getItem(key);}catch{return null;}};
const save=(key,value)=>{try{const storage=storageFor(key);if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{}};
let session=null;
try{session=JSON.parse(read(key));}catch{}
let view=null,last='',busy=false,placements=[],vertical=false;
const lengths=[5,4,3,2];
const names=['Carrier','Cruiser','Frigate','Scout'];
const invite=new URL(location.href).searchParams.get('room')??'';
function setTheme(dark){
  document.documentElement.dataset.theme=dark?'dark':'light';
  theme.setAttribute('aria-pressed',String(dark));
  save('code-fleet-theme',dark?'dark':'light');
}
setTheme(read('code-fleet-theme')==='dark');
theme.onclick=()=>setTheme(theme.getAttribute('aria-pressed')!=='true');
leave.onclick=()=>{
  if(busy || !confirm('Leave this view? This browser will forget its room session.'))return;
  setSession(null);
};
function setSession(value){
  session=value;view=null;last='';placements=[];vertical=false;
  save(key,value?JSON.stringify(value):null);
  status.textContent='';
  render();
}
async function api(action,extra={}){
  const path=['create'].includes(action)?'create':`${extra.code??session?.code}/${action}`;
  const response=await fetch(new URL('./api/'+path,location.href),{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({token:session?.token,revision:view?.revision,...extra}),
    signal:AbortSignal.timeout(9000)
  });
  const data=await response.json();
  if(!response.ok) throw Object.assign(new Error(data.error??'Request failed.'),{status:response.status});
  return data;
}
function update(data){
  if(JSON.stringify(data)===last)return;
  last=JSON.stringify(data);view=data;render();
}
async function run(action,extra){
  if(busy)return;
  busy=true;
  let retryState=false;
  try{
    const data=await api(action,extra);
    status.textContent='';
    if(action==='create'||action==='join') {setSession(data);retryState=true;}
    else if(action==='close') setSession(null);
    else update(data);
  } catch(error){
    if(action==='state'&&[403,404].includes(error.status))setSession(null);
    status.textContent=error.status?error.message:'Connection lost. The game will try again.';
    retryState=error.status===409&&action!=='state'&&Boolean(session);
  } finally {busy=false;}
  if(retryState) await run('state');
}
function welcome(){
  const groups=Object.entries(topics).map(([id,title])=>`<label class="topic"><input type="checkbox" name="topics" value="${id}" checked> <span><strong>${id}</strong> ${title}</span></label>`).join('');
  return `<h1>Classroom multiplayer</h1><p class="muted setup-intro">Answer a question correctly to earn a shot. Each pupil plays a private 1v1 match.</p><div class="layout"><form class="panel" id="join"><h2>Join a room</h2><label class="field">Room code<input type="text" name="code" required maxlength="7" pattern="[A-Ha-hJ-Nj-nP-Zp-z2-9]{7}" value="${safe(invite)}"></label><label class="field">Nickname<input type="text" name="nickname" required maxlength="24" autocomplete="off"></label><button class="primary">Join room</button></form><form class="panel" id="create"><h2>Teacher · create a room</h2><p>Select the topics for every match.</p><div class="bar"><button type="button" data-filter="1">Paper 1</button><button type="button" data-filter="2">Paper 2</button><button type="button" data-filter="all">All topics</button></div><div class="topics">${groups}</div><div class="bar"><button class="primary">Create room</button></div></form></div>`;
}
function teacher(){
  const lobby=view.status==='lobby';
  const link=new URL(location.href);link.search=new URLSearchParams({room:session.code});
  return `<section class="panel"><h1>${lobby?'Classroom lobby':'Class matches'}</h1><p class="muted">Room code</p><p class="room-code">${safe(session.code)}</p><div class="bar"><a href="${safe(link)}">Pupil join link</a><button data-do="copy">Copy join link</button></div><p>${view.players.length} joined</p>${lobby?`<p>${view.players.map(safe).join(', ')}</p><button class="primary" data-do="start" ${view.players.length?'':'disabled'}>Start random matches</button>`:`<ul>${view.matches.map(match=>`<li>${match.names.map(safe).join(' vs ')} · ${match.winner?`${safe(match.winner)} won`:match.phase==='placement'?'Placing ships':'Playing'}</li>`).join('')}</ul>`} <button data-do="close">Close room</button></section>`;
}
function cells(ship,length){
  const pos=ship.vertical?Math.floor(ship.start/7):ship.start%7;
  return pos+length>7?[]:Array.from({length},(_,i)=>ship.start+i*(ship.vertical?7:1));
}
function board({title,fleet=[],marks={},action='',isOwn=false}){
  let squares='<span></span>'+Array.from('ABCDEFG',c=>`<span class="coord">${c}</span>`).join('');
  const occupied=fleet.flat();
  for(let i=0;i<49;i++){
    if(i%7===0)squares+=`<span class="coord">${i/7+1}</span>`;
    const mark=marks[i]??(occupied.includes(i)?'ship':'');
    const text={ship:'■',miss:'✕',hit:'🔥',sunk:'◆'}[mark]??'';
    const label=String.fromCharCode(65+i%7)+(Math.floor(i/7)+1)+(mark?' '+mark:'');
    const impact=view.impact?.own===isOwn&&view.impact.index===i?' impact':'';
    const content=`<span class="shot-icon" aria-hidden="true">${text}</span>`;
    squares+=action&&!marks[i]?`<button class="cell ${mark}" data-do="${action}" data-cell="${i}" aria-label="${label}">${content}</button>`:`<span class="cell ${mark}${impact}" role="img" aria-label="${label}">${content}</span>`;
  }
  return `<section class="board ${action==='fire'?'target':''}"><h2>${safe(title)}</h2><div class="grid">${squares}</div></section>`;
}
function player(){
  if(view.status==='lobby')return `<section class="panel"><h1>Waiting for your teacher</h1><p>${safe(view.name)} joined room ${safe(session.code)}. ${view.count} joined.</p></section>`;
  if(view.phase==='placement'){
    if(view.ready)return `<section class="panel"><h1>Fleet locked</h1><p>Waiting for ${safe(view.opponent)} to place their ships.</p></section>`;
    const step=placements.length;
    return `<section class="panel"><h1>Place your fleet</h1><p>Opponent: ${safe(view.opponent)}</p><p>${step<4?`Place your ${names[step]} (${lengths[step]} squares).`:'Your fleet is ready to lock.'}</p><div class="bar"><button data-do="rotate">${vertical?'Vertical':'Horizontal'} · Rotate</button><button data-do="undo" ${step?'':'disabled'}>Undo ship</button><button data-do="auto">Auto-place and lock</button><button class="primary" data-do="lock" ${step===4?'':'disabled'}>Lock fleet</button></div></section>`+
      board({title:'Your board',fleet:placements.map((s,i)=>cells(s,lengths[i])),action:step<4?'position':''});
  }
  const question=view.question;
  const title=view.phase==='finished'?(view.won?'You won':'Your opponent won'):view.mine?(view.phase==='fire'?'Choose a square':'Your turn'):`${view.opponent}’s turn`;
  return `<section class="panel"><h1>${safe(title)}</h1>${view.note?`<p class="feedback">${safe(view.note)}</p>`:''}${question?`<p class="muted">${safe(question.topic)}</p><h2>${safe(question.prompt)}</h2><div class="answers">${question.options.map((option,i)=>`<button data-do="answer" data-choice="${i}">${'ABCD'[i]}. ${safe(option)}</button>`).join('')}</div>`:''}</section>
    <p class="muted">🔥 Hit &nbsp; <span class="legend-miss">✕</span> Miss &nbsp; ◆ Sunk</p>
    <div class="boards">${board({title:'Your fleet',fleet:view.own,marks:view.ownMarks,isOwn:true})}${board({title:view.opponent,marks:view.enemyMarks,action:view.mine&&view.phase==='fire'?'fire':''})}</div>`;
}
function render(){
  const focused=document.activeElement;
  const id=focused?.dataset.do, cell=focused?.dataset.cell??'', choice=focused?.dataset.choice??'';
  leave.hidden=!session;
  app.innerHTML=!session?welcome():!view?'<p>Connecting to room…</p>':session.role==='teacher'?teacher():player();
  if(id){
    const next=[...app.querySelectorAll('[data-do]')].find(el=>el.dataset.do===id && (el.dataset.cell??'')===cell && (el.dataset.choice??'')===choice);
    if(next) next.focus();
    else {const title=app.querySelector('h1');if(title){title.tabIndex=-1;title.focus();}}
  }
}
app.addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(event.target);
  if(event.target.id==='create')run('create',{topics:data.getAll('topics')});
  if(event.target.id==='join')run('join',{code:data.get('code').trim().toUpperCase(),name:data.get('nickname')});
});
app.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if(!button||busy)return;
  if(button.dataset.filter){
    const filter=button.dataset.filter;
    app.querySelectorAll('[name=topics]').forEach(input=>input.checked=filter==='all'||input.value.startsWith(filter));
    return;
  }
  const action=button.dataset.do;
  if(action==='start')return run('start');
  if(action==='close'&&confirm('Close this room and end its matches?'))return run('close');
  if(action==='copy'){
    const link=new URL(location.href);link.search=new URLSearchParams({room:session.code});
    try{await navigator.clipboard.writeText(link.href);status.textContent='Join link copied.';}
    catch{status.textContent='Use the pupil join link above.';}
    return;
  }
  if(action==='answer')return run('answer',{choice:Number(button.dataset.choice)});
  if(action==='fire')return run('fire',{index:Number(button.dataset.cell)});
  if(action==='auto')return run('place',{auto:true});
  if(action==='lock')return run('place',{placements});
  if(action==='rotate'){vertical=!vertical;render();}
  if(action==='undo'){placements.pop();status.textContent='';render();}
  if(action==='position'){
    const ship={start:Number(button.dataset.cell),vertical};
    const squares=cells(ship,lengths[placements.length]);
    if(!squares.length || squares.some(cell=>placements.some((s,i)=>cells(s,lengths[i]).includes(cell)))){
      status.textContent='That ship would overlap or extend past the board.';
      return;
    }
    placements.push(ship);status.textContent='';render();
  }
});
render();
if(session)run('state');
setInterval(()=>{if(session && !document.hidden && view?.phase!=='finished')run('state');},2200);
document.addEventListener('visibilitychange',()=>{if(session&&!document.hidden)run('state');});
