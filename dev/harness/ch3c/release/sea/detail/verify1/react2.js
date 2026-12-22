// real swimming (stick held forward, the game's own steps) at each kind; what is read is what the card is given
const L=require('../lib.js');
module.exports=async(page,h)=>{await page.setViewportSize({width:900,height:500});await L.gotoWV(page,h,L.seed7({},'grapes'));await L.dive(page);await L.setup(page);
await page.evaluate(()=>{const d=window.__dive,P=d.P,l=window.__ch3.parts.life;window.__go=(k,o,up)=>{const m=l.kinds[k];const find=()=>{for(let i=0;i<m.mesh.count;i++){const a=m.mesh.instanceMatrix.array;const s=3;if(Math.hypot(a[i*16+12]-o.x,a[i*16+14]-o.z)<0.05)return i}return -1};
 const a=1.1;P.pos.set(o.x+Math.sin(a)*7,up?-0.3:Math.min(-0.9,o.y+1),o.z+Math.cos(a)*7);P.vel.set(0,0,0);P.dived=true;const out=[];let mind=99;
 const st=(n,move)=>{for(let i=0;i<n;i++){P.air=30;window.__b.bot=true;window.__b.thr=move?0.6:0;P.yaw=Math.atan2(o.x-P.pos.x,o.z-P.pos.z);P.pitch=up?0:Math.atan2(o.y+0.6-P.pos.y,Math.hypot(o.x-P.pos.x,o.z-P.pos.z));if(move&&Math.hypot(o.x-P.pos.x,o.z-P.pos.z)<1.2)window.__b.thr=0;d.step(1/30);const i2=find();const K=m.k.array;out.push([+Math.hypot(o.x-P.pos.x,o.y+0.4-P.pos.y,o.z-P.pos.z).toFixed(2),i2<0?null:+K[i2*3].toFixed(2)])}window.__b.bot=false};
 st(20,false);st(110,true);return out}});
const r=await page.evaluate(()=>{const K=window.__ch3.parts.life.kinds,q={};const pick=(k,f)=>K[k].list.filter(f)[0];
 for(const k of['eels','worms','clams']){const o=pick(k,o=>o.y<-2.8&&o.y>-6);const t=window.__go(k,o);q[k]={start:t[15],atFar:t.find(v=>v[0]<4.5),last:t[t.length-1],min:Math.min(...t.map(v=>v[1]??9)),dist:t.map(v=>v[0]).filter((_,i)=>i%15===0)}}
 const c=pick('crabs',o=>!o.shore&&o.y<-2.8&&o.y>-7),x=c.x,z=c.z;window.__go('crabs',{x,y:c.y,z});q.crab=Math.hypot(c.x-x,c.z-z);
 const g=K.gulls.list.find(o=>o.state==='sit'&&o.x===-42),gy=g.y;window.__go('gulls',{x:-42,y:0,z:-46.5},true);q.gull={state:g.state,up:g.y-gy};
 const p=K.pelicans.list[0],yw=p.yaw;window.__go('pelicans',{x:p.x,y:0,z:p.z-1.6},true);q.peli={from:yw,to:p.yaw,k:p.k};q.log=window.__ch3.parts.life.log;q.bub=0;return q});
console.log(JSON.stringify(r));
L.check('eels go in as you swim up',r.eels.start[1]>0.8&&r.eels.min<0.15);L.check('worms shut as you swim up',r.worms.start[1]>0.8&&r.worms.min<0.15);L.check('clams shut',r.clams.start[1]>0.6&&r.clams.min<0.15);L.check('crab runs',r.crab>0.3,r.crab);L.check('gull flies',r.gull.up>0.8||r.gull.state==='fly');L.check('pelican turns',Math.abs(r.peli.to-r.peli.from)>0.2);
// a pair of pictures of the eels
const e=await page.evaluate(()=>{const K=window.__ch3.parts.life.kinds.eels.list,o=K.map(a=>[a,K.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<3).length]).filter(q=>q[0].y>-5.5).sort((a,b)=>b[1]-a[1])[0][0];return[o.x,o.y,o.z]});
for(const[n,d]of[['far',7.5],['near',2.4]]){await L.stand(page,[e[0]+d*0.7,e[1]+1.6,e[2]+d*0.7,e[0],e[1]+0.3,e[2]],60);await page.waitForTimeout(150);await page.screenshot({path:`${__dirname}/shots/eels-${n}.png`})}
L.summary(h)};
