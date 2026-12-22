// the card's own count, the same frozen frame with the lane's meshes and without, 8 ways round at 22 places
const L=require('../lib.js');
module.exports=async(page,h)=>{const mob=process.argv.includes('--mobile');await page.setViewportSize(mob?{width:844,height:390}:{width:1280,height:720});await L.count(page);await L.gotoWV(page,h,L.seed7({mended:3},'mend'));await L.dive(page);await L.setup(page);
const P=[['barn in',-50,-4,-49],['barn S',-49.5,-4.2,-48.6],['barn door',-58,-3.6,-50],['barn far',-70,-3,-46],['pier W',-33,0,-60],['pier E',-44,0,-46],['pier N up',-38,0,-62],['under pier',-36,-1.6,-52],['corral1',-40,-2.6,-82],['corral3',42,-2.6,-80],['corral3 S',42,-2.6,-104],['saddle N',0,0,27],['saddle under',4,-1.6,26],['saddle W',-12,-1.4,40],['spawn',-98,-1.6,-128],['pool1',-52,-1.2,-112],['pool2',40,-1.2,-114],['flatA',-86,-1.4,106],['flatB',-112,-1.4,14],['flatC',112,-1.4,30],['town S',-6,0,-80],['ranch',-20,-2,-92]];
let wt=[0],wc=[0],bt=[0],bc=[0],all=[];
for(const[n,x,y,z]of P)for(let a=0;a<(mob?4:8);a++){const yaw=a*Math.PI/(mob?2:4);await L.stand(page,[x,y,z,x+Math.sin(yaw)*10,y,z+Math.cos(yaw)*10],a?14:45);
 await page.evaluate(()=>{window.__dive.G.paused=true});const w=await L.perFrame(page);await page.evaluate(()=>{const m=window.__ch3.parts.life.meshes();window.__w=m.map(q=>[q,q.visible]);m.forEach(q=>q.visible=false)});const o=await L.perFrame(page);await page.evaluate(()=>{window.__w.forEach(([q,v])=>q.visible=v);window.__dive.G.paused=false});
 const t=w.tri-o.tri,c=w.calls-o.calls,at=n+' '+a;all.push(t);if(t>wt[0])wt=[t,at,w.tri];if(c>wc[0])wc=[c,at];if(w.tri>bt[0])bt=[w.tri,at,'mine',t,c];if(w.calls>bc[0])bc=[w.calls,at]}
all.sort((a,b)=>a-b);console.log('views',all.length,'lane worst tri',wt,'worst calls',wc,'median',all[all.length>>1],'| busiest whole',bt,bc);
L.check('lane at most +35k tris, +10 calls',wt[0]<=35000&&wc[0]<=10);L.check('whole inside 600k/260',bt[0]<600000&&bc[0]<260);L.summary(h)};
