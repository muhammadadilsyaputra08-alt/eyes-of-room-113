import sys, json
from playwright.sync_api import sync_playwright
BOT = r"""
async () => {
  const {G,UI,Core,Logic,DATA} = window.__eor; const S=()=>Core.S; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const log=[]; window.__log=log;
  // auto-handler untuk UI modal/narasi
  setInterval(()=>{
    if (UI.narr) UI.narr.finish(true);
    const c=document.querySelector('.chcard,.cgview'); if(c) c.click();
    const v=document.querySelector('.modal[data-modal=verdict]');
    if(v){ const t=v.querySelector('h2').textContent; [...v.querySelectorAll('.btn')].find(b=>b.textContent.includes(t.includes('Victor')?'keliru':'sengaja')).click(); }
  },60);
  UI.puzzle = async()=>true;                       // widget puzzle diuji terpisah
  const settle=async()=>{ for(let i=0;i<120;i++){ await sleep(40); if(!UI.busy()) return; } };
  const {Dialogue} = await import('./js/dialogue.js');
  const go=async loc=>{ if(Core.S.loc!==loc){ const ok=await G.tryTravel(loc,{quiet:true}); if(!ok) return false;} return true; };
  const sweep=async()=>{ // interaksi semua hotspot non-move di semua lokasi terbuka
    for(const loc of Object.keys(Logic.LOCS)){
      if(!G.unlocked(loc)) continue;
      await go(loc);
      for(const pass of [0,1]) for(const h of G.hotspotsFor(loc)){ if(h.type==='move') { if(Logic.RULES[h.key]&&Logic.RULES[h.key].door) await G.interact(h); continue; } await G.interact(h); await settle(); }
    }
  };
  const talkAll=async()=>{
    for(const c of ['arthur','victor','evelyn','daniel','marcus']){
      const n=Logic.NPCS[c]; if(!Logic.check(n.cond)) continue;
      const d=DATA['dlg_'+c]; Dialogue.char=c; Dialogue.d=d; Dialogue.active=true; Dialogue.root=document.createElement('div'); document.querySelector('#dlg').append(Dialogue.root);
      Dialogue.updateTalked(); Core.S.flags['talked_'+c]=true;
      for(const t of d.topics){ for(const how of ['casual','direct']) Dialogue.respond(t,how); for(const id of Object.keys(t.evidence)) if(Core.has.ev(id)) Dialogue.respond(t,'evidence',id); }
      Dialogue.updateTalked(); Dialogue.close();
    }
  };
  const board=async()=>{
    for(const c of DATA.evidence.contradictions){ const e=c.evidence.filter(x=>Core.has.ev(x)); if(e.length>=2 && !Core.S.co.solved.includes(c.id)){ Core.S.board.placed.push(...e.filter(x=>!Core.S.board.placed.includes(x))); e.forEach((x,i)=>Core.S.board.pos[x]={x:20+i*130,y:20}); const r=G.link(e[0],e[1],'contra'); if(r.rec&&r.rec.co) await G.solveCo(r.rec.co); await settle(); } }
    for(const s of Logic.SUPPORTS){ if(Core.has.ev(s.a)&&Core.has.ev(s.b)) G.link(s.a,s.b,'support'); }
  };
  const combos=async()=>{ for(const c of DATA.items.combinations){ if(c.inputs.every(i=>Core.has.item(i))) await G.combine(c.inputs[0],c.inputs[1]); await settle(); } };
  const rounds=[];
  for(let r=0;r<40 && Core.S.ch<8;r++){ console.log('round',r,Core.S.ch,Core.S.ev.length);
    const before=Core.S.ch;
    await sweep(); await talkAll(); await combos(); await board(); await sweep(); await sleep(900); await settle(); await sleep(900); await settle();
    rounds.push([r,Core.S.ch,Core.S.ev.length,Core.S.items.length,Core.S.co.solved.length]);
    if(Core.S.ch===before && r>3 && rounds.slice(-4).every(x=>x[2]===rounds[rounds.length-1][2]&&x[1]===before)) break;
  }
  window.__dump=JSON.stringify(Core.S); return {missing:DATA.evidence.evidence.map(e=>e.id).filter(i=>!Core.has.ev(i)), ch:Core.S.ch, rounds:rounds.slice(-6), ev:Core.S.ev.length, items:Core.S.items, co:Core.S.co.solved, flags:Object.keys(Core.S.flags).length, goal: Logic.GOALS[Core.S.ch] && Logic.GOALS[Core.S.ch].all.filter(p=>!Logic.check(p))};
}
"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(viewport={'width':960,'height':540})
    errs=[]; p.on('console', lambda m: (errs.append(m.text) if m.type=='error' else print('LOG',m.text,flush=True))); p.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    p.goto('http://localhost:8123/index.html'); p.wait_for_selector('.titlescr')
    p.click('text=Game Baru'); p.wait_for_selector('.chcard'); p.click('.chcard')
    p.wait_for_timeout(500)
    res = p.evaluate(BOT)
    print(json.dumps(res, ensure_ascii=False)); print('ERRORS', json.dumps(errs[:8]))
    open('/tmp/claude-0/state_ch8.json','w').write(p.evaluate('window.__dump')); p.screenshot(path=sys.argv[1]+'/bot_end.png'); b.close()
