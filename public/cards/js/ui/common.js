/* Shared helpers for whist.html, sheshiyot.html and touch.html.
 *   UI.iso(name)   wraps a player name so digits / Latin letters in it never jump sides in Hebrew text
 *   UI.ltr(text)   keeps "-10", "2–10", "Q♠" in left-to-right order inside Hebrew text
 *   UI.esc(text)   escapes text that goes into innerHTML (names are typed by other players)
 *   UI.net(p)      rejects when the server does not answer, so no online action can hang silently
 *   UI.netError(e) a Hebrew message for any online failure; the raw error goes to the console only
 *   UI.onlineMsg / UI.busy  status line and button state on the online setup screen
 */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const iso = s => '\u2068'+String(s==null?'':s)+'\u2069';
  const ltr = s => '\u2066'+String(s==null?'':s)+'\u2069';

  // Opened from "השירותים" of the site (?solo=1): only against the computer, and the way back leads there.
  let SOLO = false;
  try{ SOLO = new URLSearchParams(location.search).get('solo')==='1'; }catch(e){}
  const HUB = SOLO ? '../?alone' : './index.html', HUB_NAME = SOLO ? 'לשירותים' : 'ללובי הקלפים';
  if(SOLO) document.addEventListener('DOMContentLoaded', ()=>document.querySelectorAll('button').forEach(b=>{ if(b.textContent==='ללובי הקלפים') b.textContent = HUB_NAME; }));

  function net(promise, ms){
    let t;
    const limit = new Promise((_, rej)=>{ t = setTimeout(()=>{ const e = new Error('timeout'); e.code = 'TIMEOUT'; rej(e); }, ms||12000); });
    return Promise.race([promise, limit]).finally(()=>clearTimeout(t));
  }
  function netError(e){
    const s = ((e && e.code)||'')+' '+((e && e.message)||'');
    if(/permission[_ -]?denied/i.test(s)) return 'השרת לא מאשר כרגע משחקים אונליין. אפשר לשחק מול המחשב, ולנסות שוב מאוחר יותר.';
    if(/timeout|network|disconnect|offline|unavailable|no-sdk/i.test(s)) return 'אין תשובה מהשרת. בדקו את החיבור לאינטרנט ונסו שוב.';
    return 'משהו השתבש. נסו שוב בעוד רגע.';
  }
  function onlineMsg(text, kind){
    const el = document.getElementById('online-msg');
    if(!el) return;
    el.className = 'online-msg'+(text ? ' show '+(kind||'info') : '');
    el.textContent = text||'';
    if(text && el.scrollIntoView) el.scrollIntoView({block:'nearest'});
  }
  function busy(on){
    ['create-room-btn','show-join-btn','join-room-btn','create-room-link'].forEach(id=>{ const b = document.getElementById(id); if(b) b.disabled = !!on; });
  }

  function resetScroll(){
    window.scrollTo(0,0);
    document.querySelectorAll('.screen, #table-wrap').forEach(el=>{ el.scrollTop = 0; });
  }
  // Every window opens at its top, and closing one always leaves the page at the top.
  function watchModals(){
    new MutationObserver(list=>{
      for(const m of list){
        const el = m.target;
        if(!el.classList || !el.classList.contains('modal-bg')) continue;
        const was = / show( |$)/.test(' '+(m.oldValue||'')), is = el.classList.contains('show');
        if(is && !was){ const box = el.firstElementChild; if(box) box.scrollTop = 0; }
        if(was && !is) resetScroll();
      }
    }).observe(document.body, {attributes:true, attributeFilter:['class'], attributeOldValue:true, subtree:true});
  }
  if(document.body) watchModals(); else document.addEventListener('DOMContentLoaded', watchModals);

  // Tiles that act as buttons also work from the keyboard.
  document.addEventListener('keydown', e=>{
    if((e.key==='Enter' || e.key===' ') && e.target.matches && e.target.matches('[role="button"]')){ e.preventDefault(); e.target.click(); }
  });

  // ---- Setup screen shared by both games ----
  const NO_NAME = ['', 'את/ה', 'אני'];
  function savedName(ownKey){
    try{
      for(const k of [ownKey, 'whist_player_name', 'sheshiyot_player_name']){
        const v = (localStorage.getItem(k)||'').trim();
        if(!NO_NAME.includes(v)) return v;
      }
    }catch(e){}
    return '';
  }
  const pref = (k, d)=>{ try{ return localStorage.getItem(k)||d; }catch(e){ return d; } };
  const setPref = (k, v)=>{ try{ localStorage.setItem(k, v); }catch(e){} };
  // The figure this player sits as. The button moves to the next one.
  function lookRow(){
    let v = Salon.myLook(); if(v===null) v = 1;
    return '<div class="look-row"><div id="my-look">'+Salon.face(v)+'</div><button type="button" class="btn-secondary" onclick="UI.changeLook()">להחליף דמות</button></div>';
  }
  function changeLook(taken){
    const cur = Salon.myLook(), v = Salon.nextLook(cur===null ? 1 : cur, taken);
    Salon.setMyLook(v);
    const el = document.getElementById('my-look'); if(el) el.innerHTML = Salon.face(v);
    return v;
  }
  // The four seats of a room that waits for players. empty: what an empty seat will be.
  function waitingSeats(players, me, empty){
    let h = '';
    for(let p=0;p<4;p++){
      const x = players[p] && players[p].joined ? players[p] : null;
      h += x ? '<div class="pl">'+Salon.face(Salon.lookFor(p, x.name, true, looksOf(players)))+'<span>'+esc(x.name)+'</span></div>'
             : '<div class="pl empty"><div class="no-face"></div><span>'+empty+'</span></div>';
    }
    return h;
  }
  function looksOf(players){
    const o = {};
    for(let p=0;p<4;p++) if(players && players[p] && players[p].joined && Number.isInteger(players[p].look)) o[p] = players[p].look;
    return o;
  }
  const LEVEL_NOTE = {easy:'הבוטים טועים ומפספסים מדי פעם', normal:'הבוטים משחקים הכי טוב שהם יודעים'};
  // טאצ׳: one player of the computer, and what the level means there
  const TOUCH_NOTE = {easy:'ויקטוריה מפספסת הרבה, ולא תמיד שמה לב כשאתם מפספסים', normal:'ויקטוריה מפספסת רק לפעמים, ושמה לב כמעט תמיד'};
  let levelNote = LEVEL_NOTE;
  function seg(id, label, options, value){
    return '<div class="field"><label id="'+id+'-l">'+label+'</label><div class="seg" id="'+id+'" role="group" aria-labelledby="'+id+'-l" data-value="'+value+'">'
      + options.map(o=>'<button type="button" data-v="'+o[0]+'" aria-pressed="'+(o[0]===value)+'" onclick="UI.pick(this)">'+o[1]+'</button>').join('')
      + '</div>'+(id==='set-level' ? '<div class="seg-note">'+levelNote[value]+'</div>' : '')+'</div>';
  }
  function pick(btn){
    const g = btn.parentElement;
    g.dataset.value = btn.dataset.v;
    g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', b===btn));
    if(g.id==='set-level') g.nextElementSibling.textContent = levelNote[btn.dataset.v];
  }
  function setupFields(o){
    levelNote = o.one ? TOUCH_NOTE : LEVEL_NOTE;
    return lookRow() + '<div class="field"><label for="inp-name">השם שלכם</label><input id="inp-name" value="'+esc(o.name)+'" maxlength="12" placeholder="אפשר להשאיר ריק" autocomplete="off"></div>'
      + (o.bots ? seg('set-bots', 'כמה בוטים?', [['1','1'],['2','2'],['3','3']], pref('cards_bots','3')) : '')
      + seg('set-level', o.one ? 'איזו רמה?' : 'רמת הבוטים', [['easy','קלה'],['normal','רגילה']], pref('cards_bot_level','normal'));
  }
  function readSetup(){
    const v = id=>{ const el = document.getElementById(id); return el ? el.dataset.value : null; };
    const bots = v('set-bots'), level = v('set-level')||'normal';
    if(bots) setPref('cards_bots', bots);
    setPref('cards_bot_level', level);
    return {name:document.getElementById('inp-name').value.trim(), bots:bots ? +bots : 3, level};
  }

  // The ways out of the "against the computer" setup.
  const setupOut = ()=> SOLO
    ? '<div class="ways-out"><button class="btn-secondary" onclick="goHub()">'+HUB_NAME+'</button><button class="btn-secondary" onclick="goHome()">לדף הבית</button></div>'
    : '<button class="btn-secondary" onclick="goLobby()">חזרה</button>';

  // A card in the air changes its size on the way: as it was where it was lifted, and as the cards of the table when it is over a
  // place. It goes by the nearest place, whether the card fits there or not, so it gives nothing away.
  // x0, y0: where the finger took it. w: its width there. places: [{r: rectangle, w: width of a card there}]. Returns (x, y) => scale.
  function dragSize(x0, y0, w, places){
    const LIFT = 1.08, NEAR = 14; // a little larger than the cards that lie on the table; full change just before the place itself
    const nearest = (x, y) => places.reduce((best, p)=>{
      const d = Math.hypot(Math.max(p.r.left-x, 0, x-p.r.right), Math.max(p.r.top-y, 0, y-p.r.bottom));
      return !best || d<best.d ? {d, w:p.w} : best;
    }, null);
    const start = nearest(x0, y0);
    if(!start) return ()=>LIFT;
    return (x, y)=>{
      const n = nearest(x, y), way = start.d-NEAR, t = way<=0 ? 1 : Math.max(0, Math.min(1, (start.d-n.d)/way));
      return LIFT*(1+(n.w/w-1)*t);
    };
  }
  window.UI = {dragSize, setupOut, SOLO, HUB, HUB_NAME, HOME:'https://salongames.co.il/', lookRow, changeLook, waitingSeats, looksOf, savedName, setupFields, readSetup, pick, botLevel:()=>pref('cards_bot_level','normal'), esc, iso, ltr, net, netError, onlineMsg, busy, resetScroll};
})();
