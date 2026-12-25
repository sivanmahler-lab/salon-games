/* טאצ׳, the screen: choosing a card and a place, the turns of the computer, the call "טאצ׳!", saving and the end.
   The rules and the computer's choices are in js/touch-rules.js, the table between two phones in js/online/touch-net.js.
   In this file I am always player 0, and the other one, the computer or a friend, is player 1. */
(function(){
"use strict";
const R = window.TouchRules, $ = id => document.getElementById(id);
const BOT = 'ויקטוריה', ME = 0, SAVE = 'touch_saved_game_v1';
const STEP = 1500; // between two moves of the computer: enough to see what she did, and what she missed
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let S = null, level = 'normal', myName = '', sel = null, last = null, missed = null, note = null, frozen = false, serial = 0;
let online = false, foe = {name:BOT, look:0}, away = false, version = 0, dealing = false; // foe: who sits across
let turning = -1; // a middle pile whose king has just landed: still face up, about to be turned over
let trail = []; // the moves of the proof that is on the table, to be taken back in front of the players
let hold = null; // the table of a proof that has just succeeded, shown for a moment before the game goes on

const rank = r => ({1:'A', 11:'J', 12:'Q', 13:'K'})[r] || String(r);
const SYM = {s:'♠', h:'♥', c:'♣', d:'♦'}, SUIT_HE = {s:'עלה', h:'לב', c:'תלתן', d:'מעוין'};
const RANK_HE = {1:'אס', 11:'נסיך', 12:'מלכה', 13:'מלך'};
const say = c => UI.ltr(rank(c.r)+SYM[c.s]), read = c => (RANK_HE[c.r]||c.r)+' '+SUIT_HE[c.s];
const top = a => a[a.length-1];
// A proof: whoever said "טאצ׳" plays in the place of the other, on the table as it was before the mistake.
const proving = ()=>!!(S && S.proof && S.turn!==ME && !frozen && !S.over); // it is I who prove
const inRules = loc => /^(c\d|mid)$/.test(loc) ? loc : loc[0]==='o' ? loc.slice(1) : 'o'+loc; // on the screen the other's piles are 'o...', in the rules they belong to the turn
const fits = (from, to) => proving() ? R.canProve(S.proof.board, inRules(from), inRules(to)) : R.canPut(S, from, to);
// A card that I may take now.
function lift(loc){
  if(!S || frozen || S.over) return null;
  if(S.proof){
    if(!proving() || !/^(c\d|o(small|drawn|trash))$/.test(loc)) return null;
    const b = S.proof.board; return b.used && loc==='osmall' || b.drawn && loc!=='odrawn' ? null : R.cardAt(b, inRules(loc));
  }
  return S.turn===ME && !(S.drawn && loc!=='drawn') ? R.cardAt(S, loc) : null;
}

// ---- drawing
// A card that is covered shows only a strip on one side: its rank and suit stand there.
function strip(c, right){
  const x = right ? 77 : 23, t = rank(c.r);
  return '<svg viewBox="0 0 100 142" aria-hidden="true"><text x="'+x+'" y="52" text-anchor="middle" direction="ltr" font-family="Heebo, sans-serif" font-weight="800" font-size="'+(t==='10'?40:50)+'" letter-spacing="'+(t==='10'?-5:0)+'" fill="'+(R.red(c.s)?Salon.CARD_RED:'#2A1710')+'">'+t+'</text>'+Salon.suitPath(c.s, x, 90, .78)+'</svg>';
}
// A long row is woven: one covered card up, the next one down, so each has twice the width for its rank and suit. w: that width, when a card is 100 wide.
function half(c, right, w){
  const x = right ? 100-w/2 : w/2, t = rank(c.r), ten = t==='10';
  return '<svg viewBox="0 0 100 71" aria-hidden="true"><text x="'+x+'" y="'+(ten?31:32)+'" text-anchor="middle" direction="ltr" font-family="Heebo, sans-serif" font-weight="800" font-size="'+Math.min(ten?32:40, w*(ten?.74:1.08)).toFixed(1)+'" letter-spacing="'+(ten?-2:0)+'" fill="'+(R.red(c.s)?Salon.CARD_RED:'#2A1710')+'">'+t+'</text>'+Salon.suitPath(c.s, x, 53.5, Math.min(.44, w*.012).toFixed(3))+'</svg>';
}
const cardHtml = (c, cls, style, inner) => '<span class="card '+cls+'"'+(style?' style="'+style+'"':'')+'>'+(inner||Salon.cardFace(rank(c.r), c.s))+'</span>';
const back = (cls, mine) => '<span class="back '+cls+'">'+(mine ? Salon.cardBack : Salon.cardBackWarm)+'</span>'; // two decks, two backs
const mark = loc => (last===loc ? ' last' : '')+(missed===loc ? ' missed' : '');

function heap(p, kind){
  const mine = p===ME, turn = S.turn===p, arr = S[kind][p], shut = kind==='small' && turn && S.used, open = kind==='big' ? (turn ? S.drawn : null) : shut ? null : top(arr);
  const loc = (mine ? '' : 'o')+(kind==='big' && open ? 'drawn' : kind);
  const n = arr.length+(kind==='big' && open ? 1 : 0), rest = arr.length-(kind==='big' || shut ? 0 : 1);
  const name = {small:'קטנה', big:'גדולה', trash:'זבל'}[kind];
  const hidden = kind!=='trash' && rest>0 ? back(open ? 'under' : '', mine) : '';
  const label = (mine ? 'שלי, ' : UI.esc(foe.name)+', ')+'קופה '+name+', '+n+' קלפים'+(open ? ', '+read(open) : '');
  return '<button class="heap'+(sel===loc ? ' sel' : '')+'" data-loc="'+(mine && kind==='big' && !open ? 'big' : loc)+'" aria-label="'+label+'">'
    +'<span class="slot'+(n ? '' : ' empty')+'">'+hidden+(open ? cardHtml(open, 'top'+mark(loc)) : '')+'</span>'
    +(mine ? '<span>'+name+' '+n+'</span>' : '<span><span>'+name+'</span><b>'+n+'</b></span>')+'</button>';
}
function person(p){
  const mine = p===ME, look = mine ? myLook() : foe.look;
  return '<div class="who-am'+(S.turn===p && !S.over ? ' on' : '')+'">'+Salon.face(look, !mine && frozen==='bot' ? 'talk' : 'table')+'<span class="nm">'+UI.esc(mine ? myName||'אני' : foe.name)+'</span></div>';
}
const myLook = ()=>{ const v = Salon.myLook(); return v===null ? 1 : v; };

let size = {cw:44, side:140};
function measure(){
  const b = $('board'), W = b.clientWidth, H = b.clientHeight, g = parseFloat(getComputedStyle(b).getPropertyValue('--g'))||5, pad = W>=700 ? 28 : 12;
  const cw = Math.floor(Math.max(26, Math.min((H-10-3*g)/4/1.42, (W-pad)/7.3)));
  b.style.setProperty('--cw', cw+'px');
  size = {cw, side:(W-pad-6-2*cw-3*g)/2};
}
function rowHtml(c){
  const a = S.cols[c], right = c<4, loc = 'c'+c; // my four rows are on the right
  const side = right ? 'left' : 'right', room = size.side-size.cw, n = a.length-1; // n: how many are covered
  let off = n ? Math.min(size.cw*.47, room/n) : 0;
  const woven = off<size.cw*.38 && n>1; if(woven) off = Math.min(size.cw*.24, room/(n+1));
  const cards = a.map((x,i)=>{
    const t = i===n, shown = t || missed===loc+':'+i, at = side+':'+((t && woven ? n+1 : i)*off).toFixed(1)+'px;z-index:';
    if(woven && !shown) return cardHtml(x, i%2 ? 'down' : 'up', at+(i+1+(i%2 ? 13 : 0)), half(x, !right, 200*off/size.cw));
    return cardHtml(x, t ? 'top'+mark(loc) : shown ? 'missed' : '', at+(i+1+(woven ? 26 : 0)), shown ? '' : strip(x, !right));
  }).join('');
  return '<button class="row'+(sel===loc ? ' sel' : '')+'" data-loc="'+loc+'" aria-label="שורה '+(c+1)+', '+(a.length ? read(top(a)) : 'ריקה')+'">'+(cards||'<span class="slot empty"></span>')+'</button>';
}
// A middle pile that reached the king is finished: its last card lies face down.
const midHtml = (a, k) => a.length===13 && turning!==k ? back(last==='mid'+k ? 'last' : '', true) : cardHtml(top(a), last==='mid'+k ? 'last' : '');
// The king is seen for a moment, and then turned over. Only this place is drawn again, so a card in the air is not disturbed.
function turnSoon(k){
  const n = serial; turning = k;
  setTimeout(()=>{
    if(turning===k) turning = -1;
    const T = n===serial && S && (hold || S.proof && S.proof.board || S), el = T && T.mid[k].length===13 && cardEl('mid', k);
    if(!el) return;
    const swap = ()=>{ el.innerHTML = midHtml(T.mid[k], k); };
    if(calm || !el.animate){ swap(); return; }
    el.animate([{transform:'none'}, {transform:'scaleX(0)'}], {duration:150, easing:'ease-in'}).onfinish = ()=>{ swap(); el.animate([{transform:'scaleX(0)'}, {transform:'none'}], {duration:170, easing:'ease-out'}); };
  }, 750);
}
function middleHtml(){
  const full = S.mid.filter(a=>a.length===13).length;
  return '<button id="middle" data-loc="mid" aria-label="האמצע, '+S.mid.reduce((n,a)=>n+a.length,0)+' קלפים'+(full ? ', חבילות גמורות: '+full : '')+'">'+S.mid.map((a,k)=>
    a.length ? '<span class="slot">'+midHtml(a, k)+'</span>'
             : '<span class="slot empty">'+Salon.suit(R.SUITS[k>>1]).replace(/fill="[^"]*"/, 'fill="#F5E6C9"')+'</span>').join('')+'</button>';
}

const toWho = ()=>'ל'+(/^[א-ת]/.test(foe.name) ? UI.esc(foe.name) : '־'+who());
const who = ()=>UI.esc(UI.iso(foe.name));
// The screen never tells where a card can go, or that it has no place: finding it is the game.
function lineText(){
  if(note) return note;
  if(proving()) return sel ? [say(lift(sel))+'<small>נוגעים במקום שרוצים לשים בו</small>', 'mine'] : ['מוכיחים: מחלצים קלף לאמצע<small>משחקים בקלפים של '+who()+', מלפני הפספוס</small>', 'mine'];
  if(S.proof) return ['טאצ׳ של '+who()+'<small>עכשיו מוכיחים איך אפשר היה לחלץ קלף</small>', ''];
  if(S.turn!==ME) return ['התור של '+who()+'<small>'+(away ? 'החיבור שם נותק. המקום נשמר, ומחכים' : online ? 'שמים לב אם יש פספוס לאמצע' : 'שמים לב אם היא מפספסת קלף לאמצע')+'</small>', ''];
  if(S.drawn && sel==='drawn') return ['נפתח '+say(S.drawn)+'<small>שמים במקום שלו, או בזבל</small>', 'mine'];
  if(sel) return [say(R.cardAt(S, sel))+'<small>'+(sel==='trash' ? 'מהזבל משחקים רק לאמצע' : 'נוגעים במקום שרוצים לשים בו')+'</small>', 'mine'];
  if(R.canTurnOver(S)) return ['התור שלכם<small>הקופה הגדולה נגמרה. נגיעה בה הופכת את הזבל</small>', 'mine'];
  return ['התור שלכם<small>קודם הקופה הקטנה, אחר כך הגדולה</small>', 'mine'];
}
function render(){
  if(!S) return;
  const was = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.loc : null;
  const game = S; S = hold || S.proof && S.proof.board || S; // while proving, the table of the proof is drawn
  $('them').innerHTML = person(1)+heap(1,'small')+heap(1,'big')+heap(1,'trash');
  $('me').innerHTML = person(0)+heap(0,'small')+heap(0,'big')+heap(0,'trash');
  measure();
  $('board').innerHTML = '<div class="rows" id="rows-l">'+[4,5,6,7].map(rowHtml).join('')+'</div>'+middleHtml()+'<div class="rows" id="rows-r">'+[0,1,2,3].map(rowHtml).join('')+'</div>';
  S = game;
  const [t, cls] = lineText(), my = proving();
  $('screen-game').classList.toggle('proof', !!(S.proof || hold));
  $('line').className = 'table-line '+cls; $('line').innerHTML = t;
  $('touch-btn').textContent = my ? 'ויתור' : 'טאצ׳!';
  $('touch-btn').disabled = !my && (S.turn===ME || !!S.called || !!frozen || !!S.over);
  $('again-btn').classList.toggle('off', !my);
  $('pass-btn').classList.toggle('off', !(S.turn===ME && !frozen && R.canPass(S)));
  dragHide(); // the table can be drawn again while a card is in the air
  $('tb-info').textContent = online ? 'קוד '+UI.ltr(TouchNet.code()) : '';
  if(was){ const el = document.querySelector('[data-loc="'+was+'"]'); if(el) el.focus({preventScroll:true}); }
}
// The place on the screen of the top card somewhere.
function cardEl(loc, k){
  if(loc==='mid') return document.querySelectorAll('#middle .slot')[k];
  const el = document.querySelector('[data-loc="'+loc+'"]');
  return el && (el.querySelector('.card.top') || el.querySelector('.slot'));
}
function fly(from, el){
  if(calm || !from || !el || !el.animate) return;
  const to = el.getBoundingClientRect(); if(!to.width) return;
  const holder = el.closest('.row,.heap,#middle'), ghost = el.cloneNode(true);
  ghost.classList.remove('last');
  ghost.style.cssText = 'position:fixed;z-index:500;margin:0;pointer-events:none;left:'+to.left+'px;top:'+to.top+'px;right:auto;width:'+to.width+'px;height:'+to.height+'px;--cw:'+to.width+'px';
  document.body.appendChild(ghost); el.style.visibility = 'hidden';
  const a = ghost.animate([{transformOrigin:'0 0', transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')'}, {transformOrigin:'0 0', transform:'none'}], {duration:holder ? 280 : 200, easing:'ease-out'});
  const done = ()=>{ ghost.remove(); el.style.visibility = ''; };
  a.onfinish = done; a.oncancel = done; setTimeout(done, 600);
}

// ---- a move, mine or the other one's. next: the state after it, when it came from the other phone
function move(a, next){
  const p = S.turn, o = p===ME ? '' : 'o', across = p===ME ? 'o' : '';
  const srcLoc = a.do==='put' ? (/^c\d/.test(a.from) ? a.from : o+a.from) : a.do==='throw' ? o+'drawn' : a.do==='open' ? o+'big' : null;
  const src = srcLoc && cardEl(srcLoc), from = dropped || src && src.getBoundingClientRect(); // a card that was dragged goes on from the finger
  const card = a.do==='put' ? R.cardAt(S, a.from) : S.drawn;
  const k = a.do==='put' && a.to==='mid' ? R.midPile(S, card) : -1;
  if(next) S = next; else if(!R.play(S, a)) return false;
  sel = null; missed = null; note = null; last = null;
  let dest = null;
  if(a.do==='put'){ dest = a.to==='mid' ? 'mid' : /^c\d/.test(a.to) ? a.to : across+a.to.slice(1); last = dest==='mid' ? 'mid'+k : dest; }
  if(a.do==='throw') dest = last = o+'trash';
  if(a.do==='open'){ if(p===ME) sel = 'drawn'; }
  if(k>=0 && card.r===13) turnSoon(k);
  if(p!==ME) note = [(online ? friendDid : botSays)(a, card), ''];
  render();
  if(dest) fly(from, cardEl(dest, k));
  save();
  if(S.over){ frozen = 'end'; const n = serial; setTimeout(()=>{ if(n===serial) end(); }, 900); }
  return true;
}
function botSays(a, card){
  const x = card && say(card);
  if(a.do==='open') return BOT+' פתחה '+say(S.drawn);
  if(a.do==='over') return BOT+' הפכה את הזבל שלה';
  if(a.do==='pass') return 'ל'+BOT+' אין מה לשחק. התור שלכם';
  if(a.do==='throw') return BOT+' זרקה '+x+' לזבל<small>התור שלכם</small>';
  if(a.to==='mid') return BOT+' שמה '+x+' באמצע';
  if(a.to[0]==='o') return BOT+' העמיסה '+x+' על '+(a.to==='osmall' ? 'הקופה הקטנה' : 'הזבל')+' שלכם';
  return BOT+' שמה '+x+' בצד';
}
// The same for a friend: said about the card, so it suits everyone.
function friendDid(a, card){
  const x = card && say(card), at = '<small>'+who()+(S.turn===ME ? '. התור שלכם' : '')+'</small>';
  if(a.do==='open') return 'נפתח '+say(S.drawn)+at;
  if(a.do==='over') return 'הזבל נהפך לקופה חדשה'+at;
  if(a.do==='pass') return 'אין שם מה לשחק'+at;
  if(a.do==='throw') return x+' נזרק לזבל'+at;
  if(a.to==='mid') return x+' הלך לאמצע'+at;
  if(a.to[0]==='o') return x+' הועמס על '+(a.to==='osmall' ? 'הקופה הקטנה' : 'הזבל')+' שלכם'+at;
  return x+' עבר לצד'+at;
}
function act(a){
  if(!S || S.proof || S.turn!==ME || frozen || S.over) return;
  if(online){
    if(move(a)) TouchNet.commit(s=>s && s.turn===ME && R.play(s, a) ? {state:s, ev:{act:TouchNet.seat()===1 ? R.flipAct(a) : a}} : null);
    return;
  }
  const had = S.miss, turns = S.turns;
  if(!move(a)) return;
  if(S.over) return;
  // Missed a card for the middle: she may notice. When the turn has already passed there is nothing to say.
  if(S.miss && (!had || had.steps && !S.miss.steps) && S.turns===turns && R.notices(level, null, S.miss)){ setTimeoutHere(()=>herTouch(), 650); frozen = 'wait'; render(); return; }
  if(S.turn!==ME) botSoon();
}
const setTimeoutHere = (f, ms)=>{ const n = serial; setTimeout(()=>{ if(n===serial && S && !S.over) f(); }, ms); };

function shout(){ const el = $('shout'); el.innerHTML = '<span>טאצ׳!</span>'; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 1300); }
function herTouch(){
  const said = R.claim(S), m = said && said.miss; sel = null; frozen = 'bot';
  if(said && said.proof){
    note = [BOT+' קראה טאצ׳!<small>היא מראה איך אפשר היה לחלץ קלף לאמצע</small>', 'peak'];
    shout(); render(); save(); setTimeoutHere(herProof, 2200); return;
  }
  if(!m){ frozen = false; render(); return; }
  missed = where(m, ''); note = [BOT+' קראה טאצ׳!<small>'+why(m)+'. התור עובר</small>', 'peak'];
  shout(); render(); save();
  setTimeoutHere(()=>{ frozen = false; missed = null; note = null; render(); botSoon(); }, 3600);
}
const why = m => say(m.card)+' היה צריך ללכת לאמצע';
function herProof(){
  const a = S.proof && R.nextProof(S);
  if(!a){ if(S.proof) R.giveUp(S); frozen = false; note = null; render(); save(); return; }
  if(!proofMove(a).done) setTimeoutHere(herProof, STEP);
}
// ---- the proof. One move of it, mine or the other one's. next: the state after it, when it came from the other phone.
function proofMove(a, next){
  if(proofBegins()) trail = [];
  const was = JSON.parse(JSON.stringify(S.proof.board));
  const b = S.proof.board, p = b.turn, o = p===ME ? '' : 'o', across = p===ME ? 'o' : '';
  const src = cardEl(/^c\d/.test(a.from) ? a.from : o+a.from), from = dropped || src && src.getBoundingClientRect();
  const card = R.cardAt(b, a.from), k = card && a.to==='mid' ? R.midPile(b, card) : -1, r = R.prove(S, a);
  if(next) S = next;
  if(!r){ render(); return {done:null}; }
  const dest = a.to==='mid' ? 'mid' : /^c\d/.test(a.to) ? a.to : across+a.to.slice(1);
  trail.push({board:was, src:/^c\d/.test(a.from) ? a.from : o+a.from, dest, k});
  sel = missed = null; last = dest==='mid' ? 'mid'+k : dest;
  if(k>=0 && card.r===13) turnSoon(k);
  if(p!==ME) note = null;
  if(r.done){
    hold = b; frozen = 'touch';
    note = p!==ME ? ['הוכחתם! זה טאצ׳<small>'+say(r.done)+' יכול היה להגיע לאמצע. התור שלכם</small>', 'peak'] : ['הטאצ׳ הוכח<small>'+say(r.done)+' יכול היה להגיע לאמצע. התור עובר</small>', 'peak'];
    const n = serial;
    setTimeout(()=>{ if(n===serial && S && hold===b) takeBack(Math.max(250, Math.min(700, 3500/trail.length))); }, 2600);
  }
  render(); fly(from, cardEl(dest, k)); save();
  return r;
}
// Nothing of this proof was played yet.
function proofBegins(){ const s = JSON.parse(JSON.stringify(S)); R.restart(s); return JSON.stringify(s.proof.board)===JSON.stringify(S.proof.board); }
// A proof only shows. Its cards go back one by one, the last first, and only then the game goes on, so it is plain that nothing of it stayed.
function takeBack(ms){
  const n = serial, t = trail.pop(), turn = S.turn===ME ? 'התור שלכם' : 'התור של '+who();
  if(t){
    const el = cardEl(t.dest, t.k), from = el && el.getBoundingClientRect();
    hold = t.board; last = null; note = ['הקלפים חוזרים למקום<small>זו הייתה רק הדגמה</small>', ''];
    render(); fly(from, cardEl(t.src));
    setTimeout(()=>{ if(n===serial && S && hold===t.board) takeBack(ms); }, ms);
    return;
  }
  hold = null; last = null; note = ['הכול חזר למקום<small>'+turn+'</small>', '']; render();
  setTimeout(()=>{ if(n===serial && S && !hold && frozen==='touch') proofOver(); }, 1800);
}
// Back to the game as it stands.
function proofOver(){
  hold = null; frozen = false; note = null; last = null; sel = S.turn===ME && S.drawn ? 'drawn' : null; render();
  if(S.over) end(); else if(online) alertTurn(); else if(S.turn!==ME) botSoon();
}
const forSeat = a => TouchNet.seat()===1 ? R.flipAct(a) : a;
function proveAct(a){
  if(!proofMove(a) || !online) return;
  TouchNet.commit(s=>s && s.proof && s.turn!==ME && R.prove(s, a) ? {state:s, ev:{step:forSeat(a)}} : null);
}
function proveAgain(){
  if(!proving()) return;
  R.restart(S); sel = last = note = null; render(); save();
  if(online) TouchNet.commit(s=>{ if(!s || !s.proof || s.turn===ME) return null; R.restart(s); return {state:s, ev:{again:true}}; });
}
function giveUp(){
  R.giveUp(S); sel = last = null; note = ['הטאצ׳ לא הוכח<small>המשחק ממשיך מאותו מקום</small>', '']; render(); save();
  if(online) TouchNet.commit(s=>{ if(!s || !s.proof || s.turn===ME) return null; R.giveUp(s); return {state:s, ev:{gave:true}}; });
  else botSoon();
}
let claimedAt = 0; // a second press right after the call is not a wish to give up
const EARLY = 'עדיין לא היה פספוס בתור הזה';
// The missed card, if it is still where it was. A card that was opened from the big pile is in the trash by now.
function where(m, o){
  const c = online && TouchNet.seat()===1 ? R.flipAct({do:'put', from:m.from, to:'mid'}).from : m.from; // sent as seat 0 sees it
  const loc = /^c\d/.test(m.from) ? c : o+(m.from==='drawn' ? 'trash' : m.from);
  if(/^c/.test(loc)){ // in a row it may lie under others
    const a = S.cols[+loc[1]], i = a.findIndex(x=>x.r===m.card.r && x.s===m.card.s);
    return i<0 ? null : i===a.length-1 ? loc : loc+':'+i;
  }
  const p = o ? 1 : 0, now = top(S[loc.replace(/^o/,'')][p]);
  return now && now.r===m.card.r && now.s===m.card.s ? loc : null;
}
function callTouch(){
  if(proving()){ if(Date.now()-claimedAt>1200) giveUp(); return; }
  if(!S || S.turn===ME || S.called || frozen || S.over) return;
  if(online){ callFriend(); return; }
  const said = R.claim(S);
  if(!said) return;
  if(said.early){ toast(EARLY); return; }
  serial++; // stops her next move
  if(said.proof){ claimedAt = Date.now(); sel = last = missed = note = null; shout(); render(); save(); return; }
  const m = said.miss;
  frozen = 'me'; missed = where(m, 'o'); note = ['תפסתם אותה!<small>'+why(m)+'. התור שלכם</small>', 'peak'];
  shout(); render(); save();
  setTimeoutHere(()=>{ frozen = false; missed = null; note = null; render(); }, 3000);
}
// Against a friend the newest state on the server decides whether something was missed.
async function callFriend(){
  frozen = 'wait'; render();
  let early = false;
  const said = await TouchNet.commit(s=>{ early = false; if(!s || s.turn===ME) return null; const c = R.claim(s), m = c && c.miss; if(!c) return null; if(c.early){ early = true; return null; } const from = m && (TouchNet.seat()===1 ? R.flipAct({do:'put', from:m.from, to:'mid'}).from : m.from); return {state:s, ev:m ? {touch:{card:m.card, from}} : {claim:true}}; });
  if(frozen==='wait') frozen = false;
  render();
  if(!said) toast(early ? EARLY : 'התור כבר עבר');
}
// Something new on the table between the two phones. ev: what was done, and by whom.
function arrived(next, ev, v){
  const news = v>version, step = v===version+1, mine = ev.by===TouchNet.seat(); version = v;
  if(!S || !document.body.classList.contains('in-game') || ev.deal && news){ begin(next); return; }
  const known = JSON.stringify(next)===JSON.stringify(S);
  if(known && (!news || mine && (ev.act || ev.step || ev.again || ev.gave))) return; // my own move, which is on the screen already
  if(hold && news){ hold = null; frozen = false; }
  if(!news){ S = next; sel = null; render(); return; }
  if(ev.touch){
    S = next; sel = null; last = null; missed = where(ev.touch, mine ? 'o' : '');
    note = [(mine ? 'תפסתם!' : who()+': טאצ׳!')+'<small>'+why(ev.touch)+'. '+(mine ? 'התור שלכם' : 'התור עובר')+'</small>', 'peak'];
    shout(); frozen = 'touch'; render();
    setTimeoutHere(()=>{ frozen = false; missed = null; note = null; render(); alertTurn(); }, mine ? 2600 : 3200);
    return;
  }
  if(ev.claim){ S = next; sel = last = missed = note = null; frozen = false; claimedAt = Date.now(); shout(); render(); alertTurn(); return; }
  if(ev.step && !mine && step && S.proof){ proofMove(forSeat(ev.step), next); return; }
  if(ev.again){ S = next; sel = last = note = null; render(); return; }
  if(ev.gave){ S = next; note = last = null; sel = S.turn===ME && S.drawn ? 'drawn' : null; render(); if(!mine) toast('הטאצ׳ לא הוכח. ממשיכים מאותו מקום'); alertTurn(); return; }
  if(!mine && step && ev.act && S.turn!==ME){
    if(frozen==='touch') frozen = false;
    move(TouchNet.seat()===1 ? R.flipAct(ev.act) : ev.act, next);
    if(S.turn===ME && !S.over) setTimeoutHere(()=>{ if(S.turn===ME && !sel && !frozen){ note = null; render(); } }, 2200);
  } else { S = next; if(S.turn!==ME || sel && !R.cardAt(S, sel)) sel = null; if(S.turn===ME && S.drawn && !sel) sel = 'drawn'; render(); if(S.over) end(); }
  alertTurn();
}
const alertTurn = ()=>TurnAlert.check(online && S && S.turn===ME && !S.proof && !S.over);
function begin(next){
  serial++; hold = null; S = next; sel = S.turn===ME && S.drawn ? 'drawn' : null; last = missed = null; frozen = false; TurnAlert.check(false);
  $('end-modal').classList.remove('show'); $('ask-modal').classList.remove('show'); show('screen-game');
  note = S.turns===0 && !S.moved && !S.drawn ? [S.turn===ME ? 'אתם מתחילים<small>הקלף הפתוח שלכם גבוה יותר</small>' : who()+' בתור הראשון<small>הקלף הפתוח שם גבוה יותר</small>', S.turn===ME ? 'mine' : ''] : null;
  render(); if(S.over) end(); else alertTurn();
}
function botSoon(){
  setTimeoutHere(()=>{
    if(S.turn===ME || S.proof || frozen) return;
    move(R.choose(S, level));
    if(S.over) return;
    if(S.turn!==ME) botSoon();
    else setTimeoutHere(()=>{ if(S.turn===ME && !sel && !frozen && note){ note = null; render(); } }, 1800);
  }, STEP);
}

// ---- touching the cards
const ONLY = 'עכשיו משחקים רק עם הקלף שנפתח';
let tapped = {loc:null, at:0};
function tap(loc){
  if(!S || S.over) return;
  if(proving()){
    note = null;
    if(sel && sel!==loc && fits(sel, loc)) return proveAct({do:'put', from:inRules(sel), to:inRules(loc)});
    if(sel===loc) sel = null; else if(lift(loc)) sel = loc; else toast(sel ? 'הקלף לא מתאים לכאן' : 'את הקלף הזה אי אפשר להזיז עכשיו');
    render(); return;
  }
  if(S.proof){ toast('מחכים להוכחה של '+UI.iso(foe.name)); return; }
  if(S.turn!==ME){ toast('עכשיו התור של '+UI.iso(foe.name)); return; }
  if(frozen) return;
  note = null;
  const again = sel===loc;
  if(sel && !again && R.canPut(S, sel, loc)) return act({do:'put', from:sel, to:loc});
  if(loc==='trash' && sel==='drawn') return act({do:'throw'});
  if(loc==='big'){ if(S.big[ME].length && !S.drawn && R.smallFirst(S)){ toast('יש מקום פנוי. קודם שמים בו קלף מהקופה הקטנה'); return; } if(R.canOpen(S)) return act({do:'open'}); if(R.canTurnOver(S)) return act({do:'over'}); return; }
  if(S.drawn && !again){ toast(loc==='small' || loc==='trash' ? ONLY : 'הקלף שנפתח לא מתאים לכאן, ועכשיו משחקים רק איתו'); return; }
  if(again){
    if(loc!=='drawn') sel = null;
    render(); return;
  }
  if(loc==='mid' || loc[0]==='o'){ toast(sel ? 'הקלף לא מתאים לכאן' : 'קודם נוגעים בקלף שרוצים להזיז'); return; }
  if(!R.cardAt(S, loc)){ if(sel) toast('הקלף לא מתאים לכאן'); return; }
  sel = loc; render();
}
$('screen-game').addEventListener('click', e=>{ if(Date.now()-swallow<350) return; const b = e.target.closest('[data-loc]'); if(b) tap(b.dataset.loc); });
// Dragging: the card follows the finger, and is put down where it is let go. A wrong place says nothing: the card goes back.
let drag = null, press = null, dropped = null, swallow = 0; // press: a finger that is down and has not moved
// Every place on the table outside my own piles, and how wide a card is there.
const places = ()=>[...document.querySelectorAll('#board [data-loc], '+(proving() ? '#me' : '#them')+' [data-loc]')].map(b=>({r:b.getBoundingClientRect(), w:b.closest('#board') ? size.cw : b.querySelector('.slot').offsetWidth}));
function dragStart(){
  const el = cardEl(drag.loc); if(!el){ drag = null; return false; }
  const r = el.getBoundingClientRect(), g = el.cloneNode(true);
  g.classList.remove('last', 'missed');
  g.style.cssText = 'position:fixed;z-index:500;margin:0;pointer-events:none;inset:auto;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;transform-origin:'+(drag.x0-r.left)+'px '+(drag.y0-r.top)+'px'; // it shrinks towards the finger
  drag.size = UI.dragSize(drag.x0, drag.y0, r.width, places());
  // Not drawn again here: a phone can lose the finger when the card under it is replaced.
  sel = null; note = null; document.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));
  document.body.appendChild(g); drag.ghost = g; dragHide();
  return true;
}
// The place that the card falls on if it is let go now: under the finger, or under the middle of the card. It is marked whether the
// card fits there or not: which place is right, the player finds.
function under(d, r){
  for(const [x,y] of [[d.x,d.y], [r.left+r.width/2, r.top+r.height/2]]){
    const at = document.elementFromPoint(x, y), b = at && at.closest('[data-loc]'), to = b && b.dataset.loc;
    if(to && to!==d.loc && ((proving() ? /^(c\d|mid|small|trash)$/ : /^(c\d|mid|osmall|otrash)$/).test(to) || to==='trash' && d.loc==='drawn')) return b;
  }
  return null;
}
function aim(b){ document.querySelectorAll('.aim').forEach(x=>{ if(x!==b) x.classList.remove('aim'); }); if(b) b.classList.add('aim'); }
function dragHide(){ const el = drag && drag.ghost && cardEl(drag.loc); if(el) el.style.visibility = 'hidden'; }
function dragEnd(put){
  const d = drag; drag = null; if(!d || !d.ghost) return;
  swallow = Date.now();
  const r = d.ghost.getBoundingClientRect(), mine = lift(d.loc);
  d.ghost.remove(); aim(null);
  if(put && mine){
    const b = under(d, r), to = b && b.dataset.loc;
    const a = !to ? null : fits(d.loc, to) ? {do:'put', from:d.loc, to} : d.loc==='drawn' && to==='trash' ? {do:'throw'} : null;
    if(a){ dropped = r; if(proving()) proveAct({do:'put', from:inRules(a.from), to:inRules(a.to)}); else act(a); dropped = null; return; }
  }
  if(!S) return;
  if(S.turn===ME && S.drawn && !S.proof) sel = 'drawn';
  render();
  if(mine) fly(r, cardEl(d.loc));
}
const table = $('screen-game');
table.addEventListener('pointerdown', e=>{
  if(drag || !e.isPrimary || e.button || !S) return;
  const b = e.target.closest('[data-loc]'), loc = b && b.dataset.loc;
  press = loc ? {loc, id:e.pointerId, x:e.clientX, y:e.clientY} : null;
  if(!loc || !lift(loc)) return;
  drag = {loc, id:e.pointerId, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, ghost:null};
});
table.addEventListener('pointermove', e=>{
  if(!drag || e.pointerId!==drag.id) return;
  drag.x = e.clientX; drag.y = e.clientY;
  const dx = drag.x-drag.x0, dy = drag.y-drag.y0;
  if(!drag.ghost){
    if(Math.hypot(dx, dy)<8) return;
    if(!lift(drag.loc)){ drag = null; return; }
    try{ table.setPointerCapture(e.pointerId); }catch(err){}
    if(!dragStart()) return;
  }
  drag.ghost.style.transform = 'translate('+dx+'px,'+dy+'px) scale('+drag.size(drag.x, drag.y)+')';
  aim(under(drag, drag.ghost.getBoundingClientRect()));
});
// A tap is taken here and not from the click, which browsers sometimes leave out after a drag. The click serves the keyboard.
table.addEventListener('pointerup', e=>{
  const p = press; press = null;
  if(drag && e.pointerId===drag.id){ if(drag.ghost){ setTimeout(()=>dragEnd(true), 0); return; } drag = null; } // later: see js/ui/drag.js
  // Pulling the closed pile opens a card too.
  if(p && p.id===e.pointerId && (p.loc==='big' || Math.hypot(e.clientX-p.x, e.clientY-p.y)<8)){ swallow = Date.now(); tap(p.loc); }
  // Trying to drag another card while an opened one waits.
  else if(p && p.id===e.pointerId && S && S.turn===ME && S.drawn && !S.proof && !frozen && !S.over && p.loc!=='drawn' && R.cardAt(S, p.loc)){ swallow = Date.now(); toast(ONLY); }
});
// No fling of the page after a drag, see js/ui/drag.js.
['touchmove','touchend'].forEach(t=>table.addEventListener(t, e=>{ if(drag && drag.ghost && e.cancelable) e.preventDefault(); }, {passive:false}));
table.addEventListener('pointercancel', e=>{ press = null; if(drag && e.pointerId===drag.id) dragEnd(false); });
let toastT;
function toast(t){ const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(()=>el.classList.remove('show'), 2000); }

// ---- starting, saving, the end
function show(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active', s.id===id));
  document.body.classList.toggle('in-game', id==='screen-game'); UI.resetScroll();
}
function setup(){
  $('setup-box').innerHTML = '<h2>מול המחשב</h2>'+UI.setupFields({name:UI.savedName('touch_player_name'), one:true})
    +'<button class="btn-primary" onclick="startGame()">מתחילים</button><button class="btn-secondary" onclick="openInstructions()">איך משחקים?</button>'+UI.setupOut();
  show('screen-setup');
}
function deal(){
  if(online){ dealOnline(); return; }
  serial++; hold = null; S = R.deal(); sel = last = missed = null; frozen = false;
  $('end-modal').classList.remove('show'); show('screen-game');
  note = S.turn===ME ? null : [BOT+' מתחילה<small>הקלף הפתוח שלה גבוה יותר</small>', ''];
  render(); save(); cardsStarted('touch', false, [myName]);
  if(S.turn!==ME) botSoon();
}
function startGame(){
  const o = UI.readSetup(); online = false; foe = {name:BOT, look:0}; away = false; myName = o.name; level = o.level;
  if(myName) try{ localStorage.setItem('touch_player_name', myName); }catch(e){}
  deal();
}
function save(){ if(online) return; try{ if(S.over) localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, JSON.stringify({savedAt:Date.now(), state:S, level, name:myName})); }catch(e){} }
function saved(){ try{ const g = JSON.parse(localStorage.getItem(SAVE)||'null'); return g && g.state && g.state.cols && g.state.cols.length===8 ? g : null; }catch(e){ return null; } }
function resume(g){
  serial++; hold = null; S = g.state; level = g.level; myName = g.name||''; online = false; foe = {name:BOT, look:0}; away = false; sel = S.turn===ME && S.drawn ? 'drawn' : null; last = missed = note = null; frozen = false;
  show('screen-game'); render();
  if(S.proof && S.turn===ME){ frozen = 'bot'; sel = null; render(); setTimeoutHere(herProof, STEP); } // she was in the middle of a proof
  else if(S.turn!==ME) botSoon();
}
function end(){
  const w = S.over.winner, a = R.left(S,0), b = R.left(S,1);
  $('end-box').innerHTML = Salon.face(w===1 ? foe.look : myLook(), 'yes').replace('viewBox="-62 -286 124 176"', 'viewBox="-110 -290 220 290"')
    +'<div class="match-winner">'+(w===0 ? 'ניצחתם!' : w===1 ? (online ? 'הניצחון של '+who() : BOT+' ניצחה') : 'תיקו')+'</div>'
    +'<p class="note-p">'+(S.over.stuck ? 'לאף אחד לא נשאר מה לשחק, אז סופרים: נשארו לכם '+a+' קלפים, ו'+toWho()+' '+b+'.' : w===0 ? 'נפטרתם מכל הקלפים. '+toWho()+' נשארו '+b+'.' : (online ? 'שם לא נשארו קלפים. לכם נשארו ' : BOT+' נפטרה מכל הקלפים. לכם נשארו ')+a+'.')+'</p>'
    +'<button class="btn-primary" onclick="deal()">משחק נוסף</button><div class="ways-out"><button class="btn-secondary" onclick="goHub()">'+UI.HUB_NAME+'</button><button class="btn-secondary" onclick="goHome()">לדף הבית</button></div>';
  $('end-modal').classList.add('show');
}
function ask(title, sub, yes, no, yesText, noText){
  $('ask-title').textContent = title; $('ask-sub').textContent = sub; $('ask-yes').textContent = yesText||'כן'; $('ask-no').textContent = noText||'לא';
  const close = f => ()=>{ $('ask-modal').classList.remove('show'); if(f) f(); };
  $('ask-yes').onclick = close(yes); $('ask-no').onclick = close(no); $('ask-modal').classList.add('show');
}
function offerSaved(){
  const g = saved(); if(!g || S) return;
  ask('יש משחק באמצע', 'נשמר לאחרונה: '+UI.ltr(new Date(g.savedAt).toLocaleString('he-IL')), ()=>resume(g), ()=>{ try{ localStorage.removeItem(SAVE); }catch(e){} }, 'ממשיכים לשחק', 'משחק חדש');
}

// ---- a table between two phones
const HOOKS = {
  players(p){
    const o = p[1-TouchNet.seat()], m = p[TouchNet.seat()];
    if(o && o.joined){ foe = {name:o.name, look:Number.isInteger(o.look) && !(m && m.look===o.look) ? o.look : Salon.nextLook(Number.isInteger(o.look) ? o.look : 2, [m && m.look])}; away = !o.present; }
    if(m && m.name) myName = m.name;
    // The one who opened the table deals, as soon as somebody came.
    if(TouchNet.seat()===0 && o && o.joined && !version && !dealing){ dealing = true; TouchNet.begin(); dealOnline('first').then(()=>{ dealing = false; }); }
    if(S) render();
  },
  game:arrived,
  vote(v){
    const s = TouchNet.seat();
    if(!v || Date.now()-(v.at||0)>120000){ if(voting){ voting = false; $('ask-modal').classList.remove('show'); } return; }
    if(v.no){ if(v.by===s){ toast('המשחק הנוכחי ממשיך'); TouchNet.ask(null); } return; }
    if(v.by===s) return;
    voting = true;
    ask('משחק חדש?', UI.iso(foe.name)+' בעד להתחיל משחק חדש. מסכימים?', ()=>{ voting = false; TouchNet.ask(null); dealOnline('agreed'); }, ()=>{ voting = false; TouchNet.ask({by:v.by, no:true}); }, 'מסכימים', 'לא עכשיו');
  },
  line(on){ if(on) wasOn = true; else if(wasOn) toast('החיבור נותק. מנסים להתחבר מחדש'); },
  trouble(e){ toast(UI.netError(e)); },
  gone(){ TouchNet.forget(); TouchNet.stop(); goLobby(); toast('השולחן נסגר. אפשר לפתוח שולחן חדש'); }
};
let voting = false, wasOn = false, busy = false;
// A new deal: the first, after a game that ended, or (agreed) in the middle of one. When both press, only the first deals.
async function dealOnline(why){
  const said = await TouchNet.commit(s=>s && (why==='first' || !s.over && why!=='agreed') ? null : {state:R.deal(), ev:{deal:true}});
  if(said) cardsStarted('touch', true, [myName, foe.name]);
}
function newGame(){
  if(!online){ ask('להתחיל משחק חדש?', 'המשחק הנוכחי יתאפס.', ()=>deal()); return; }
  ask('להציע משחק חדש?', 'המשחק מתחיל מחדש רק אם גם '+UI.iso(foe.name)+' בעד.', ()=>TouchNet.ask({by:TouchNet.seat()}));
}
function askOut(go){ ask('לצאת באמצע המשחק?', online ? 'המקום שלכם נשמר. חוזרים עם קוד הערב '+UI.ltr(TouchNet.code())+' ובאותו שם.' : 'המשחק נשמר, ואפשר להמשיך אותו אחר כך.', go); }
function showOnline(){ $('online-name').value = UI.savedName('touch_player_name'); $('join-row-wrap').style.display = 'none'; UI.onlineMsg(''); show('screen-online-setup'); }
function toggleJoin(){ const w = $('join-row-wrap'), on = w.style.display==='none'; w.style.display = on ? 'block' : 'none'; if(on) $('join-code').focus(); }
async function enterTable(label, go){
  const name = $('online-name').value.trim();
  if(!name){ UI.onlineMsg('כתבו קודם את השם שלכם', 'error'); $('online-name').focus(); return; }
  if(busy) return;
  busy = true; UI.busy(true); UI.onlineMsg(label, 'loading');
  try{ localStorage.setItem('touch_player_name', name); }catch(e){}
  S = null; version = 0; dealing = false; wasOn = false; away = false; online = true; myName = name; foe = {name:'היריב', look:0};
  let why = '';
  try{ why = await go(name) || ''; }catch(e){ console.error('touch online', e); why = UI.netError(e); TouchNet.stop(); }
  busy = false; UI.busy(false); UI.onlineMsg(why, 'error');
  if(why){ online = false; return; }
  if(!S){ $('waiting-code').textContent = TouchNet.code(); show('screen-waiting'); }
}
const createRoom = ()=>enterTable('פותחים שולחן...', name=>TouchNet.create(name, myLook(), HOOKS));
function joinRoom(){
  const c = $('join-code').value.trim().toUpperCase();
  if(!/^[A-Z0-9]{6}$/.test(c)){ UI.onlineMsg('קוד הערב הוא 6 אותיות באנגלית או ספרות', 'error'); return; }
  return enterTable('נכנסים לשולחן...', name=>TouchNet.join(c, name, myLook(), HOOKS));
}
const copy = t=>navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(()=>true, ()=>false) : Promise.resolve(false);
async function copyCode(){ toast(await copy(TouchNet.code()) ? 'הקוד הועתק' : 'הקוד: '+TouchNet.code()); }
async function shareLink(){
  const url = location.origin+location.pathname+'?room='+encodeURIComponent(TouchNet.code());
  if(navigator.share){ try{ await navigator.share({title:'בואו נשחק!', text:'הצטרפו למשחק טאצ׳ שלי:', url}); return; }catch(e){ if(e && e.name==='AbortError') return; } }
  toast(await copy(url) ? 'הקישור הועתק. אפשר להדביק אותו בוואטסאפ' : 'לא הצלחנו להעתיק. שלחו את הקוד: '+TouchNet.code());
}
function goLobby(){
  if(UI.SOLO){ goHub(); return; }
  serial++; TouchNet.stop(); hold = null; S = null; online = false; frozen = false; TurnAlert.check(false); show('screen-lobby');
}
// Back to the table this phone sat at, if it is still open. Otherwise the game against the computer, if one was left.
async function offerTable(){
  const s = TouchNet.session();
  if(!s){ offerSaved(); return; }
  let open = null; try{ open = await TouchNet.left(); }catch(e){ console.error('touch rejoin', e); }
  if(S || online) return;
  if(!open){ offerSaved(); return; }
  ask('יש לכם משחק פתוח', 'קוד הערב '+UI.ltr(open.code)+', בשם '+UI.iso(open.name)+'. לחזור לשולחן?', ()=>{ showOnline(); $('online-name').value = open.name; $('join-code').value = open.code; joinRoom(); }, ()=>{ TouchNet.forget(); offerSaved(); }, 'חזרה למשחק', 'לא עכשיו');
}

let afterRules = null;
const openInstructions = then => { afterRules = typeof then==='function' ? then : null; $('instr-modal').classList.add('show'); };
const closeInstructions = ()=>{ $('instr-modal').classList.remove('show'); if(afterRules){ const f = afterRules; afterRules = null; f(); } };
Object.assign(window, {callTouch, proveAgain, act, setup, startGame, deal, newGame, askOut, showOnline, toggleJoin, createRoom, joinRoom, copyCode, shareLink, goLobby, openInstructions, closeInstructions,
  openMenu:()=>{ $('menu-room').innerHTML = online ? 'קוד הערב: <b dir="ltr">'+TouchNet.code()+'</b>' : ''; $('menu-modal').classList.add('show'); }, closeMenu:()=>$('menu-modal').classList.remove('show'),
  goHub:()=>{ location.href = UI.HUB; }, goHome:()=>{ location.href = UI.HOME; }});

$('hero').innerHTML = Salon.hero('touch');
$('menu-hub').textContent = UI.HUB_NAME;
let rs; addEventListener('resize', ()=>{ clearTimeout(rs); rs = setTimeout(render, 80); });
const Q = new URLSearchParams(location.search), invited = (Q.get('room')||'').trim().toUpperCase();
if(UI.SOLO){ setup(); offerSaved(); } // from "השירותים": straight to the game against the computer
else if(/^[A-Z0-9]{6}$/.test(invited)){ // an invitation: the name, and in
  showOnline(); $('join-code').value = invited; $('join-row-wrap').style.display = 'block'; $('online-actions-row').style.display = 'none';
  const s = TouchNet.session(); if(s && s.code===invited){ $('online-name').value = s.name; joinRoom(); }
}
else if(Q.get('rules')==='1') openInstructions(offerTable); else offerTable();
if(window.__touchTest) window.__touch = {get S(){ return S; }, set S(v){ S = v; sel = null; note = null; frozen = false; render(); }, get frozen(){ return frozen; }, render, R};
})();
