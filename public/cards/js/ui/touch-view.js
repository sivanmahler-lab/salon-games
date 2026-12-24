/* טאצ׳, the screen: choosing a card and a place, the turns of the computer, the call "טאצ׳!", saving and the end.
   The rules and the computer's choices are in js/touch-rules.js. */
(function(){
"use strict";
const R = window.TouchRules, $ = id => document.getElementById(id);
const BOT = 'ויקטוריה', ME = 0, SAVE = 'touch_saved_game_v1';
const STEP = 1500; // between two moves of the computer: enough to see what she did, and what she missed
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let S = null, level = 'normal', myName = '', sel = null, last = null, missed = null, note = null, called = false, frozen = false, serial = 0, shown = false;

const rank = r => ({1:'A', 11:'J', 12:'Q', 13:'K'})[r] || String(r);
const SYM = {s:'♠', h:'♥', c:'♣', d:'♦'}, SUIT_HE = {s:'עלה', h:'לב', c:'תלתן', d:'מעוין'};
const RANK_HE = {1:'אס', 11:'נסיך', 12:'מלכה', 13:'מלך'};
const say = c => UI.ltr(rank(c.r)+SYM[c.s]), read = c => (RANK_HE[c.r]||c.r)+' '+SUIT_HE[c.s];
const top = a => a[a.length-1];

// ---- drawing
// A card that is covered shows only a strip on one side: its rank and suit stand there.
function strip(c, right){
  const x = right ? 77 : 23, t = rank(c.r);
  return '<svg viewBox="0 0 100 142" aria-hidden="true"><text x="'+x+'" y="52" text-anchor="middle" direction="ltr" font-family="Heebo, sans-serif" font-weight="800" font-size="'+(t==='10'?40:50)+'" letter-spacing="'+(t==='10'?-5:0)+'" fill="'+(R.red(c.s)?Salon.CARD_RED:'#2A1710')+'">'+t+'</text>'+Salon.suitPath(c.s, x, 90, .78)+'</svg>';
}
const cardHtml = (c, cls, style, inner) => '<span class="card '+cls+'"'+(style?' style="'+style+'"':'')+'>'+(inner||Salon.cardFace(rank(c.r), c.s))+'</span>';
const back = cls => '<span class="back '+(cls||'')+'">'+Salon.cardBack+'</span>';
const mark = loc => (last===loc ? ' last' : '')+(missed===loc ? ' missed' : '');

function heap(p, kind){
  const mine = p===ME, turn = S.turn===p, arr = S[kind][p], open = kind==='big' ? (turn ? S.drawn : null) : top(arr);
  const loc = (mine ? '' : 'o')+(kind==='big' && open ? 'drawn' : kind);
  const n = arr.length+(kind==='big' && open ? 1 : 0), rest = arr.length-(kind==='big' ? 0 : 1);
  const name = {small:'קטנה', big:'גדולה', trash:'זבל'}[kind];
  const hidden = kind!=='trash' && rest>0 ? back(open ? 'under' : '') : '';
  const goal = goals().includes(loc) || (mine && kind==='trash' && S.drawn && sel==='drawn');
  const label = (mine ? 'שלי, ' : BOT+', ')+'קופה '+name+', '+n+' קלפים'+(open ? ', '+read(open) : '');
  return '<button class="heap'+(sel===loc && mine ? ' sel' : '')+(goal ? ' goal' : '')+'" data-loc="'+(mine && kind==='big' && !open ? 'big' : loc)+'" aria-label="'+label+'">'
    +'<span class="slot'+(n ? '' : ' empty')+'">'+hidden+(open ? cardHtml(open, 'top'+mark(loc)) : '')+'</span>'
    +(mine ? '<span>'+name+' '+n+'</span>' : '<span><span>'+name+'</span><b>'+n+'</b></span>')+'</button>';
}
function person(p){
  const mine = p===ME, look = mine ? myLook() : 0;
  return '<div class="who-am'+(S.turn===p && !S.over ? ' on' : '')+'">'+Salon.face(look, !mine && frozen==='bot' ? 'talk' : 'table')+'<span class="nm">'+UI.esc(mine ? myName||'אני' : BOT)+'</span></div>';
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
  const a = S.cols[c], right = c<4, loc = 'c'+c, goal = goals().includes(loc); // my four rows are on the right
  const off = a.length>1 ? Math.min(size.cw*.47, (size.side-size.cw)/(a.length-1)) : 0;
  const cards = a.map((x,i)=>{ const t = i===a.length-1; return cardHtml(x, t ? 'top'+mark(loc) : '', (right?'left':'right')+':'+(i*off).toFixed(1)+'px;z-index:'+(i+1), t ? '' : strip(x, !right)); }).join('');
  return '<button class="row'+(sel===loc ? ' sel' : '')+(goal ? ' goal' : '')+'" data-loc="'+loc+'" aria-label="שורה '+(c+1)+', '+(a.length ? read(top(a)) : 'ריקה')+'">'+(cards||'<span class="slot empty"></span>')+'</button>';
}
function middleHtml(){
  const goal = sel && goals().includes('mid') ? R.midPile(S, R.cardAt(S, sel)) : -1;
  return '<button id="middle" data-loc="mid" aria-label="האמצע, '+S.mid.reduce((n,a)=>n+a.length,0)+' קלפים">'+S.mid.map((a,k)=>
    a.length ? '<span class="slot'+(goal===k?' goal':'')+'">'+cardHtml(top(a), last==='mid'+k ? 'last' : '')+'</span>'
             : '<span class="slot empty'+(goal===k?' goal':'')+'">'+Salon.suit(R.SUITS[k>>1]).replace(/fill="[^"]*"/, 'fill="#F5E6C9"')+'</span>').join('')+'</button>';
}
const goals = ()=> sel && S.turn===ME && !frozen ? R.places(S, sel) : [];

function lineText(){
  if(note) return note;
  if(S.turn!==ME) return ['התור של '+BOT+'<small>שמים לב אם היא מפספסת קלף לאמצע</small>', ''];
  if(S.drawn && sel==='drawn') return ['נפתח '+say(S.drawn)+'<small>נוגעים במקום שלו, או בזבל</small>', 'mine'];
  if(sel) return [say(R.cardAt(S, sel))+'<small>'+(goals().length ? 'נוגעים במקום מסומן' : 'אין לו כרגע מקום')+'</small>', 'mine'];
  if(R.canTurnOver(S)) return ['התור שלכם<small>הקופה הגדולה נגמרה. נגיעה בה הופכת את הזבל</small>', 'mine'];
  return ['התור שלכם<small>קודם הקופה הקטנה, אחר כך הגדולה</small>', 'mine'];
}
function render(){
  if(!S) return;
  const was = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.loc : null;
  $('them').innerHTML = person(1)+heap(1,'small')+heap(1,'big')+heap(1,'trash');
  $('me').innerHTML = person(0)+heap(0,'small')+heap(0,'big')+heap(0,'trash');
  measure();
  $('board').innerHTML = '<div class="rows" id="rows-l">'+[4,5,6,7].map(rowHtml).join('')+'</div>'+middleHtml()+'<div class="rows" id="rows-r">'+[0,1,2,3].map(rowHtml).join('')+'</div>';
  const [t, cls] = lineText();
  $('line').className = 'table-line '+cls; $('line').innerHTML = t;
  $('touch-btn').disabled = S.turn===ME || called || !!frozen || !!S.over;
  $('pass-btn').classList.toggle('off', !(S.turn===ME && !frozen && R.canPass(S)));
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

// ---- a move, mine or hers
function move(a){
  const p = S.turn, o = p===ME ? '' : 'o', foe = p===ME ? 'o' : '';
  const srcLoc = a.do==='put' ? (/^c\d/.test(a.from) ? a.from : o+a.from) : a.do==='throw' ? o+'drawn' : a.do==='open' ? o+'big' : null;
  const src = srcLoc && cardEl(srcLoc), from = src && src.getBoundingClientRect();
  const card = a.do==='put' ? R.cardAt(S, a.from) : S.drawn;
  const k = a.do==='put' && a.to==='mid' ? R.midPile(S, card) : -1;
  if(!R.play(S, a)) return false;
  sel = null; missed = null; note = null; last = null;
  let dest = null;
  if(a.do==='put'){ dest = a.to==='mid' ? 'mid' : /^c\d/.test(a.to) ? a.to : foe+a.to.slice(1); last = dest==='mid' ? 'mid'+k : dest; }
  if(a.do==='throw') dest = last = o+'trash';
  if(a.do==='open'){ if(p===ME) sel = 'drawn'; }
  if(p!==ME) note = [botSays(a, card), ''];
  if(S.turn!==p) called = false;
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
function act(a){
  if(!S || S.turn!==ME || frozen || S.over) return;
  const hadMiss = !!S.miss, turns = S.turns, before = R.toMiddle(S), card = before.length ? R.cardAt(S, before[0]) : null;
  if(!move(a)) return;
  if(S.over) return;
  // Missed a card for the middle: she may notice. When the turn has already passed there is nothing to say.
  if(!hadMiss && S.miss && S.turns===turns && R.notices(level)){ setTimeoutHere(()=>herTouch(), 650); frozen = 'wait'; render(); return; }
  if(S.turn!==ME) botSoon();
}
const setTimeoutHere = (f, ms)=>{ const n = serial; setTimeout(()=>{ if(n===serial && S && !S.over) f(); }, ms); };

function shout(){ const el = $('shout'); el.innerHTML = '<span>טאצ׳!</span>'; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 1300); }
function herTouch(){
  const m = R.touch(S); sel = null; called = false; frozen = 'bot';
  if(!m){ frozen = false; render(); return; }
  missed = where(m, ''); note = [BOT+' קראה טאצ׳!<small>'+say(m.card)+' היה צריך ללכת לאמצע. התור עובר</small>', 'peak'];
  shout(); render(); save();
  setTimeoutHere(()=>{ frozen = false; missed = null; note = null; render(); botSoon(); }, 3600);
}
// The missed card, if it is still where it was. A card that was opened from the big pile is in the trash by now.
function where(m, o){
  const loc = /^c\d/.test(m.from) ? m.from : o+(m.from==='drawn' ? 'trash' : m.from);
  const p = o ? 1 : 0, now = /^c/.test(loc) ? top(S.cols[+loc[1]]) : top(S[loc.replace(/^o/,'')][p]);
  return now && now.r===m.card.r && now.s===m.card.s ? loc : null;
}
function callTouch(){
  if(!S || S.turn===ME || called || frozen || S.over) return;
  serial++; // stops her next move
  const m = R.touch(S);
  if(!m){
    called = true; note = ['לא היה פספוס<small>'+BOT+' ממשיכה</small>', '']; render(); botSoon(); return;
  }
  frozen = 'me'; called = false; missed = where(m, 'o'); note = ['תפסתם אותה!<small>'+say(m.card)+' היה צריך ללכת לאמצע. התור שלכם</small>', 'peak'];
  shout(); render(); save();
  setTimeoutHere(()=>{ frozen = false; missed = null; note = null; render(); }, 3000);
}
function botSoon(){
  setTimeoutHere(()=>{
    if(S.turn===ME || frozen) return;
    move(R.choose(S, level));
    if(S.over) return;
    if(S.turn!==ME) botSoon();
    else setTimeoutHere(()=>{ if(S.turn===ME && !sel && !frozen && note){ note = null; render(); } }, 1800);
  }, STEP);
}

// ---- touching the cards
let tapped = {loc:null, at:0};
function tap(loc){
  if(!S || S.over) return;
  if(S.turn!==ME){ toast('עכשיו התור של '+BOT); return; }
  if(frozen) return;
  note = null;
  const again = sel===loc;
  if(sel && !again && R.canPut(S, sel, loc)) return act({do:'put', from:sel, to:loc});
  if(loc==='trash' && sel==='drawn') return act({do:'throw'});
  if(loc==='big'){ if(R.canOpen(S)) return act({do:'open'}); if(R.canTurnOver(S)) return act({do:'over'}); return; }
  if(again){
    if(R.canPut(S, loc, 'mid')) return act({do:'put', from:loc, to:'mid'});
    if(loc!=='drawn') sel = null;
    render(); return;
  }
  if(loc==='mid' || loc[0]==='o'){ toast(sel ? 'הקלף לא מתאים לכאן' : 'קודם נוגעים בקלף שרוצים להזיז'); return; }
  if(!R.cardAt(S, loc)){ if(sel) toast('הקלף לא מתאים לכאן'); return; }
  if(loc==='trash' && !R.canPut(S, 'trash', 'mid')) toast('מהזבל משחקים רק לאמצע');
  sel = loc; render();
}
$('screen-game').addEventListener('click', e=>{ const b = e.target.closest('[data-loc]'); if(b) tap(b.dataset.loc); });
let toastT;
function toast(t){ const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(()=>el.classList.remove('show'), 2000); }

// ---- starting, saving, the end
function show(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active', s.id===id));
  document.body.classList.toggle('in-game', id==='screen-game'); UI.resetScroll();
}
function setup(){
  $('setup-fields').innerHTML = UI.setupFields({name:UI.savedName('touch_player_name'), one:true});
  show('screen-setup');
}
function deal(){
  serial++; S = R.deal(); sel = last = missed = null; called = false; frozen = false;
  $('end-modal').classList.remove('show'); show('screen-game');
  note = S.turn===ME ? null : [BOT+' מתחילה<small>הקלף הפתוח שלה גבוה יותר</small>', ''];
  render(); save(); cardsStarted('touch', false, [myName]);
  if(S.turn!==ME) botSoon();
}
function startGame(){
  const o = UI.readSetup(); myName = o.name; level = o.level;
  if(myName) try{ localStorage.setItem('touch_player_name', myName); }catch(e){}
  deal();
}
function save(){ try{ if(S.over) localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, JSON.stringify({savedAt:Date.now(), state:S, level, name:myName, called})); }catch(e){} }
function saved(){ try{ const g = JSON.parse(localStorage.getItem(SAVE)||'null'); return g && g.state && g.state.cols && g.state.cols.length===8 ? g : null; }catch(e){ return null; } }
function resume(g){
  serial++; S = g.state; level = g.level; myName = g.name||''; called = !!g.called; sel = S.turn===ME && S.drawn ? 'drawn' : null; last = missed = note = null; frozen = false;
  show('screen-game'); render(); if(S.turn!==ME) botSoon();
}
function end(){
  const w = S.over.winner, a = R.left(S,0), b = R.left(S,1);
  $('end-box').innerHTML = Salon.face(w===1 ? 0 : myLook(), 'yes').replace('viewBox="-62 -286 124 176"', 'viewBox="-110 -290 220 290"')
    +'<div class="match-winner">'+(w===0 ? 'ניצחתם!' : w===1 ? BOT+' ניצחה' : 'תיקו')+'</div>'
    +'<p class="note-p">'+(S.over.stuck ? 'לאף אחד לא נשאר מה לשחק, אז סופרים: נשארו לכם '+a+' קלפים, ול'+BOT+' '+b+'.' : w===0 ? 'נפטרתם מכל הקלפים. ל'+BOT+' נשארו '+b+'.' : BOT+' נפטרה מכל הקלפים. לכם נשארו '+a+'.')+'</p>'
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
let afterRules = null;
const openInstructions = then => { afterRules = typeof then==='function' ? then : null; $('instr-modal').classList.add('show'); };
const closeInstructions = ()=>{ $('instr-modal').classList.remove('show'); if(afterRules){ const f = afterRules; afterRules = null; f(); } };
Object.assign(window, {callTouch, act, startGame, deal, ask, openInstructions, closeInstructions,
  openMenu:()=>$('menu-modal').classList.add('show'), closeMenu:()=>$('menu-modal').classList.remove('show'),
  goHub:()=>{ location.href = UI.HUB; }, goHome:()=>{ location.href = UI.HOME; }});

$('hero').innerHTML = Salon.hero('touch');
$('to-hub').textContent = $('menu-hub').textContent = UI.HUB_NAME;
let rs; addEventListener('resize', ()=>{ clearTimeout(rs); rs = setTimeout(render, 80); });
setup();
let rules = false; try{ rules = new URLSearchParams(location.search).get('rules')==='1'; }catch(e){}
if(rules) openInstructions(offerSaved); else offerSaved();
if(window.__touchTest) window.__touch = {get S(){ return S; }, set S(v){ S = v; sel = null; note = null; frozen = false; called = false; render(); }, render, R};
})();
