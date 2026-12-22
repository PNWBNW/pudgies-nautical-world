// the crab whose run starts on Saddle Key's blue tank: watched from the water by the porch for 60 s; and the anemones over the waves
const L=require('../lib.js');
module.exports=async(page,h)=>{await page.setViewportSize({width:1000,height:520});await L.gotoWV(page,h,L.seed7({},'grapes'));await L.dive(page);await L.setup(page);
await L.stand(page,[-1,0,30,-1,1.4,38],70);
const r=await page.evaluate(()=>{const d=window.__dive,P=d.P,l=window.__ch3.parts.life,c=l.kinds.crabs.list.find(o=>o.shore&&Math.abs(o.run.x)<0.01&&o.run.z===34.6);let n=0,worst=0,at,us=[1,0],shot=null;for(let i=0;i<3600;i++){P.pos.x=-1;P.pos.z=30;P.vel.set(0,0,0);P.air=30;d.step(1/60);const y=l.landY(c.x,c.z,true),g=Math.abs(c.y-y);us=[Math.min(us[0],c.u),Math.max(us[1],c.u)];if(g>0.05)n++;if(g>worst){worst=g;at=[c.x,c.y,c.z,y].map(v=>+v.toFixed(2))}}
 c.u=0.29;c.tu=0.29;c.wait=9;c.scare=c.still=0;d.step(1/60);return{ran:us,framesOff:n,worst,at,now:[c.x,c.y,c.z]}});
console.log(JSON.stringify(r));L.check('the tank crab stays within 5 cm of the ground',r.worst<=0.05,`${r.worst.toFixed(2)} m`);
await page.evaluate(()=>{const d=window.__dive,c=window.__ch3.parts.life.kinds.crabs.list.find(o=>o.shore&&Math.abs(o.run.x)<0.01&&o.run.z===34.6);c.u=0.295;c.tu=0.295;c.wait=9;d.P.pos.x=-1;d.P.pos.z=30;d.step(1/60);d.G.paused=true});await page.waitForTimeout(200);await page.screenshot({path:__dirname+'/shots/r1-crab-player.png'});
await page.evaluate(()=>{const c=window.__dive.camera;c.position.set(-0.6,1.9,33.2);c.lookAt(-3,1.4,35);c.updateMatrixWorld()});await page.waitForTimeout(250);await page.screenshot({path:__dirname+'/shots/r1-crab-close.png'});await page.evaluate(()=>{window.__dive.G.paused=false});
L.summary(h)};
