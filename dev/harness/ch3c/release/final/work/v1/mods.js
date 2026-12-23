// plain load of each map, no test import: which module URLs are asked for, any warnings, any module twice
const H=require('/tmp/claude-0/s/926375762468/scratchpad/harness.js');
const L=require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js');
module.exports=async(page,h)=>{ const urls=[]; page.on('request',r=>urls.push(r.url().replace(H.ORIGIN,'')));
 for(const map of ['fresh','reef','rime','waterville']){ urls.length=0; const c=await h.browser.newContext({viewport:{width:844,height:390}}); 
  const p=await c.newPage(); const w=[]; p.on('console',m=>{if(/warn|error/.test(m.type())&&!/GL Driver/.test(m.text()))w.push(m.text())}); p.on('pageerror',e=>w.push('ERR '+e.message));
  const u=[]; p.on('request',r=>u.push(r.url().replace(H.ORIGIN,'')));
  const fs=require('fs'),path=require('path'); await c.route(H.ORIGIN+'/**',r=>{let q=decodeURIComponent(new URL(r.request().url()).pathname); if(q==='/')q='/index.html'; if(q==='/blank')return r.fulfill({status:200,contentType:'text/html',body:'x'}); const f=path.join(H.ROOT,q); if(!fs.existsSync(f))return r.fulfill({status:404,body:''}); const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'}; r.fulfill({status:200,contentType:T[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  if(map!=='fresh'){ await p.goto(H.ORIGIN+'/blank'); const s=L.seed7(); await p.evaluate(([s,map])=>{ const K=Object.keys(s); localStorage.setItem('deep-breath-map',map); localStorage.setItem('deep-breath-v1',JSON.stringify(s)); },[s,map]); }
  await p.goto(H.ORIGIN+'/index.html'); await p.waitForFunction(()=>window.__dive,null,{timeout:60000}).catch(()=>{}); await p.waitForTimeout(1500);
  const m=u.filter(x=>/^\/js\//.test(x)); const un=m.filter(x=>!/\?v=3$/.test(x)); const d=m.filter((x,i)=>m.indexOf(x)!==i);
  console.log(map,'body',await p.evaluate(()=>document.body.className),'mods',m.length,'unversioned',un,'dup',d,'warn',w,'other',u.filter(x=>!/^\/js\//.test(x)));
  await c.close(); } };
