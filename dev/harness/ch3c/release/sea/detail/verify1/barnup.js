const L=require('../lib.js');
module.exports=async(page,h)=>{await page.setViewportSize({width:760,height:420});await L.gotoWV(page,h,L.seed7({},'grapes'));await L.dive(page);await L.setup(page);
for(const[n,s]of[['w',[-60,0,-50,-50,0,-50]],['sw',[-58,0,-58,-50,0,-50]],['e',[-36,0,-58,-46,0,-52]]])for(const o of[0.4,0.02]){await page.evaluate(o=>{window.__ch3.parts.life.chunks.find(c=>c.name==='barn').over=o},o);await L.stand(page,s,70);await page.waitForTimeout(150);await page.screenshot({path:`${__dirname}/shots/barnup-${n}-${o}.png`})}L.summary(h)};
