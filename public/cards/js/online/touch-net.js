/* טאצ׳ between two phones. The table is a room under rooms/CODE, beside the rooms of whist, marked meta/game = 'touch'
   (the same path, so the database rules that are installed already allow it).
     players/0, players/1   {name, joined, present, look}
     game                   {v, state, ev}: the whole game as text, one version after another. ev says what was done last.
     vote                   {by, at}: a new game in the middle of one is asked for; {no, at}: it was refused
   Nobody runs the game for the other: each move is a transaction that plays it on the newest state, so a move and a call of
   "טאצ׳!" that come together are settled by the order in which they reach the server. No screen here: see js/ui/touch-view.js. */
(function(){
"use strict";
const CONFIG = { // the same project as whist.html and sheshiyot.html
  apiKey: "AIzaSyDPyCNI4MQMgb1kfvEaQFK5Ss86bq8t_4A",
  authDomain: "whist-45d5e.firebaseapp.com",
  databaseURL: "https://whist-45d5e-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "whist-45d5e",
  storageBucket: "whist-45d5e.firebasestorage.app",
  messagingSenderId: "415893241295",
  appId: "1:415893241295:web:937158fd82c89283e8e6ba"
};
const R = window.TouchRules, SESSION = 'touch_online_session_v1', STALE = 30*60*1000, KEEP = 6*60*60*1000;
const load = src => new Promise((ok, no)=>{ const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ()=>no(new Error('network')); document.head.append(s); });
const same = (a, b) => String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
let db = null, ref = null, code = '', seat = 0, offs = [], H = null, pending = 0, newest = null;

async function connect(){
  if(db) return;
  if(!window.firebase || !firebase.database){ await load('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js'); await load('https://www.gstatic.com/firebasejs/9.23.0/firebase-database-compat.js'); }
  db = firebase.initializeApp(CONFIG, 'cards-touch').database();
}
const val = async (r, ms) => (await UI.net(r.once('value'), ms)).val();
const room = c => db.ref('rooms/'+c);
const isTouch = d => !!(d && d.meta && d.meta.game==='touch');
function listen(r, f){ const h = r.on('value', s=>f(s.val()), e=>{ console.error('touch listener', e); H.trouble(e); }); offs.push(()=>r.off('value', h)); }
function session(){ try{ const s = JSON.parse(localStorage.getItem(SESSION)||'null'); return s && s.code && Date.now()-s.at<KEEP ? s : null; }catch(e){ return null; } }
function forget(){ try{ localStorage.removeItem(SESSION); }catch(e){} }

// Everyone sees the table from their own side: for seat 1 the state is turned around on the way in and out.
const mine = text => { const s = JSON.parse(text); return seat===1 ? R.flip(s) : s; };
const theirs = s => JSON.stringify(seat===1 ? R.flip(s) : s);

/* h: players(list by seat), game(state, ev, isMine), vote(v), trouble(error), gone() */
function enter(c, s, name, h){
  stop();
  ref = room(c); code = c; seat = s; H = h; newest = null;
  try{ localStorage.setItem(SESSION, JSON.stringify({code:c, seat:s, name, at:Date.now()})); }catch(e){}
  const here = ref.child('players/'+s+'/present');
  // On every connection again: the server marks this seat as away when the line drops.
  listen(db.ref('.info/connected'), on=>{ H.line(on===true); if(on===true){ here.onDisconnect().set(false); here.set(true).catch(()=>{}); } });
  listen(ref.child('players'), p=>H.players(p||{}));
  listen(ref.child('game'), g=>{ if(!g || !g.state || newest && newest.v>g.v) return; newest = g; if(!pending) H.game(mine(g.state), g.ev||{}, g.v); });
  listen(ref.child('vote'), v=>H.vote(v));
  listen(ref.child('meta/status'), v=>{ if(v==='closed') H.gone(); });
}
function stop(){ offs.forEach(f=>{ try{ f(); }catch(e){} }); offs = []; ref = null; code = ''; }

async function create(name, look, h){
  await UI.net(connect());
  let c;
  do{ c = Array.from({length:6}, ()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join(''); } while((await UI.net(room(c).once('value'))).exists());
  const now = Date.now();
  await UI.net(room(c).set({meta:{status:'waiting', game:'touch', host:0, created:now, createdAt:now, lastActive:now}, players:{0:{name, joined:true, present:true, look}}}));
  enter(c, 0, name, h);
}
// Resolves to '' when inside, or to a sentence that says why not.
async function join(c, name, look, h){
  await UI.net(connect());
  const d = await val(room(c)), P = d && d.players || {}, on = p => !!(P[p] && P[p].present);
  if(!isTouch(d)) return 'לא מצאנו שולחן של טאצ׳ עם הקוד '+UI.ltr(c)+'. בדקו את הקוד ונסו שוב.';
  if(d.meta.status==='closed') return 'השולחן הזה נסגר. אפשר לפתוח שולחן חדש.';
  const quiet = Date.now()-(d.meta.lastActive||0), sess = session();
  const own = [0,1].filter(p=>P[p] && P[p].joined && same(P[p].name, name));
  if(own.length){
    const s = sess && sess.code===c && own.includes(sess.seat) ? sess.seat : own.find(p=>!on(p));
    if(s===undefined) return 'השם הזה כבר מחובר לשולחן. בחרו שם אחר, ואם זה המקום שלכם נסו שוב בעוד כמה שניות.';
    if(quiet>KEEP) return 'השולחן הזה כבר לא פעיל. אפשר לפתוח שולחן חדש.';
    enter(c, s, name, h); return '';
  }
  if(quiet>STALE && !on(0)) return 'השולחן הזה כבר לא פעיל. אפשר לפתוח שולחן חדש.';
  const r = await UI.net(room(c).child('players/1').transaction(cur=>cur && cur.joined ? undefined : {name, joined:true, present:true, look}));
  if(!r.committed) return 'השולחן מלא: טאצ׳ משחקים בשניים. אם זה המקום שלכם, היכנסו באותו שם ששיחקתם בו.';
  enter(c, 1, name, h);
  return '';
}
// The table this device sat at, when it is still open.
async function left(){
  const s = session(); if(!s) return null;
  await UI.net(connect(), 6000);
  const d = await val(room(s.code), 6000), p = d && d.players && d.players[s.seat];
  if(!isTouch(d) || d.meta.status==='closed' || Date.now()-(d.meta.lastActive||0)>KEEP || !p || !same(p.name, s.name)){ forget(); return null; }
  return s;
}
/* change(state) plays on the newest state, from this side, and returns what to tell the other (or null: nothing to do).
   Resolves to what was told, or null. */
let line = Promise.resolve(); // one at a time: a quick second move is played only after the first has arrived
async function commit(change){
  const at = ref, before = line; let said = null, free;
  pending++;
  line = new Promise(ok=>{ free = ok; });
  await before;
  try{
    const r = await UI.net(at.child('game').transaction(cur=>{
      if(cur && !cur.state) cur = null;
      const s = cur ? mine(cur.state) : null;
      said = change(s);
      if(!said) return cur ? undefined : cur;
      return {v:(cur ? cur.v : 0)+1, state:theirs(said.state||s), ev:{by:seat, ...said.ev}};
    }, undefined, false), 15000);
    const got = r.snapshot && r.snapshot.val(); // may be here before the listener hears of it
    if(got && got.state && at===ref && !(newest && newest.v>got.v)) newest = got;
    if(!r.committed) said = null;
    else at.child('meta/lastActive').set(Date.now()).catch(()=>{});
  }catch(e){ console.error('touch commit', e); said = null; H.trouble(e); }
  free(); pending--;
  if(!pending && newest && at===ref) H.game(mine(newest.state), newest.ev||{}, newest.v);
  return said;
}
window.TouchNet = {create, join, commit, left, stop, forget, session,
  code:()=>code, seat:()=>seat,
  begin:()=>ref.child('meta/status').set('playing').catch(()=>{}),
  look:v=>ref.child('players/'+seat+'/look').set(v).catch(()=>{}),
  ask:v=>{ if(ref) (v ? ref.child('vote').set({...v, at:Date.now()}) : ref.child('vote').remove()).catch(e=>H.trouble(e)); },
  // Before the game: the one who opened closes the table, the other frees the seat.
  leave(){ const r = ref, s = seat; forget(); stop(); if(!r) return; r.child('players/'+s+'/present').onDisconnect().cancel(); (s===0 ? r.child('meta/status').set('closed') : r.child('players/1').remove()).catch(()=>{}); }};
})();
