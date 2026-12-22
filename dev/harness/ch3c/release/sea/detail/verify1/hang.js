// for upright standing things: how high is each quarter of the foot over the face below; and how deep is a thing buried
const g=require('./geo.js');const f=v=>v.map(x=>+x.toFixed(2)).join(',');
const kinds={};const rep=[],bur=[];
const ground=(p)=>{let y=-99;g.cross([p[0],p[1]+0.6,p[2]],[p[0],p[1]-1.6,p[2]],(id,r)=>{const h=p[1]+0.6-r*2.2;if(h>y&&h<=p[1]+0.35)y=h});return y};
for(const c of g.comps){const k=g.near(c);if(c.tri.length<6)continue;const cx=(c.lo[0]+c.hi[0])/2,cz=(c.lo[2]+c.hi[2])/2;
 // burial: share of vertices under any ground
 let under=0;for(const p of c.P){let up=false;g.cross(p,[p[0]+0.01,p[1]+1.5,p[2]+0.01],()=>{up=true});if(up)under++}
 const bs=under/c.P.length;if(bs>0.7)bur.push([c.at,k,f(c.lo),bs.toFixed(2)]);
 if(!/crate|barrel|basket|boat|trough|planter|jar|driftwood|rope coil|bucket|table|rocking|stone|cup|anemone|post|board|wheel|broom|star/.test(k))continue;
 const q=[9,9,9,9];for(const p of c.P){const i=(p[0]>cx?1:0)+(p[2]>cz?2:0),y=ground(p);if(y<-90)continue;q[i]=Math.min(q[i],p[1]-y)}
 const m=Math.max(...q.filter(v=>v<9));(kinds[k]=kinds[k]||[]).push(m);if(m>0.07)rep.push([m,c.at,k,f(c.lo),f(c.hi),q.map(v=>v.toFixed(2)).join('/')]);}
rep.sort((a,b)=>b[0]-a[0]);console.log('hanging quarter >7cm:',rep.length);for(const r of rep.slice(0,60))console.log(r[0].toFixed(2),...r.slice(1));
console.log('mostly buried/covered:',bur.length);for(const b of bur.slice(0,60))console.log(...b);
