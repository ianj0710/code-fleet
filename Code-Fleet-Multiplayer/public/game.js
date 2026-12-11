import {courses} from './topics.js';
import {createArcade} from './arcade.js';

const app=document.querySelector('#app'), status=document.querySelector('#status');
const courseLabel=document.querySelector('#course-label');
const theme=document.querySelector('#theme'), leave=document.querySelector('#leave');
const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const key='code-fleet-session';
const storageFor=name=>name===key?sessionStorage:localStorage;
const read=key=>{try{return storageFor(key).getItem(key);}catch{return null;}};
const save=(key,value)=>{try{const storage=storageFor(key);if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{}};
const url=new URL(location.href);
const displayCode=url.searchParams.get('leaderboard');
const isDisplay=displayCode!==null;
let session=null, selectedCourse=null, displayLink=null, displayEnded=false;
if(isDisplay){
  if(/^[A-HJ-NP-Z2-9]{7}$/.test(displayCode)&&url.hash.length>1)
    session={code:displayCode,token:url.hash.slice(1),role:'display'};
  else displayEnded=true;
} else {
  try{session=JSON.parse(read(key));}catch{}
}
let clockOffset=0, arcade=null, arcadeRound=null, calculator=null;
let view=null,last='',busy=false,placements=[],vertical=false, shipsHidden=session?.shipsHidden===true;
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
  calculator=null;
  displayLink=null;
  session=value;view=null;last='';placements=[];vertical=false;shipsHidden=false;
  save(key,value?JSON.stringify(value):null);
  status.textContent='';
  render();
}
async function api(action,extra={}){
  const path=['create'].includes(action)?'create':`${extra.code??session?.code}/${action}`;
  const response=await fetch(new URL('./api/'+path,location.href),{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({token:session?.token,revision:view?.revision,round:view?.round,...extra}),
    signal:AbortSignal.timeout(9000)
  });
  const date=response.headers.get('Date');
  if(date && Number.isFinite(Date.parse(date))) clockOffset=Date.parse(date)-Date.now();
  const data=await response.json();
  if(!response.ok) throw Object.assign(new Error(data.error??'Request failed.'),{status:response.status});
  return data;
}
function update(data){
  if(JSON.stringify(data)===last)return;
  if (data.round!==view?.round) vertical=false;
  last=JSON.stringify(data);view=data;placements=data.draft??[];render();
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
    else if(action==='display-link'){
      const link=new URL(location.href);
      link.search=new URLSearchParams({leaderboard:session.code});
      link.hash=data.displayToken;
      displayLink=link.href;
      render();
      try{await navigator.clipboard.writeText(displayLink);status.textContent='Leaderboard link copied.';}
      catch{status.textContent='Copy the leaderboard address shown below.';}
    }
    else update(data);
  } catch(error){
    if(action==='display'&&[403,404].includes(error.status)){
      displayEnded=true;
      render();
    }
    if(action==='state'&&[403,404].includes(error.status))setSession(null);
    status.textContent=error.status?error.message:'Connection lost. The game will try again.';
    retryState=error.status===409&&action!=='state'&&Boolean(session);
  } finally {busy=false;}
  if(retryState) await run('state');
}
function courseSetup(){
  if (!selectedCourse) {
    const cards=Object.entries(courses).map(([id,course])=>
      `<button type="button" class="course-card" data-course="${id}"><strong>${course.title}</strong>${course.board?`<span>${course.board}</span>`:''}</button>`
    ).join('');
    return `<section class="panel course-picker"><h2>Choose a course</h2><p class="muted">Teachers, select a course to set up a room.</p><div class="course-grid">${cards}</div></section>`;
  }
  const {title,board,topics,filters}=courses[selectedCourse];
  const groups=Object.entries(topics).map(([id,label])=>
    `<label class="topic"><input type="checkbox" name="topics" value="${id}" checked> <span><strong>${id}</strong> ${label}</span></label>`
  ).join('');
  const shortcuts=Object.entries(filters).map(([prefix,label])=>
    `<button type="button" data-filter="${prefix}">${label}</button>`
  ).join('');
  return `<form class="panel" id="create">
    <div class="bar topbar"><h2 tabindex="-1" id="course-heading">${board?`${title} · ${board}`:title}</h2><button type="button" data-change-course>Change course</button></div>
    <label class="field">Game mode <select name="mode" required><option value="" selected disabled>Choose a game mode</option><option value="tournament">Tournament</option><option value="single">Single round</option></select></label>
    <p>Select the topics for every match.</p>
    <div class="bar">${shortcuts}<button type="button" data-filter="all">All topics</button></div>
    <div class="topics">${groups}</div><div class="bar"><button class="primary">Create room</button></div>
  </form>`;
}
function welcome(){
  const join=`<form class="panel" id="join"><h2>Join a room</h2><label class="field">Room code<input type="text" name="code" required maxlength="7" pattern="[A-Ha-hJ-Nj-nP-Zp-z2-9]{7}" value="${safe(invite)}"></label><label class="field">Initials<input type="text" name="nickname" required maxlength="24" autocomplete="off"></label><button class="primary">Join room</button></form>`;
  return `<h1>Classroom multiplayer</h1><p class="muted setup-intro">Answer a question correctly to earn a shot.</p><div class="layout">${join}${invite ? '' : courseSetup()}</div>`;
}
function matchLabel(match){
  if(match.bye) return 'Advances by bye';
  if(match.draw) return match.winner?`Draw · ${match.winner} advances`:'Draw';
  if(match.practice) return match.winner?`${match.winner} won`:'Computer match';
  if(match.winner) return `${match.winner} won`;
  return match.phase==='placement'?'Placing ships':'Playing';
}
function bracket(rounds,lane,title){
  if(!rounds.some(r=>r.matches.some(m=>m.lane===lane)))return '';
  return `<section class="panel"><h2>${title}</h2><div class="bracket" role="region" aria-label="${title}" tabindex="0">${rounds.map(r=>{
    const matches=r.matches.filter(m=>m.lane===lane);
    return `<section class="bracket-round"><h3>Round ${r.number}</h3>${matches.length?matches.map((m,i)=>`<article class="bracket-match"><small>Match ${i+1}</small>${m.names.map(name=>`<div class="bracket-player"><strong>${safe(name)}</strong></div>`).join('')}<small class="bracket-result">${safe(matchLabel(m))}</small></article>`).join(''):'<p class="muted">No matches</p>'}</section>`;
  }).join('')}</div></section>`;
}
function championshipTree(rounds,champion){
  const levels=rounds.map(round=>({
    number:round.number,
    nodes:round.matches.filter(match=>match.lane==='championship').map((match,index)=>({match,index}))
  })).filter(level=>level.nodes.length);
  if(!levels.length)return '';
  const last=levels.at(-1).nodes;
  const sideFor=(i,n)=>i<Math.ceil(n/2)?-1:1;
  last.forEach((node,i)=>node.side=last.length===1?0:sideFor(i,last.length));
  for(let i=levels.length-2;i>=0;i--){
    const {nodes}=levels[i];
    nodes.forEach((node,j)=>{
      const advancing=node.match.bye?node.match.names[0]:node.match.winner;
      node.parent=advancing&&levels[i+1].nodes.find(candidate=>
        candidate.match.names.slice(0,candidate.match.practice?1:2).includes(advancing));
      node.side=node.parent?.side || sideFor(j,nodes.length);
    });
  }
  const cardWidth=164, column=200, row=154, top=46;
  const hasFinal=last.length===1;
  const sideColumns=levels.length-Number(hasFinal);
  const width=cardWidth+48+sideColumns*column*2, center=width/2;
  const slots=Math.max(1,...levels.flatMap(level=>[-1,1].map(side=>level.nodes.filter(n=>n.side===side).length)));
  const height=top+slots*row+78;
  const labels=[];
  levels.forEach((level,i)=>{
    for(const side of [-1,0,1]){
      const nodes=level.nodes.filter(n=>n.side===side);
      if(!nodes.length)continue;
      const x=center+side*(sideColumns-i)*column;
      labels.push(`<span class="championship-round" style="left:${x-cardWidth/2}px">${side===0?'Final':`Round ${level.number}`}</span>`);
      nodes.forEach((node,j)=>{
        node.x=x;
        node.y=top+((j+.5)*slots/nodes.length-.5)*row;
      });
    }
  });
  const paths=levels.flatMap(level=>level.nodes.filter(n=>n.parent).map(node=>{
    const to=node.parent, direction=Math.sign(to.x-node.x);
    const fromX=node.x+direction*cardWidth/2, toX=to.x-direction*cardWidth/2;
    const mid=(fromX+toX)/2;
    return `<path d="M ${fromX} ${node.y+64} H ${mid} V ${to.y+64} H ${toX}"/>`;
  })).join('');
  const cards=levels.flatMap(level=>level.nodes.map(node=>
    `<article class="bracket-match" style="left:${node.x-cardWidth/2}px;top:${node.y}px"><small>Match ${node.index+1}</small>${node.match.names.slice(0,node.match.bye?1:2).map(name=>`<div class="bracket-player"><strong title="${safe(name)}">${safe(name)}</strong></div>`).join('')}<small class="bracket-result">${safe(matchLabel(node.match))}</small></article>`
  )).join('');
  const championTop=top+(slots-1)*row/2+(hasFinal?144:58);
  return `<section class="panel"><h2>Championship tree</h2><div class="championship-scroll" role="region" aria-label="Championship bracket" tabindex="0">
    <div class="championship-tree" style="width:${width}px;height:${height}px">
      <svg width="${width}" height="${height}" aria-hidden="true">${paths}</svg>${labels.join('')}${cards}
      <div class="championship-champion" style="left:${center-cardWidth/2}px;top:${championTop}px"><strong>Champion</strong><span>${champion?safe(champion):'To be decided'}</span></div>
    </div></div></section>`;
}
function leagueMatchClock(match){
  if(!match) return '—';
  if(match.phase==='finished') return 'Finished';
  if(match.practice&&view.nextRoundAt) return 'Round ending';
  if(match.placementEndsAt) return timer('Placing',match.placementEndsAt);
  if(match.matchEndsAt) return timer('Playing',match.matchEndsAt,480);
  return 'Playing';
}
function tournamentDashboard(){
  let rank=0;
  const currentMatches=new Map(view.matches.flatMap(match=>match.names.slice(0,match.practice?1:2).map(name=>[name,match])));
  const rows=view.table.map((p,i)=>{
    const previous=view.table[i-1];
    if(!previous||p.points!==previous.points||p.hits!==previous.hits||p.sunk!==previous.sunk)rank=i+1;
    return `<tr><td>${rank}</td><th scope="row">${safe(p.name)}</th><td>${p.played}</td><td>${p.wins}</td><td>${p.correct??0}</td><td>${p.shots??0}</td><td>${p.hits??0}</td><td>${p.sunk??0}</td><td><strong>${p.points}</strong></td>${view.status!=='complete'?`<td>${leagueMatchClock(currentMatches.get(p.name))}</td>`:''}</tr>`;
  }).join('');
  return `<div class="tournament-layout"><div>${championshipTree(view.rounds,view.champion)}${bracket(view.rounds,'consolation','Consolation matches')}</div>
    <section class="panel"><h2>${view.status==='complete'?'Final league table':'Live league table'}</h2><p class="muted">Each correct answer earns 1 point. Match bonuses are 5 for a championship win against a pupil or a Round 1 computer win, 3 for a consolation win or a draw, and 2 for a completed loss.</p><p class="muted">At time up, pupil matches compare correct answers, hits, then total time on correct answers. An exact championship tie is decided by a random draw for advancement. Computer matches compare hits.</p>
    <div class="table-scroll"><table><thead><tr><th scope="col">Rank</th><th scope="col">Pupil</th><th scope="col">Played</th><th scope="col">Wins</th><th scope="col">Correct</th><th scope="col">Shots</th><th scope="col">Hits</th><th scope="col">Ships sunk</th><th scope="col">Points</th>${view.status!=='complete'?'<th scope="col">Match timer</th>':''}</tr></thead><tbody>${rows}</tbody></table></div></section></div>`;
}
function leaderboardDisplay(){
  if(displayEnded)return '<section class="panel"><h1>Leaderboard unavailable</h1><p>Ask the host for the current tournament display link.</p></section>';
  if(!view)return '<p>Connecting to the leaderboard…</p>';
  const lobby=view.status==='lobby', complete=view.status==='complete';
  return `<section class="panel"><h1>${lobby?'Tournament leaderboard':complete?'Tournament complete':`Tournament · Round ${view.round}`}</h1>
    ${lobby?`<p>Waiting for the teacher to start · ${view.players.length} joined</p>`:complete?`<p>Championship winner: <strong>${safe(view.champion)}</strong></p>`:intermissionTimer()}</section>
    ${lobby?'':tournamentDashboard()}`;
}
function teacher(){
  const lobby=view.status==='lobby', complete=view.status==='complete';
  const link=new URL(location.href);link.search=new URLSearchParams({room:session.code});
  const minimum=view.tournament?2:1;
  const heading=lobby?'Classroom lobby':complete?'Tournament complete':view.tournament?`Tournament · Round ${view.round}`:'Class matches';
  const roomDetails=lobby?`<p class="muted">${view.tournament?'Tournament':'Single round'} · Room code</p><p class="room-code">${safe(session.code)}</p><div class="bar"><a href="${safe(link)}">Pupil join link</a><button data-do="copy">Copy join link</button></div><p>${view.players.length} joined</p><p>${view.players.map(safe).join(', ')}</p>`:'';
  let controls='';
  if(lobby) controls=`<button class="primary" data-do="start" ${view.players.length>=minimum?'':'disabled'}>${view.tournament?'Start tournament':'Start random matches'}</button>`;
  else if(view.tournament&&!complete) controls=intermissionTimer() || '<span class="muted">Waiting for pupil-versus-pupil matches to finish.</span>';
  else if(!view.tournament) controls=`<ul>${view.matches.map(match=>`<li>${match.names.map(safe).join(' vs ')} · ${match.winner?`${safe(match.winner)} won`:match.phase==='placement'?'Placing ships':'Playing'}</li>`).join('')}</ul>`;
  const sharing=view.tournament?`<div class="bar"><button data-do="display-link">Copy spectator link</button>${displayLink?`<a href="${safe(displayLink)}" target="_blank" rel="noopener">Open leaderboard display</a>`:''}</div>
    ${displayLink?`<label class="field">Leaderboard address <input type="url" readonly value="${safe(displayLink)}"></label>`:''}`:'';
  return `<section class="panel"><h1>${heading}</h1>${roomDetails}${complete?`<p>Championship winner: <strong>${safe(view.champion)}</strong></p>`:''}<div class="bar">${controls}<button data-do="close">Close room</button></div>${sharing}</section>${view.tournament&&!lobby?tournamentDashboard():''}`;
}
function cells(ship,length){
  const pos=ship.vertical?Math.floor(ship.start/7):ship.start%7;
  return pos+length>7?[]:Array.from({length},(_,i)=>ship.start+i*(ship.vertical?7:1));
}
function board({title,fleet=[],marks={},action='',isOwn=false}){
  let squares='<span></span>'+Array.from('ABCDEFG',c=>`<span class="coord">${c}</span>`).join('');
  const occupied=isOwn&&shipsHidden?[]:fleet.flat();
  for(let i=0;i<49;i++){
    if(i%7===0)squares+=`<span class="coord">${i/7+1}</span>`;
    const mark=marks[i]??(occupied.includes(i)?'ship':'');
    const text={ship:'■',miss:'✕',hit:'🔥',sunk:'🔥'}[mark]??'';
    const label=String.fromCharCode(65+i%7)+(Math.floor(i/7)+1)+(mark?' '+mark:'');
    const impact=view.impact?.own===isOwn&&view.impact.index===i?' impact':'';
    const content=`<span class="shot-icon" aria-hidden="true">${text}</span>`;
    squares+=action&&!marks[i]?`<button class="cell ${mark}" data-do="${action}" data-cell="${i}" aria-label="${label}">${content}</button>`:`<span class="cell ${mark}${impact}" role="img" aria-label="${label}">${content}</span>`;
  }
  return `<section class="board ${action==='fire'?'target':''}"><h2>${safe(title)}</h2>${isOwn?`<div class="bar"><button type="button" data-do="toggle-ships" aria-pressed="${shipsHidden}">Hide ships</button></div>`:''}<div class="grid">${squares}</div></section>`;
}
function timer(label, deadline, limit=60){
  return `<p class="turn-timer">${label} <span data-deadline="${deadline}" data-limit="${limit}" role="timer"></span></p>`;
}
function intermissionTimer(){
  return view.nextRoundAt ? timer(view.final?'Final results in':'Next round starts in',view.nextRoundAt,30) : '';
}
function updateTimer(){
  for(const display of app.querySelectorAll('[data-deadline]')){
    const seconds=Math.min(Number(display.dataset.limit),Math.max(0,Math.ceil((Number(display.dataset.deadline)-Date.now()-clockOffset)/1000)));
    const value=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
    if(display.textContent!==value)display.textContent=value;
    display.parentElement.classList.toggle('urgent',seconds<=10);
  }
}
function matchScoreboard(){
  if (!view.scores) return '';
  const [you,opponent]=view.scores;
  const clock=view.matchEndsAt?timer('Match time left',view.matchEndsAt,480):'';
  return `<div class="bar"><p><strong>You</strong> · ${you.correct??0} correct · ${you.hits} hits · ${you.sunk} ships sunk</p><p><strong>${safe(view.opponent)}</strong> · ${opponent.hits} hits · ${opponent.sunk} ships sunk</p></div>${clock}`;
}
function fleetBoard(){
  return board({title:'Your fleet',fleet:view.own??[],marks:view.ownMarks,isOwn:true});
}
function waitingRoom(){
  const tournament=view.tournament===true;
  const points=tournament?`<section class="panel"><h2>League points</h2>
    <div class="table-scroll"><table><thead><tr><th scope="col">How you earn points</th><th scope="col">Points</th></tr></thead><tbody>
      <tr><th scope="row">Each correct answer, including against the computer</th><td>1</td></tr>
      <tr><th scope="row">Championship win against a pupil</th><td>5</td></tr>
      <tr><th scope="row">Round 1 win against the computer</th><td>5</td></tr>
      <tr><th scope="row">Consolation win</th><td>3</td></tr>
      <tr><th scope="row">Draw</th><td>3 per pupil</td></tr>
      <tr><th scope="row">Completed loss</th><td>2</td></tr>
    </tbody></table></div>
    <p class="muted">Match bonuses are added to your answer points. A later-round championship win against the computer earns answer points only. If the next round cuts a computer match short, you keep your answer points.</p>
  </section>`:'';
  const draws=tournament?`<section class="panel"><h2>What happens when time runs out?</h2>
    <p>If neither pupil has sunk the other fleet, the game compares:</p>
    <ol><li>Most correct answers</li><li>Most hits</li><li>Shortest total time spent on correct answers</li></ol>
    <p>If all three are tied, both pupils get 3 points for the draw. In the championship, a random draw decides who advances.</p>
    <p>Computer matches use hits at time up. A championship bye advances you regardless of the computer result.</p>
  </section>`:'';
  return `<section class="panel"><h1>Waiting for your teacher</h1>
    <p>${safe(view.name)} joined room <strong>${safe(session.code)}</strong>. ${view.count} joined.</p>
  </section>
  <section class="panel"><h2>How to play</h2><ol>
    <li><strong>Place your four ships in 60 seconds.</strong> Use Rotate to turn a ship and Lock fleet when you’re ready. Choose Auto-place and lock for a random fleet. The game places any remaining ships when the timer reaches zero.</li>
    <li><strong>Answer and fire in one 60-second turn.</strong> A correct answer unlocks a shot using the time still on the clock. A wrong answer or timeout passes play to your opponent.</li>
    <li><strong>Sink all four opposing ships to win.</strong> Use Hide ships on your board if you want to conceal your unhit ships from nearby classmates.</li>
  </ol>${tournament?'<p><strong>Tournament matches have an eight-minute clock</strong> once both fleets are ready. After all pupil matches finish, a 30-second countdown starts the next round or opens the final results.</p>':''}</section>
  ${points}${draws}`;
}
function createCalculator(){
  const form=document.createElement('form');
  form.className='panel business-calculator';
  form.innerHTML=`<h2>Calculator</h2>
    <label class="field">First number<input name="first" type="number" step="any" inputmode="decimal" required></label>
    <label class="field">Operation<select name="operation">
      <option value="add">+ Add</option><option value="subtract">− Subtract</option>
      <option value="multiply">× Multiply</option><option value="divide">÷ Divide</option>
      <option value="percent">% of</option>
    </select></label>
    <label class="field">Second number<input name="second" type="number" step="any" inputmode="decimal" required></label>
    <div class="bar"><button type="submit" class="primary">Calculate</button><button type="reset">Clear</button></div>
    <p><strong>Result</strong> <output aria-live="polite">—</output></p>`;
  const output=form.querySelector('output');
  form.addEventListener('submit',event=>{
    event.preventDefault();
    event.stopPropagation();
    const a=form.elements.first.valueAsNumber, b=form.elements.second.valueAsNumber;
    const operation=form.elements.operation.value;
    const operations={add:()=>a+b,subtract:()=>a-b,multiply:()=>a*b,divide:()=>a/b,percent:()=>a/100*b};
    const result=operations[operation]();
    output.textContent=operation==='divide'&&b===0?'Cannot divide by zero':
      Number.isFinite(result)?String(Number(result.toPrecision(12))):'Result out of range';
  });
  form.addEventListener('reset',()=>{output.textContent='—';});
  return form;
}
function player(){
  if(view.status==='complete')return `<section class="panel"><h1>Tournament complete</h1><p>Championship winner: <strong>${safe(view.champion)}</strong></p><p>Check the final league table on the teacher’s screen.</p></section>`;
  const roundLabel=view.round?`<p class="muted">Round ${view.round} · ${view.lane==='championship'?'Championship':'Consolation'}${view.bye?' · You advance by bye':''}${view.practice?' · Computer match':''}</p>`:'';
  if(view.status==='lobby')return waitingRoom();
  if((view.phase==='finished'&&view.round) || (view.practice&&view.nextRoundAt)){
    const title=view.bye?'You advance by bye':view.phase==='finished'?(view.draw?'Match drawn':view.won?'You won':'Your opponent won'):'Round ending';
    return `<section class="panel"><h1>${title}</h1>${roundLabel}${matchScoreboard()}${intermissionTimer() ||
      '<p>Waiting for the other matches to finish.</p>'}${view.bye?'<p>Your computer practice result does not affect your place in the championship.</p>':view.note&&view.phase==='finished'?`<p class="feedback">${safe(view.note)}</p>`:''}</section><div id="arcade-slot"></div>${view.own?`<div class="fleet-review">${fleetBoard()}</div>`:''}`;
  }
  if(view.phase==='placement'){
    if(view.ready)return `<section class="panel"><h1>Fleet locked</h1>${roundLabel}<p>Waiting for ${safe(view.opponent)} to place their ships.</p>${timer('Placement time left',view.deadline)}</section>${fleetBoard()}`;
    const step=placements.length;
    return `<section class="panel"><h1>Place your fleet</h1>${roundLabel}${timer('Placement time left',view.deadline)}<p>Opponent: ${safe(view.opponent)}</p><p>${step<4?`Place your ${names[step]} (${lengths[step]} squares).`:'Your fleet is ready to lock.'}</p><div class="bar"><button data-do="rotate">${vertical?'Vertical':'Horizontal'} · Rotate</button><button data-do="undo" ${step?'':'disabled'}>Undo ship</button><button data-do="auto">Auto-place and lock</button><button class="primary" data-do="lock" ${step===4?'':'disabled'}>Lock fleet</button></div></section>`+
      board({title:'Your board',fleet:placements.map((s,i)=>cells(s,lengths[i])),action:step<4?'position':'',isOwn:true});
  }
  const question=view.question;
  const showCalculator=view.phase!=='finished'&&['eduqas','edexcel'].includes(view.course);
  const title=view.phase==='finished'?(view.draw?'Match drawn':view.won?'You won':'Your opponent won'):view.mine?(view.phase==='fire'?'Choose a square':'Your turn'):`${view.opponent}’s turn`;
  return `${showCalculator?'<div class="business-play-layout">':''}<section class="panel"><h1>${safe(title)}</h1>${roundLabel}${matchScoreboard()}${view.phase==='finished'?'':timer('Turn time left',Math.min(view.deadline,view.matchEndsAt??Infinity))}${view.note?`<p class="feedback">${safe(view.note)}</p>`:''}${question?`<p class="muted">${safe(question.topic)}</p><h2>${safe(question.prompt)}</h2><div class="answers">${question.options.map((option,i)=>`<button data-do="answer" data-choice="${i}">${'ABCD'[i]}. ${safe(option)}</button>`).join('')}</div>`:''}</section>
    ${showCalculator?'<aside id="calculator-slot" aria-label="Business calculator"></aside></div>':''}
    <p class="muted">🔥 Hit &nbsp; <span class="legend-miss">✕</span> Miss &nbsp; <span class="legend-sunk" aria-hidden="true">🔥</span> Sunk</p>
    <div class="boards">${fleetBoard()}${board({title:view.opponent,marks:view.enemyMarks,action:view.mine&&view.phase==='fire'?'fire':''})}</div>`;
}
function render(){
  const focused=document.activeElement;
  const id=focused?.dataset.do, cell=focused?.dataset.cell??'', choice=focused?.dataset.choice??'';
  leave.hidden=isDisplay||!session;
  const course=view?.course ?? selectedCourse;
  courseLabel.textContent=course ? (courses[course].board ?? courses[course].title) : '';
  const scrollPositions=['.championship-scroll','.table-scroll'].map(selector=>[selector,app.querySelector(selector)?.scrollLeft]);
  app.innerHTML=isDisplay?leaderboardDisplay():!session?welcome():!view?'<p>Connecting to room…</p>':session.role==='teacher'?teacher():player();
  for(const [selector,left] of scrollPositions){
    const region=app.querySelector(selector);
    if(region&&left)region.scrollLeft=left;
  }
  const calculatorSlot=app.querySelector('#calculator-slot');
  if(calculatorSlot){
    calculator ??= createCalculator();
    calculatorSlot.append(calculator);
    if(calculator.contains(focused))focused.focus({preventScroll:true});
  }
  const slot=app.querySelector('#arcade-slot');
  if(arcade&&(!slot||arcadeRound!==view?.round)){
    arcade.dispose();
    arcade=null;
  }
  if(slot){
    if(!arcade){arcade=createArcade();arcadeRound=view.round;}
    slot.append(arcade.element);
    if(arcade.element.contains(focused))focused.focus({preventScroll:true});
  }
  updateTimer();
  if(id){
    const next=[...app.querySelectorAll('[data-do]')].find(el=>el.dataset.do===id && (el.dataset.cell??'')===cell && (el.dataset.choice??'')===choice);
    if(next) next.focus();
    else {const title=app.querySelector('h1');if(title){title.tabIndex=-1;title.focus();}}
  }
}
app.addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(event.target);
  if(event.target.id==='create'){
    const mode=data.get('mode');
    if(mode!=='tournament'&&mode!=='single'){
      event.target.reportValidity();
      return;
    }
    run('create',{course:selectedCourse,topics:data.getAll('topics'),tournament:mode==='tournament'});
  }
  if(event.target.id==='join')run('join',{code:data.get('code').trim().toUpperCase(),name:data.get('nickname')});
});
app.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.do==='toggle-ships'){
    shipsHidden=!shipsHidden;
    session.shipsHidden=shipsHidden;
    save(key,JSON.stringify(session));
    render();
    return;
  }
  if(busy)return;
  if (button.dataset.course || button.hasAttribute('data-change-course')) {
    const joinFields = new FormData(app.querySelector('#join'));
    selectedCourse = button.dataset.course ?? null;
    render();
    for (const [name,value] of joinFields) app.querySelector(`#join [name="${name}"]`).value=value;
    app.querySelector(selectedCourse ? '#course-heading' : '[data-course]').focus();
    return;
  }
  if(button.dataset.filter){
    const filter=button.dataset.filter;
    app.querySelectorAll('[name=topics]').forEach(input=>input.checked=filter==='all'||input.value.startsWith(filter));
    return;
  }
  const action=button.dataset.do;
  if(action==='display-link')return run(action);
  if(action==='start')return run(action);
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
  if(action==='undo')return run('draft',{placements:placements.slice(0,-1)});
  if(action==='position'){
    const ship={start:Number(button.dataset.cell),vertical};
    const squares=cells(ship,lengths[placements.length]);
    if(!squares.length || squares.some(cell=>placements.some((s,i)=>cells(s,lengths[i]).includes(cell)))){
      status.textContent='That ship would overlap or extend past the board.';
      return;
    }
    return run('draft',{placements:[...placements,ship]});
  }
});
render();
function refreshRoom(){
  if(session&&!displayEnded)run(isDisplay?'display':'state');
}
refreshRoom();
setInterval(updateTimer,200);
setInterval(()=>{if(session && !document.hidden && (isDisplay||view?.status!=='complete') && (view?.phase!=='finished'||view?.round))refreshRoom();},2200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRoom();});
