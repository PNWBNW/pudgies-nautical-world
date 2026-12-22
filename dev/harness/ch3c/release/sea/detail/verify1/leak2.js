// an old save (chapter two done, no ch3 at all) through the three maps, round and round by the game's own stored map; heap after gc
const L=require('../lib.js');
module.exports=async(page,h)=>{const asked=[];page.on('request',q=>asked.push(q.url().split('/').pop().split('?')[0]));const cdp=await page.context().newCDPSession(page);await cdp.send('HeapProfiler.enable');
const old=L.ch2Done();if(old.ch3||old.ranch)throw 1;await L.goto(page,h,old,'reef');const rows=[];
for(let v=0;v<4;v++)for(const m of['reef','rime','waterville']){asked.length=0;await L.setMap(page,m);const id=await page.evaluate(()=>localStorage.getItem('deep-breath-map'));await L.startDive(page,'snorkel');await page.waitForTimeout(500);
 await page.evaluate(()=>{const d=window.__dive,P=d.P,s=P.pos.clone();d.input.state.enabled=false;for(let i=0;i<150;i++){P.vel.set(0,0,0);P.pos.copy(s);P.air=30;P.yaw=i*0.05;d.step(1/30)}});await page.waitForTimeout(400);
 for(let i=0;i<3;i++)await cdp.send('HeapProfiler.collectGarbage');const u=await cdp.send('Runtime.getHeapUsage');const r=await page.evaluate(()=>{const i=window.__dive.renderer.info;return{p:i.programs.length,g:i.memory.geometries,t:i.memory.textures,ch3:!!window.__ch3,step:window.__ch3?.ch3.s.step,mode:window.__dive.G.mode,mine:window.__dive.scene.children.filter(c=>/^wv-/.test(c.name)).length}});
 rows.push({v,m,id,heap:+(u.usedSize/1e6).toFixed(1),...r,life:asked.includes('wvlife.js')});console.log(JSON.stringify(rows[rows.length-1]))}
for(const m of['reef','rime','waterville']){const q=rows.filter(r=>r.m===m);L.check(m+': programs, geometries, textures, heap steady',q[3].p<=q[1].p&&q[3].g<=q[1].g+3&&q[3].t<=q[1].t+1&&q[3].heap<q[1].heap*1.05+2,q.map(r=>[r.p,r.g,r.t,r.heap].join('/')).join(' '));L.check(m+': the new module '+(m==='waterville'?'is':'is not')+' fetched',q.every(r=>r.life===(m==='waterville')&&(r.mine>0)===(m==='waterville')))}
L.summary(h)};
