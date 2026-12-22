const L=require('../lib.js');
module.exports=async(page,h)=>{await page.setViewportSize({width:844,height:390});await L.gotoWV(page,h,L.seed7({},'grapes'));await L.dive(page);await L.setup(page);
for(const[n,s]of[['pier-shore',[-26.5,0,-59.5,-22.7,0.2,-55.7]],['pool2',[37,0,-126,38,0.2,-136]],['pool1',[-49,0,-116,-44,0.2,-122]],['town',[-20.5,0,-43.5,-17,0.2,-46.4]]]){await L.stand(page,s,120);await page.waitForTimeout(150);await page.screenshot({path:`${__dirname}/shots/poke-${n}.png`})}L.summary(h)};
