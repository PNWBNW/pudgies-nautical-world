// free camera pictures: node ... SETFILE=json {name:[[cx,cy,cz],[tx,ty,tz]]}
const L=require('../lib.js'),fs=require('fs');
module.exports=async(page,h)=>{await page.setViewportSize({width:760,height:480});await L.gotoWV(page,h,L.seed7({},'grapes'));await L.dive(page);await L.setup(page);
await page.addStyleTag({content:'#hud,#toasts,.toast,#pause,.pause,#ch3-marks{opacity:0 !important}'});
const V=JSON.parse(fs.readFileSync(__dirname+'/'+process.env.SETFILE));
for(const[n,[c,t]]of Object.entries(V)){await page.evaluate(([c,t])=>{const d=window.__dive,P=d.P,up=c[1]>0;d.input.state.enabled=false;d.G.paused=false;const k=Math.hypot(c[0]-t[0],c[2]-t[2])||1,bx=c[0]+(c[0]-t[0])/k*7,bz=c[2]+(c[2]-t[2])/k*7;for(let i=0;i<40;i++){P.pos.x=bx;P.pos.z=bz;if(!up||i<2)P.pos.y=up?-0.3:c[1];if(up)P.dived=true;P.vel.set(0,0,0);P.yaw=Math.atan2(t[0]-bx,t[2]-bz);P.pitch=0;P.air=30;d.step(1/30)}
 const l=window.__ch3.parts.life,cam=d.camera;d.G.paused=true;d.penguin.root.visible=false;cam.position.set(...c);cam.lookAt(...t);cam.updateMatrixWorld();if(l){const g=P.ghost;P.ghost=true;for(let i=0;i<60;i++)l.update(1/30,P,0,cam);P.ghost=g}cam.position.set(...c);cam.lookAt(...t);cam.updateMatrixWorld()},[c,t]);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));await page.screenshot({path:`${__dirname}/shots/cam-${n}.png`});}
L.summary(h)};
