/* A match of cards started: the owner's phone notification, and one row in the table of usage counts (no names there).
   Called once for a table, by the device that deals. The same two addresses as in src/utils/notify.js and src/utils/stats.js
   of the site; a failure never touches the game. */
(function(){
  const BASE = 'https://sshfawsafagentkefere.supabase.co';
  const KEY = 'sb_publishable_alsSqoA6sGOTUzG7HRCwqA_9MVgNxpK'; // public, the one the site uses in the browser
  const NAMES = {whist:'וויסט', sheshiyot:'שישיות', touch:'טאצ׳'};
  function post(path, headers, body){
    try{ fetch(BASE+path, {method:'POST', headers:{'Content-Type':'application/json', ...headers}, body:JSON.stringify(body)}).catch(()=>{}); }catch(e){}
  }
  // names: the people at the table, without the computer's players
  window.cardsStarted = function(id, online, names){
    const list = (names||[]).map(n=>String(n||'').trim()).filter(Boolean).slice(0,4);
    const mode = online ? 'online' : 'computer';
    post('/rest/v1/game_starts', {apikey:KEY, Prefer:'return=minimal'}, {game:id, mode, players:list.length||null});
    post('/functions/v1/notify', {}, {type:'game_start', game:NAMES[id], names:list, mode});
  };
})();
