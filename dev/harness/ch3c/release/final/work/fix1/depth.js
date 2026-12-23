const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js'); const A=require('./look/lib.js');
module.exports = async (p,h)=>{ const page=await A.at(h,'land'); await A.goto(page,h,A.seedDone(),'waterville'); await A.startDive(page,'snorkel');
 console.log(JSON.stringify(await page.evaluate(()=>{const w=window.__dive.world,o=[];for(let x=-62;x<=-18;x+=2)o.push([x,...[-55,-52,-50,-48,-45].map(z=>+w.floorDepth(x,z).toFixed(1))]);return o;}))); };
