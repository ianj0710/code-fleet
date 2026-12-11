import {bank} from './questions.js';
import {courses, topicKey} from './public/topics.js';

const lengths = [5, 4, 3, 2];
const size = 7;
const phaseLimit = 60_000;
const tournamentMatchLimit = 8 * 60_000;
const intermissionLimit = 30_000;
const lifetime = 8 * 60 * 60 * 1000;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const reply = (data, status = 200) => Response.json(data, {
  status, headers: {'Cache-Control': 'no-store'}
});
const fail = (message, status = 400) => reply({error:message}, status);
const token = () => crypto.randomUUID();
const randomInt = max => {
  const data = new Uint32Array(1);
  do crypto.getRandomValues(data); while (data[0] >= 4294967296 - (4294967296 % max));
  return data[0] % max;
};
function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return fail('Use POST.', 405);
    if (request.headers.get('origin') && request.headers.get('origin') !== url.origin)
      return fail('Use the game from its own site.', 403);
    // Bound the request before parsing, including requests without Content-Length.
    const reader = request.body?.getReader();
    let body = '', bytes = 0;
    if (reader) {
      const decoder = new TextDecoder();
      while (true) {
        const {value,done} = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 8192) { await reader.cancel(); return fail('Request too large.', 413); }
        body += decoder.decode(value,{stream:true});
      }
      body += decoder.decode();
    }
    try { const parsed = JSON.parse(body); if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw Error(); }
    catch { return fail('Invalid request.'); }
    if (url.pathname === '/api/create') {
      for (let attempt = 0; attempt < 4; attempt++) {
        const code = Array.from({length:7}, () => alphabet[randomInt(alphabet.length)]).join('');
        const response = await env.ROOMS.getByName(code).fetch('https://room/create', {method:'POST',body:JSON.stringify({...JSON.parse(body),code})});
        if (response.status !== 409) return response;
      }
      return fail('Could not generate a code. Try again.', 503);
    }
    const route = url.pathname.match(/^\/api\/([A-HJ-NP-Z2-9]{7})\/(join|state|start|next|draft|place|answer|fire|close|display-link|display)$/);
    if (!route) return fail('Room not found.', 404);
    return env.ROOMS.getByName(route[1]).fetch('https://room/' + route[2], {method:'POST',body});
  }
};

function cellsFor(start, length, vertical) {
  if (!Number.isInteger(start) || start < 0 || start >= size*size) return [];
  if ((vertical ? Math.floor(start/size) : start%size) + length > size) return [];
  return Array.from({length}, (_,i) => start + i * (vertical ? size : 1));
}
function fleetFrom(placements, partial = false) {
  if (!Array.isArray(placements) || placements.length > lengths.length ||
      (!partial && placements.length !== lengths.length)) return null;
  const fleet = placements.map((ship,i) => typeof ship?.vertical === 'boolean'
    ? cellsFor(ship.start,lengths[i],ship.vertical) : []);
  const cells = fleet.flat();
  return fleet.every((ship,i) => ship.length === lengths[i]) && new Set(cells).size === cells.length ? fleet : null;
}
function completeFleet(fleet = []) {
  if (fleet.length === lengths.length) return fleet;
  const occupied = new Set(fleet.flat());
  const length = lengths[fleet.length];
  const options = Array.from({length:98},(_,i)=>cellsFor(Math.floor(i/2),length,Boolean(i%2)))
    .filter(ship=>ship.length && ship.every(cell=>!occupied.has(cell)));
  for (const ship of shuffle(options)) {
    const completed = completeFleet([...fleet,ship]);
    if (completed) return completed;
  }
  return null;
}
function randomFleet() { return completeFleet(); }
const sunk = (ship, shots) => ship.every(cell=>shots.includes(cell));
function marks(fleet, shots) {
  return Object.fromEntries(shots.map(cell=>{
    const ship = fleet.find(candidate=>candidate.includes(cell));
    return [cell,ship ? sunk(ship,shots) ? 'sunk' : 'hit' : 'miss'];
  }));
}
function matchScores(match) {
  return [1, 0].map(side => {
    const fleet = match.fleets[side] ?? [];
    const hits = new Set(match.shots[side]);
    return {
      correct: match.correctAnswers?.[1-side] ?? 0,
      shots: hits.size,
      hits: fleet.flat().filter(cell=>hits.has(cell)).length,
      sunk: fleet.filter(ship=>ship.every(cell=>hits.has(cell))).length
    };
  });
}
function finishTimedMatch(match) {
  const [a,b] = matchScores(match);
  const comparableAnswers = scored(match);
  const correctLead = comparableAnswers ? a.correct-b.correct : 0;
  const hitLead = a.hits-b.hits;
  const [first,second] = match.answerTimes ?? [];
  const speedLead = comparableAnswers && first?.count===a.correct && second?.count===b.correct
    ? second.ms-first.ms : 0;
  const lead = correctLead || hitLead || speedLead;
  match.draw = lead===0;
  const needsAdvancement = match.lane==='championship' && scored(match);
  match.winner = match.draw ? (needsAdvancement ? randomInt(2) : null) : (lead > 0 ? 0 : 1);
  match.phase = 'finished';
  match.impact = null;
  if (match.draw) {
    match.note = needsAdvancement
      ? `Time is up. Match drawn. ${match.names[match.winner]} advances by random draw.`
      : 'Time is up. Match drawn.';
  } else {
    const reason = correctLead ? 'correct answers' : hitLead ? 'hits' : 'faster correct answers';
    match.note = `Time is up. ${match.names[match.winner]} won on ${reason}.`;
  }
  match.revision++;
}
function nextQuestion(room, match) {
  const eligible = bank.map((q,i)=>room.topics.includes(q.topic)?i:-1).filter(i=>i>=0);
  let unused = eligible.filter(i=>!match.used.includes(i));
  if (!unused.length) { match.used = []; unused = eligible.filter(i=>i!==match.question); }
  const pupil = room.tournament && room.players.find(p=>p.id===match.ids[match.turn]);
  const fresh = pupil ? unused.filter(i=>!pupil.seen?.includes(i)) : unused;
  const deck = fresh.length ? fresh : unused.length ? unused : eligible;
  match.question = deck[randomInt(deck.length)];
  match.used.push(match.question);
  if (pupil && !pupil.seen?.includes(match.question)) (pupil.seen ??= []).push(match.question);
  match.options = shuffle(bank[match.question].options);
  match.phase = 'question';
  const now = Date.now();
  if (room.tournament) match.endsAt ??= now + tournamentMatchLimit;
  match.deadline = now + phaseLimit;
}
function shoot(match, index) {
  const opponent = 1 - match.turn;
  match.shots[opponent].push(index);
  const result = marks(match.fleets[opponent],match.shots[opponent])[index];
  const coord = String.fromCharCode(65+index%size)+(Math.floor(index/size)+1);
  match.note = `${match.names[match.turn]} fired at ${coord}: ${result==='sunk'?'ship sunk':result}.`;
  match.impact = {side:opponent,index};
  if (match.fleets[opponent].every(ship=>sunk(ship,match.shots[opponent]))) {
    match.phase = 'finished';
    match.winner = match.turn;
  } else match.turn = opponent;
}
function advance(room,match) {
  if (match.phase === 'finished') return;
  if (match.ids[match.turn] === null) {
    const available = Array.from({length:49},(_,i)=>i).filter(i=>!match.shots[0].includes(i));
    const previous = match.note;
    shoot(match,available[randomInt(available.length)]);
    match.note = previous + ' ' + match.note;
  }
  if (match.phase !== 'finished') nextQuestion(room,match);
}
function expire(room, match, now) {
  if (match.phase === 'finished') return false;
  if (match.endsAt && now >= match.endsAt) { finishTimedMatch(match); return true; }
  if (!match.deadline) { match.deadline = now + phaseLimit; return true; }
  if (now < match.deadline) return false;
  match.impact = null;
  if (match.phase === 'placement') {
    match.fleets = match.fleets.map((fleet,side)=>fleet ?? completeFleet(fleetFrom(match.drafts?.[side] ?? [],true)));
    match.note = 'Placement time expired. Remaining ships were placed automatically.';
    advance(room,match);
  } else {
    match.note = match.phase === 'fire'
      ? `${match.names[match.turn]} ran out of time to fire.`
      : `${match.names[match.turn]} ran out of time to answer. Correct answer: ${bank[match.question].answer}.`;
    match.turn = 1 - match.turn;
    advance(room,match);
  }
  match.revision++;
  return true;
}
function makeMatch(a,b,lane=null,bye=false) {
  return {
    ids:[a.id,b?.id??null],names:[a.name,b?.name??'Computer'],lane,bye,
    fleets:[null,b?null:randomFleet()],shots:[[],[]],used:[],question:null,
    phase:'placement',turn:b?randomInt(2):0,revision:0,note:'',impact:null,
    drafts:[[],[]],deadline:Date.now()+phaseLimit
  };
}
function pair(players,lane,byeId=null) {
  const waiting = players.filter(p=>p.id!==byeId);
  const matches = [];
  for(let i=0;i<waiting.length;i+=2) matches.push(makeMatch(waiting[i],waiting[i+1],lane));
  if(byeId) matches.push(makeMatch(players.find(p=>p.id===byeId),null,lane,true));
  return matches;
}
const scored = match=>match.ids[1]!==null;
const championshipBye = match=>match.lane==='championship'&&!scored(match);
const roundReady = room=>room.matches.filter(scored).every(m=>m.phase==='finished');
function matchSummary(m) {
  return {names:m.names,lane:m.lane,bye:championshipBye(m),practice:!scored(m),phase:m.phase,draw:m.draw===true,
    winner:championshipBye(m)?m.names[0]:m.phase==='finished'&&m.winner!==null?m.names[m.winner]:null,
    placementEndsAt:m.phase==='placement'?m.deadline:undefined,
    matchEndsAt:m.phase!=='finished'?m.endsAt:undefined};
}
function standings(room) {
  const scores = Object.fromEntries(room.players.map(p=>[p.id,{name:p.name,played:0,wins:0,points:0,correct:0,shots:0,hits:0,sunk:0}]));
  const tally = (matches,round)=>{
    for (const m of matches) {
      const totals = m.scores ?? (m.fleets ? matchScores(m) : null);
      m.ids.forEach((id,i)=>{
        if (id===null) return;
        const entry=scores[id];
        const correct=totals?.[i].correct??0;
        entry.correct+=correct;
        entry.points+=correct;
        entry.shots+=totals?.[i].shots??0;
        entry.hits+=totals?.[i].hits??0;
        entry.sunk+=totals?.[i].sunk??0;
        if (m.phase!=='finished') return;
        entry.played++;
        if (m.draw) entry.points+=3;
        else if (i!==m.winner) entry.points+=2;
        else {
          entry.wins++;
          if (m.lane==='consolation') entry.points+=3;
          else if (scored(m)||round===1) entry.points+=5;
        }
      });
    }
  };
  for (const previous of room.history) tally(previous.matches,previous.number);
  if(room.status!=='complete') tally(room.matches,room.round);
  return Object.values(scores).sort((a,b)=>b.points-a.points||b.hits-a.hits||b.sunk-a.sunk||a.name.localeCompare(b.name));
}
function beginRound(room, contenders, previous) {
  let championshipBye=null;
  if(contenders.length%2) {
    const byeTotals = Object.fromEntries(contenders.map(p=>[p.id,0]));
    for(const round of room.history) {
      for(const match of round.matches) if(match.bye && Object.hasOwn(byeTotals,match.ids[0])) byeTotals[match.ids[0]]++;
    }
    championshipBye=shuffle(contenders).sort((a,b)=>byeTotals[a.id]-byeTotals[b.id])[0].id;
  }
  const contenderIds=new Set(contenders.map(p=>p.id));
  const wonLast=new Set(previous.filter(m=>scored(m)&&m.phase==='finished'&&!m.draw&&m.lane==='consolation').map(m=>m.ids[m.winner]));
  const consolation=shuffle(room.players.filter(p=>!contenderIds.has(p.id))).sort((a,b)=>Number(wonLast.has(b.id))-Number(wonLast.has(a.id)));
  room.matches=[...pair(contenders,'championship',championshipBye),...pair(consolation,'consolation')];
}
function finishRound(room) {
  const previous=room.matches;
  const winners = previous.filter(m=>m.lane==='championship').map(m=>m.ids[championshipBye(m)?0:m.winner]);
  const summary = previous.map(m=>{
    const {winner:result,placementEndsAt,matchEndsAt,...details}=matchSummary(m);
    return {...details,phase:!scored(m)&&m.phase!=='finished'?'closed':m.phase,
      ids:m.ids,winner:m.winner,result,scores:matchScores(m)};
  });
  room.history.push({number:room.round,matches:summary});
  if(winners.length===1) {
    room.champion=room.players.find(p=>p.id===winners[0]).name;
    room.status='complete';
    room.matches=[];
    return;
  }
  room.round++;
  beginRound(room,winners.map(id=>room.players.find(p=>p.id===id)),previous);
}
function updateTournament(room, now) {
  if (!room.tournament || room.status !== 'playing') return false;
  if (room.nextRoundAt) {
    if (now < room.nextRoundAt) return false;
    delete room.nextRoundAt;
    finishRound(room);
  } else {
    if (!roundReady(room)) return false;
    room.nextRoundAt = now + intermissionLimit;
  }
  return true;
}
const isFinalRound = room => room.matches.filter(m=>m.lane==='championship').length === 1;
async function saveRoom(storage, room) {
  await storage.put('room',room);
  const matchAlarms = (room.status==='playing'&&room.tournament ? room.matches : [])
    .filter(match=>match.phase!=='finished')
    .map(match=>match.phase==='placement'?match.deadline:match.endsAt)
    .filter(Number.isFinite);
  const alarmAt = Math.min(room.nextRoundAt ?? room.expires, room.expires, ...matchAlarms);
  if (await storage.getAlarm() !== alarmAt) await storage.setAlarm(alarmAt);
}
function teacherView(room) {
  const view={course:room.course??'ocr',status:room.status,players:room.players.map(p=>p.name),matches:room.matches.map(matchSummary),tournament:room.tournament};
  if(!room.tournament || room.status==='lobby') return view;
  const rounds=room.history.map(r=>({number:r.number,matches:r.matches.map(({ids,winner,result,...publicMatch})=>({...publicMatch,winner:result}))}));
  if(room.status!=='complete') rounds.push({number:room.round,matches:view.matches});
  const final=isFinalRound(room);
  return {...view,rounds,round:room.round,champion:room.champion,table:standings(room),
    nextRoundAt:room.nextRoundAt,final};
}
function playerView(room, player) {
  const course = room.course ?? 'ocr';
  const match = room.matches.find(game=>game.ids.includes(player.id));
  if (!match) return {course,status:room.status,tournament:room.tournament,count:room.players.length,name:player.name,champion:room.champion};
  const side = match.ids.indexOf(player.id), other = 1 - side;
  const own = match.fleets[side], enemy = match.fleets[other];
  const scores = room.tournament ? matchScores(match) : null;
  const view = {
    course,status:room.status,name:player.name,opponent:match.names[other],
    round:room.round,nextRoundAt:room.nextRoundAt,final:room.nextRoundAt?isFinalRound(room):undefined,
    lane:match.lane,practice:!scored(match),bye:championshipBye(match),
    phase:match.phase,revision:match.revision,mine:match.turn===side,
    matchEndsAt:match.phase==='finished'?null:match.endsAt,
    scores:scores?[scores[side],scores[other]]:undefined,
    deadline:match.phase==='finished'?null:match.deadline,draft:match.phase==='placement'?match.drafts?.[side]??[]:undefined,
    ready:Boolean(own),own,ownMarks:own?marks(own,match.shots[side]):{},
    enemyMarks:enemy?marks(enemy,match.shots[other]):{},
    note:match.note,impact:match.impact && {...match.impact,own:match.impact.side===side},
    draw:match.draw===true,
    won:match.phase==='finished'&&!match.draw&&match.winner===side
  };
  if(match.phase==='question' && view.mine) {
    const {prompt,topic} = bank[match.question];
    const id = topic.slice(topic.indexOf(':') + 1);
    view.question={prompt,topic:`${id} ${courses[course].topics[id]}`,options:match.options};
  }
  return view;
}
export class Room {
  constructor(ctx) { this.ctx = ctx; }
  async fetch(request) {
    const action = new URL(request.url).pathname.slice(1);
    const data = await request.json();
    return this.ctx.blockConcurrencyWhile(async () => {
      const storage=this.ctx.storage;
      let room=await storage.get('room');
      if (action==='create') {
        if (room) return fail('Code already in use.',409);
        const course = data.course ?? 'ocr';
        if (typeof course !== 'string' || !Object.hasOwn(courses, course)) return fail('Choose a course.');
        const {topics} = courses[course];
        const selected = Array.isArray(data.topics) ? [...new Set(data.topics.filter(id=>typeof id==='string'&&Object.hasOwn(topics,id)))] : [];
        const allowed = selected.map(id=>topicKey(course, id));
        if (!allowed.length) return fail('Select at least one topic.');
        room={code:data.code,host:token(),course,topics:allowed,status:'lobby',players:[],matches:[],
          tournament:data.tournament===true,history:[],expires:Date.now()+lifetime};
        await storage.setAlarm(room.expires);
        await storage.put('room',room);
        return reply({code:room.code,token:room.host,role:'teacher'});
      }
      if (!room || Date.now()>=room.expires || room.status==='closed') return fail('This room has closed or expired.',404);
      if (action==='join') {
        if (room.status!=='lobby') return fail('Matches have already started.',409);
        if (room.players.length>=40) return fail('This room is full.',409);
        const name=typeof data.name==='string'?data.name.trim().slice(0,24):'';
        if (!name) return fail('Enter your initials.');
        if (room.players.some(p=>p.name.toLowerCase()===name.toLowerCase())) return fail('Those initials are already in use. Add a number and try again.',409);
        const player={name,id:token(),token:token()};
        room.players.push(player);
        await storage.put('room',room);
        return reply({code:room.code,token:player.token,role:'player'});
      }
      const host=data.token===room.host;
      const player=room.players.find(p=>p.token===data.token);
      if (action==='display-link') {
        if (!host || !room.tournament) return fail('Only the tournament host can create a display link.',403);
        if (!room.displayToken) {
          room.displayToken=token();
          await storage.put('room',room);
        }
        return reply({displayToken:room.displayToken});
      }
      if (action==='display') {
        if (!room.displayToken || data.token!==room.displayToken) return fail('This leaderboard link is invalid.',403);
        return reply(teacherView(room));
      }
      if (!host && !player) return fail('This browser does not have a room session.',403);
      const snapshot=()=>host?teacherView(room):playerView(room,player);
      const now=Date.now();
      let expired = false;
      for (const match of room.matches) if (expire(room,match,now)) expired = true;
      const changed=updateTournament(room,now);
      if (changed || expired) await saveRoom(storage,room);
      if (action==='state') return reply(snapshot());
      if (host && action==='close') {
        await saveRoom(storage,{status:'closed',expires:room.expires});
        return reply({status:'closed'});
      }
      if (host && action==='start') {
        const minimum=room.tournament?2:1;
        if (room.status!=='lobby' || room.players.length<minimum) return fail(`Wait for at least ${minimum} pupil(s) to join.`,409);
        const order=shuffle(room.players);
        if(room.tournament) {
          room.round=1;
          beginRound(room,order,[]);
        } else room.matches=pair(order,null);
        room.status='playing';
      } else if (host && action==='next') {
        return fail('The tournament advances automatically after the countdown.',409);
      } else if (player && room.status==='playing') {
        const match=room.matches.find(m=>m.ids.includes(player.id));
        const side=match.ids.indexOf(player.id);
        if(data.revision!==match.revision || (room.tournament && data.round!==room.round)) return fail('The match has moved on. Please try again.',409);
        if (action==='draft' && match.phase==='placement' && !match.fleets[side]) {
          const partial = fleetFrom(data.placements,true);
          if (!partial || !completeFleet(partial)) return fail('Leave enough room for all four ships.');
          match.drafts ??= [[],[]];
          match.drafts[side]=data.placements;
        } else if (action==='place' && match.phase==='placement' && !match.fleets[side]) {
          const fleet=data.auto===true?randomFleet():fleetFrom(data.placements);
          if (!fleet) return fail('Place all four ships within the board without overlapping.');
          match.fleets[side]=fleet;
          if(match.fleets.every(Boolean)) nextQuestion(room,match);
        } else if (side===match.turn && action==='answer' && match.phase==='question') {
          if (!Number.isInteger(data.choice) || !match.options[data.choice]) return fail('Choose an answer.');
          const q=bank[match.question];
          const correct=match.options[data.choice]===q.answer;
          match.note=correct?`Correct. ${q.explanation}`:`${player.name} missed the question. Correct answer: ${q.answer}. ${q.explanation}`;
          match.impact=null;
          if(correct) {
            const answers=match.correctAnswers ??= [0,0];
            answers[side]++;
            const times=match.answerTimes ??= [{ms:0,count:0},{ms:0,count:0}];
            times[side].ms+=Math.max(0,now-(match.deadline-phaseLimit));
            times[side].count++;
            match.phase='fire';
          }
          else {match.turn=1-side;advance(room,match);}
        } else if (side===match.turn && action==='fire' && match.phase==='fire') {
          const i=data.index;
          if(!Number.isInteger(i)||i<0||i>=49||match.shots[1-side].includes(i)) return fail('Choose an unplayed square.');
          shoot(match,i);
          advance(room,match);
        } else return fail('That action is unavailable now.',409);
        match.revision++;
      } else return fail('That action is unavailable now.',409);
      updateTournament(room,Date.now());
      await saveRoom(storage,room);
      return reply(snapshot());
    });
  }
  async alarm() {
    await this.ctx.blockConcurrencyWhile(async () => {
      const storage=this.ctx.storage;
      const room=await storage.get('room');
      const now=Date.now();
      if (!room || now>=room.expires) {
        await storage.deleteAll();
        return;
      }
      for (const match of room.matches ?? []) expire(room,match,now);
      updateTournament(room,now);
      await saveRoom(storage,room);
    });
  }
}
