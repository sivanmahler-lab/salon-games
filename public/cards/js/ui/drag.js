/* Dragging a card in whist and in sheshiyot: it follows the finger, and is put down where it is let go. Tapping goes on as before.
   dragCards(root, start). When a finger that went down inside root begins to move, start(target, event) returns null, or
     {el, w, h, cls, html, places, mark(at), drop(at, rect)}
   el: what is lifted (it is hidden meanwhile). w, h: the size of the card in the air. cls, html: how it looks.
   places: where cards lie on the table, see UI.dragSize: the card takes their size as it comes near.
   mark: the place that the card falls on if it is let go now, or null. It is marked, whether the card fits there or not.
   drop: at(selector) finds what lies under the finger, or under the middle of the card. True: it was put down. Otherwise it goes back. */
(function(){
  let d = null, ended = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.dragCards = function(root, start){
    root.addEventListener('pointerdown', e=>{
      if(d || !e.isPrimary || e.button) return;
      d = {root, start, id:e.pointerId, target:e.target, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, card:null};
    });
  };
  function lift(e){
    const c = d.start(d.target, e);
    if(!c){ d = null; return false; }
    const r = c.el.getBoundingClientRect(), g = document.createElement('div');
    d.card = c; d.ghost = g; d.home = {x:r.left+r.width/2, y:r.top+r.height/2};
    // The finger stays where it took the card, but never outside it.
    const inside = (v, size) => Math.max(-size*.4, Math.min(size*.4, v));
    d.gx = inside(d.x0-d.home.x, c.w); d.gy = inside(d.y0-d.home.y, c.h);
    d.size = UI.dragSize(d.x0, d.y0, c.w, c.places||[]); d.z = 1;
    g.className = c.cls; g.innerHTML = c.html; g.setAttribute('aria-hidden', 'true');
    g.style.cssText = 'position:fixed;left:0;top:0;margin:0;z-index:99990;pointer-events:none;transition:none;animation:none;width:'+c.w+'px;height:'+c.h+'px;box-shadow:0 0 0 1.5px #2A1710,0 10px 18px rgba(27,16,10,.4)';
    document.body.appendChild(g);
    c.el.style.visibility = 'hidden';
    try{ d.root.setPointerCapture(e.pointerId); }catch(err){}
    return true;
  }
  let aimed = null;
  const aim = el => { if(aimed!==el){ if(aimed) aimed.classList.remove('aim'); aimed = el; } if(el) el.classList.add('aim'); };
  const finder = (...points) => sel => { for(const [x,y] of points){ const el = document.elementFromPoint(x, y), hit = el && el.closest(sel); if(hit) return hit; } return null; };
  const spot = (x, y, w, h, z) => 'translate('+(x-w/2)+'px,'+(y-h/2)+'px) scale('+z+')';
  addEventListener('pointermove', e=>{
    if(!d || e.pointerId!==d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if(!d.card){ if(Math.hypot(d.x-d.x0, d.y-d.y0)<8 || !lift(e)) return; }
    d.z = d.size(d.x, d.y);
    d.ghost.style.transform = spot(d.x-d.gx*d.z, d.y-d.gy*d.z, d.card.w, d.card.h, d.z); // the finger stays on the same point of the card
    if(d.card.mark) aim(d.card.mark(finder([d.x, d.y], [d.x-d.gx*d.z, d.y-d.gy*d.z])) || null);
  });
  function end(e, put){
    if(!d || e.pointerId!==d.id) return;
    const s = d;
    if(!s.card){ d = null; return; }
    ended = Date.now(); aim(null);
    // A moment later: when the lifted card leaves the page before the browser has closed the touch, the next tap can get lost.
    setTimeout(()=>{
      d = null;
      const {card:c, ghost:g} = s, cx = s.x-s.gx*s.z, cy = s.y-s.gy*s.z, w = c.w*s.z, h = c.h*s.z, rect = {left:cx-w/2, top:cy-h/2, width:w, height:h, right:cx+w/2, bottom:cy+h/2};
      const at = finder([s.x, s.y], [cx, cy]);
      let done = false;
      try{ done = put && c.drop(at, rect); }catch(err){ console.error('drop failed', err); }
      const show = ()=>{ g.remove(); c.el.style.visibility = ''; };
      if(done || calm || !g.animate){ show(); return; }
      const back = g.animate([{transform:g.style.transform}, {transform:spot(s.home.x, s.home.y, c.w, c.h, 1)}], {duration:200, easing:'ease-out', fill:'forwards'});
      back.onfinish = show; setTimeout(show, 400);
    }, 0);
  }
  // The browser is told that this is no scroll or fling of its own: otherwise it takes the next tap as the one that stops the fling.
  ['touchmove','touchend'].forEach(t=>addEventListener(t, e=>{ if(d && d.card && e.cancelable) e.preventDefault(); }, {passive:false, capture:true}));
  addEventListener('pointerup', e=>end(e, true));
  addEventListener('pointercancel', e=>end(e, false));
  // A mouse that let go over the same card also clicks it.
  addEventListener('click', e=>{ if(ended && Date.now()-ended<60 && e.detail){ e.stopPropagation(); e.preventDefault(); } ended = 0; }, true);
})();
