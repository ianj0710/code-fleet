import { topics, bank } from './questions.js';

const lengths = [5, 4, 3, 2];
const size = 7;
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
    const route = url.pathname.match(/^\/api\/([A-HJ-NP-Z2-9]{7})\/(join|state|start|place|answer|fire|close)$/);
    if (!route) return fail('Room not found.', 404);
    return env.ROOMS.getByName(route[1]).fetch('https://room/' + route[2], {method:'POST',body});
  }
};

function cellsFor(start, length, vertical) {
  if (!Number.isInteger(start) || start < 0 || start >= size*size) return [];
  if ((vertical ? Math.floor(start/size) : start%size) + length > size) return [];
  return Array.from({length}, (_,i) => start + i * (vertical ? size : 1));
}
function fleetFrom(placements) {
  if (!Array.isArray(placements) || placements.length !== lengths.length) return null;
  const fleet = placements.map((ship,i) => typeof ship?.vertical === 'boolean'
    ? cellsFor(ship.start,lengths[i],ship.vertical) : []);
  const cells = fleet.flat();
  return fleet.every((ship,i) => ship.length === lengths[i]) && new Set(cells).size === cells.length ? fleet : null;
}
function randomFleet() {
  const fleet = [];
  for (const length of lengths) {
    const options = Array.from({length:98},(_,i)=>cellsFor(Math.floor(i/2),length,Boolean(i%2)))
      .filter(ship=>ship.length && ship.every(cell=>!fleet.flat().includes(cell)));
    if (!options.length) return randomFleet();
    fleet.push(options[randomInt(options.length)]);
  }
  return fleet;
}
const sunk = (ship, shots) => ship.every(cell=>shots.includes(cell));
function marks(fleet, shots) {
  return Object.fromEntries(shots.map(cell=>{
    const ship = fleet.find(candidate=>candidate.includes(cell));
    return [cell,ship ? sunk(ship,shots) ? 'sunk' : 'hit' : 'miss'];
  }));
}
function nextQuestion(room, match) {
  const eligible = bank.map((q,i)=>room.topics.includes(q.topic)?i:-1).filter(i=>i>=0);
  let unused = eligible.filter(i=>!match.used.includes(i));
  if (!unused.length) { match.used = []; unused = eligible.filter(i=>i!==match.question); }
  const deck = unused.length ? unused : eligible;
  match.question = deck[randomInt(deck.length)];
  match.used.push(match.question);
  match.options = shuffle(bank[match.question].options);
  match.phase = 'question';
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
function playerView(room, player) {
  const match = room.matches.find(game=>game.ids.includes(player.id));
  if (!match) return {status:room.status,count:room.players.length,name:player.name};
  const side = match.ids.indexOf(player.id), other = 1 - side;
  const own = match.fleets[side], enemy = match.fleets[other];
  const view = {
    status:room.status,name:player.name,opponent:match.names[other],
    phase:match.phase,revision:match.revision,mine:match.turn===side,
    ready:Boolean(own),own,ownMarks:own?marks(own,match.shots[side]):{},
    enemyMarks:enemy?marks(enemy,match.shots[other]):{},
    note:match.note,impact:match.impact && {...match.impact,own:match.impact.side===side},
    won:match.phase==='finished'&&match.winner===side
  };
  if(match.phase==='question' && view.mine) {
    const {prompt,topic} = bank[match.question];
    view.question={prompt,topic:`${topic} ${topics[topic]}`,options:match.options};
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
        const allowed=Array.isArray(data.topics)?[...new Set(data.topics.filter(id=>typeof id==='string'&&Object.hasOwn(topics,id)))]:[];
        if (!allowed.length) return fail('Select at least one topic.');
        room={code:data.code,host:token(),topics:allowed,status:'lobby',players:[],matches:[],expires:Date.now()+lifetime};
        await storage.setAlarm(room.expires);
        await storage.put('room',room);
        return reply({code:room.code,token:room.host,role:'teacher'});
      }
      if (!room || Date.now()>=room.expires || room.status==='closed') return fail('This room has closed or expired.',404);
      if (action==='join') {
        if (room.status!=='lobby') return fail('Matches have already started.',409);
        if (room.players.length>=40) return fail('This room is full.',409);
        const name=typeof data.name==='string'?data.name.trim().slice(0,24):'';
        if (!name) return fail('Enter a nickname.');
        if (room.players.some(p=>p.name.toLowerCase()===name.toLowerCase())) return fail('That nickname is already in use.',409);
        const player={name,id:token(),token:token()};
        room.players.push(player);
        await storage.put('room',room);
        return reply({code:room.code,token:player.token,role:'player'});
      }
      const host=data.token===room.host;
      const player=room.players.find(p=>p.token===data.token);
      if (!host && !player) return fail('This browser does not have a room session.',403);
      const snapshot=()=>host?{
        status:room.status,players:room.players.map(p=>p.name),
        matches:room.matches.map(m=>({names:m.names,phase:m.phase,winner:m.phase==='finished'?m.names[m.winner]:null}))
      }:playerView(room,player);
      if (action==='state') return reply(snapshot());
      if (host && action==='close') {
        await storage.put('room',{status:'closed',expires:room.expires});
        return reply({status:'closed'});
      }
      if (host && action==='start') {
        if (room.status!=='lobby' || !room.players.length) return fail('Wait for at least one pupil to join.',409);
        const order=shuffle(room.players);
        for(let i=0;i<order.length;i+=2) {
          const a=order[i],b=order[i+1];
          room.matches.push({
            ids:[a.id,b?.id??null],names:[a.name,b?.name??'Computer'],
            fleets:[null,b?null:randomFleet()],shots:[[],[]],used:[],question:null,
            phase:'placement',turn:b?randomInt(2):0,revision:0,note:'',impact:null
          });
        }
        room.status='playing';
      } else if (player && room.status==='playing') {
        const match=room.matches.find(m=>m.ids.includes(player.id));
        const side=match.ids.indexOf(player.id);
        if(data.revision!==match.revision) return fail('The match has moved on. Please try again.',409);
        if (action==='place' && match.phase==='placement' && !match.fleets[side]) {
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
          if(correct) match.phase='fire';
          else {match.turn=1-side;advance(room,match);}
        } else if (side===match.turn && action==='fire' && match.phase==='fire') {
          const i=data.index;
          if(!Number.isInteger(i)||i<0||i>=49||match.shots[1-side].includes(i)) return fail('Choose an unplayed square.');
          shoot(match,i);
          advance(room,match);
        } else return fail('That action is unavailable now.',409);
        match.revision++;
      } else return fail('That action is unavailable now.',409);
      await storage.put('room',room);
      return reply(snapshot());
    });
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
