/* The rules of טאצ׳, and the computer that plays it. No screen here, so whole games can be run in Node.
   Two players, a whole pack each. For each: a small pile (12 closed and the 13th open), a big closed pile (35), a trash pile,
   and four rows on the table. In the middle, eight suits are built from the ace to the king.
   Decided by the owner: the small pile comes first, then the big one; a card of the big pile that has no place goes to the
   trash and the turn passes; the trash is played only to the middle. The middle is a must, the sides are free: "טאצ׳" is said
   only when a card that could go to the middle was missed, and then the turn passes.
   An empty place on the table is filled from the small pile before the big one is opened, and from the big one only when the
   small one is finished. The top card of another row may move there too, whatever it is.
   A turn may end with a place left empty: the other player gains it, and nothing is said about it.
   The rows may be played as long as the big pile is closed. Once a card of it is opened, only that card is played, or thrown.
   A card for the middle that lies in a row under other cards counts too, when there is a way to free it (see dig). Moving cards
   on the way to it is no mistake; opening the big pile, ending the turn or closing the way is. Whoever says טאצ׳ on such a card
   proves it: plays the table as it was before the mistake, in the place of the one who made it and with that one's cards. A proof
   that fails costs nothing, and the turn goes on.
   Taken from "Russian Bank": building down in changing colours, loading the other player's piles, turning the trash over. */
(function(root){
  const SUITS = ['s','h','c','d'], red = s => s==='h' || s==='d', top = a => a[a.length-1];
  const other = p => 1-p;

  function deal(rnd){
    rnd = rnd || Math.random;
    const S = {small:[], big:[], trash:[[],[]], cols:[], mid:[[],[],[],[],[],[],[],[]], drawn:null, called:false, turn:0, turns:0, idle:0, moved:false, miss:null, prev:null, proof:null, over:null};
    for(let p=0;p<2;p++){
      const d = [];
      for(const s of SUITS) for(let r=1;r<=13;r++) d.push({r, s});
      for(let i=51;i>0;i--){ const j = Math.floor(rnd()*(i+1)); [d[i],d[j]] = [d[j],d[i]]; }
      for(let c=0;c<4;c++) S.cols[p*4+c] = [d.pop()];
      S.small[p] = d.splice(0,13);
      S.big[p] = d;
    }
    S.turn = top(S.small[1]).r > top(S.small[0]).r ? 1 : 0;
    return S;
  }

  // ---- places: 'small' 'drawn' 'trash' and 'c0'..'c7' to take from; 'mid' 'c0'..'c7' 'osmall' 'otrash' to put on
  const col = x => /^c\d$/.test(x) ? +x[1] : -1;
  function cardAt(S, from){
    const p = S.turn, c = col(from);
    if(c>=0) return top(S.cols[c])||null;
    return from==='small' ? top(S.small[p])||null : from==='trash' ? top(S.trash[p])||null : from==='drawn' ? S.drawn : null;
  }
  function midPile(S, card){
    const k = SUITS.indexOf(card.s)*2;
    return S.mid[k].length===card.r-1 ? k : S.mid[k+1].length===card.r-1 ? k+1 : -1;
  }
  function canPut(S, from, to){
    const card = cardAt(S, from), p = S.turn;
    if(!card || from===to) return false;
    if(S.drawn && from!=='drawn') return false; // an opened card is played before anything else
    if(to==='mid') return midPile(S, card)>=0;
    if(from==='trash') return false;
    const c = col(to);
    if(c>=0){
      const on = top(S.cols[c]);
      if(!on) return from!=='drawn' || !S.small[p].length; // from another row too
      return on.r===card.r+1 && red(on.s)!==red(card.s);
    }
    const on = top(to==='osmall' ? S.small[other(p)] : to==='otrash' ? S.trash[other(p)] : []);
    return !!on && on.s===card.s && Math.abs(on.r-card.r)===1;
  }
  const FROM = ['small','drawn','trash','c0','c1','c2','c3','c4','c5','c6','c7'], COLS = FROM.slice(3);
  const TO = ['mid'].concat(COLS, ['osmall','otrash']);
  const places = (S, from) => TO.filter(to=>canPut(S, from, to));
  const toMiddle = S => FROM.filter(f=>canPut(S, f, 'mid'));
  const smallToTable = S => COLS.some(c=>canPut(S, 'small', c));

  // What the player to move overlooks by doing this. null: nothing.
  function missedBy(S, act){
    if(act.do==='put' && act.to==='mid') return null;
    const m = toMiddle(S);
    if(m.length) return {from:m[0], card:cardAt(S, m[0]), steps:0, board:null};
    const d = dig(S);
    if(!d) return null;
    if(act.do==='put'){ // still on the way to it, or not sure that the way was closed
      const s = copy(S); apply(s, act);
      if(s.over || toMiddle(s).length || dig(s)!==null) return null;
    }
    return {from:d.from, card:d.card, steps:d.steps, board:snapshot(S)};
  }
  // The shortest way to free a card for the middle that lies under others in a row: {from, card, steps, first}. null: there is none.
  // false: too many ways to be sure. Uses only what is seen: the small pile gives its open card, never the closed one under it.
  const WAYS = 4000;
  function dig(S, max){
    if(!S.cols.some(a=>a.some((x,i)=>i<a.length-1 && midPile(S, x)>=0))) return null;
    const id = x => x ? x.r+x.s : '-', foe = other(S.turn);
    const key = s => s.cols.map(a=>a.map(id).join('')).sort().join('|')+'/'+id(top(s.small[foe]))+id(top(s.trash[foe]))+(s.small[s.turn].length===S.small[s.turn].length)+!!s.drawn;
    const seen = new Set([key(S)]);
    let line = [{s:S, first:null}];
    for(let steps=1; line.length && !(steps>max); steps++){
      const next = [];
      for(const n of line){
        const small = !S.used && n.s.small[S.turn].length===S.small[S.turn].length;
        for(const a of n.s.drawn ? ['drawn'] : small ? ['small'].concat(COLS) : COLS){
          let bare = false; // one empty place is like another
          for(const b of TO){
            if(b==='mid' || !canPut(n.s, a, b)) continue;
            if(col(b)>=0 && !n.s.cols[col(b)].length){ if(bare || col(a)>=0 && n.s.cols[col(a)].length===1) continue; bare = true; }
            const s = copy(n.s), act = {do:'put', from:a, to:b}, first = n.first||act;
            apply(s, act);
            const c = col(a), free = c>=0 && top(s.cols[c]);
            if(free && midPile(s, free)>=0) return {from:a, card:free, steps, first};
            const k = key(s);
            if(seen.has(k)) continue;
            if(seen.size>=WAYS) return false;
            seen.add(k); next.push({s, first});
          }
        }
      }
      line = next;
    }
    return null;
  }
  // The small pile goes to an empty place before the big pile may be opened.
  const smallFirst = S => S.small[S.turn].length>0 && S.cols.some(a=>!a.length);
  const canOpen = S => !S.drawn && S.big[S.turn].length>0 && !smallFirst(S);
  const canTurnOver = S => !S.drawn && !S.big[S.turn].length && S.trash[S.turn].length>0;
  const canPass = S => !S.drawn && !S.big[S.turn].length && !S.trash[S.turn].length;
  const left = (S, p) => S.small[p].length+S.big[p].length+S.trash[p].length+(S.drawn && S.turn===p ? 1 : 0);

  function endTurn(S){
    if(S.drawn){ S.trash[S.turn].push(S.drawn); S.drawn = null; }
    S.idle = S.moved ? 0 : S.idle+1;
    S.moved = false; S.miss = S.prev = S.proof = null; S.called = false; S.turns++;
    S.turn = other(S.turn);
    // Nobody can get on: everything was turned over twice and no card found a place.
    if(S.idle > 2*Math.max(4, 2*Math.max(left(S,0)-S.small[0].length, left(S,1)-S.small[1].length)+4) || S.turns>=900){
      const a = left(S,0), b = left(S,1);
      S.over = {winner:a<b ? 0 : b<a ? 1 : -1, stuck:true};
    }
  }
  // act: {do:'put',from,to} | {do:'open'} | {do:'over'} | {do:'throw'} | {do:'pass'}. False when it is not allowed.
  function play(S, act){
    if(S.over || S.proof) return false;
    const ok = act.do==='put' ? canPut(S, act.from, act.to) : act.do==='open' ? canOpen(S) : act.do==='over' ? canTurnOver(S)
      : act.do==='throw' ? !!S.drawn : act.do==='pass' ? canPass(S) : false;
    if(!ok) return false;
    const m = missedBy(S, act);
    if(m && !(m.steps && S.miss && !S.miss.steps)) S.miss = m; // a card that lay open is the plainer mistake
    if(act.do==='open' || act.do==='over') S.prev = snapshot(S);
    apply(S, act);
    return true;
  }
  function apply(S, act){
    const p = S.turn;
    if(act.do==='open') S.drawn = S.big[p].pop();
    else if(act.do==='over'){ S.big[p] = S.trash[p].reverse(); S.trash[p] = []; }
    else if(act.do==='throw' || act.do==='pass') endTurn(S);
    else {
      const card = cardAt(S, act.from), c = col(act.from), t = col(act.to);
      if(c>=0) S.cols[c].pop(); else if(act.from==='small') S.small[p].pop(); else if(act.from==='trash') S.trash[p].pop(); else S.drawn = null;
      if(act.to==='mid') S.mid[midPile(S, card)].push(card);
      else if(t>=0) S.cols[t].push(card);
      else (act.to==='osmall' ? S.small : S.trash)[other(p)].push(card);
      if(c<0 || act.to==='mid') S.moved = true;
      if(!left(S, p)) S.over = {winner:p};
    }
  }
  // The other player says טאצ׳. {miss}: a card that lay open was missed, and the turn has passed. {proof}: it has to be proved now,
  // whether there is something to prove or not, so the call itself tells nothing. {early}: nothing was opened or closed yet.
  function claim(S){
    if(S.over || S.proof || S.called) return null;
    if(S.miss && !S.miss.steps){ const m = S.miss; endTurn(S); return {miss:m}; }
    if(!S.miss && !S.prev) return {early:true};
    S.proof = {board:null}; restart(S);
    return {proof:true};
  }
  // The proof is played on a table of its own. used: the open card of the small pile was played, and the one under it stays closed.
  function restart(S){ S.proof.board = snapshot(S.miss ? S.miss.board : S.prev); }
  const canProve = (b, from, to) => !(from==='small' && b.used) && canPut(b, from, to);
  // One move of the proof. null: not allowed. {done:card}: the card reached the middle, and the turn has passed.
  function prove(S, act){
    const b = S.proof && S.proof.board;
    if(!b || act.do!=='put' || !canProve(b, act.from, act.to)) return null;
    const card = cardAt(b, act.from);
    apply(b, act); b.over = null;
    if(act.from==='small') b.used = true;
    if(act.to!=='mid') return {done:null};
    endTurn(S);
    return {done:card};
  }
  function giveUp(S){ S.proof = null; S.called = true; }
  // The next move of a proof, for the computer.
  function nextProof(S){
    const b = S.proof.board, m = toMiddle(b).find(f=>col(f)>=0), d = m ? null : dig(b);
    return m ? {do:'put', from:m, to:'mid'} : d ? d.first : null;
  }

  // The same table from the other side.
  function flip(S){
    const f = a => [a[1], a[0]], c = x => x && /^c\d$/.test(x) ? 'c'+(+x[1]+4)%8 : x;
    return {...S, small:f(S.small), big:f(S.big), trash:f(S.trash), cols:S.cols.slice(4).concat(S.cols.slice(0,4)), turn:other(S.turn),
      miss:S.miss ? {...S.miss, from:c(S.miss.from), board:S.miss.board ? flip(S.miss.board) : null} : null,
      prev:S.prev ? flip(S.prev) : null, proof:S.proof ? {...S.proof, board:flip(S.proof.board)} : null, over:S.over ? {...S.over, winner:S.over.winner<0 ? -1 : other(S.over.winner)} : null};
  }
  const flipAct = a => a && a.do==='put' ? {...a, from:/^c/.test(a.from) ? 'c'+(+a.from[1]+4)%8 : a.from, to:/^c/.test(a.to) ? 'c'+(+a.to[1]+4)%8 : a.to} : a;

  // ---- the computer. level: 'easy' | 'normal'
  const copy = S => ({...S, small:S.small.map(a=>a.slice()), big:S.big, trash:S.trash.map(a=>a.slice()), cols:S.cols.map(a=>a.slice()), mid:S.mid.map(a=>a.slice())});
  const snapshot = S => ({...copy(S), big:S.big.map(a=>a.slice()), used:false, miss:null, prev:null, proof:null, over:null});
  // The first of up to three moves between the rows that make place for something useful.
  function prepare(S, depth){
    const good = s => toMiddle(s).length || smallToTable(s) || (s.drawn && COLS.some(c=>canPut(s,'drawn',c)));
    let line = [{s:S, first:null}]; const seen = new Set();
    for(let d=0; d<depth; d++){
      const next = [];
      for(const n of line) for(const a of COLS) for(const b of COLS){
        if(!canPut(n.s, a, b)) continue;
        const s = copy(n.s), act = {do:'put', from:a, to:b};
        apply(s, act);
        const key = s.cols.map(c=>c.length+(top(c)?top(c).r+top(c).s:'')).join();
        if(seen.has(key)) continue;
        seen.add(key);
        const first = n.first||act;
        if(good(s)) return first;
        next.push({s, first});
      }
      line = next.slice(0,60);
    }
    return null;
  }
  function choose(S, level, rnd){
    rnd = rnd || Math.random;
    const easy = level==='easy', put = (from, to) => ({do:'put', from, to});
    const m = toMiddle(S), way = !m.length && dig(S, SEES[level]||SEES.normal);
    const blind = (m.length>0 || !!way) && rnd() < (easy ? .3 : .1); // overlooks the middle this time
    const by = f => f==='small' ? 0 : f==='drawn' ? 1 : f==='trash' ? 2 : 3;
    if(m.length && !blind) return put(m.sort((a,b)=>by(a)-by(b))[0], 'mid');
    if(way && !blind) return way.first;
    const load = f => ['osmall','otrash'].find(t=>canPut(S, f, t));
    const row = f => COLS.filter(c=>canPut(S, f, c)).sort((a,b)=>S.cols[+b[1]].length-S.cols[+a[1]].length)[0]; // an empty place only when there is no other
    for(const f of ['small','drawn']){
      const t = load(f) || row(f);
      if(t) return put(f, t);
    }
    if(!easy) for(const c of COLS){ const t = load(c); if(t) return put(c, t); }
    if(!blind){ const a = prepare(S, easy ? 1 : 3); if(a) return a; }
    if(S.drawn) return {do:'throw'};
    return canOpen(S) ? {do:'open'} : canTurnOver(S) ? {do:'over'} : {do:'pass'};
  }
  const SEES = {easy:1, normal:3}; // how many moves ahead it sees a way to a covered card
  const notices = (level, rnd, miss) => !(miss && miss.steps>(SEES[level]||SEES.normal)) && (rnd||Math.random)() < (level==='easy' ? .35 : .85);

  const api = {deal, play, claim, restart, canProve, prove, giveUp, nextProof, flip, flipAct, choose, notices, places, canPut, cardAt, midPile, canOpen, canTurnOver, canPass, smallFirst, left, toMiddle, dig, SUITS, red};
  if(typeof module!=='undefined' && module.exports) module.exports = api; else root.TouchRules = api;
})(typeof window!=='undefined' ? window : globalThis);
