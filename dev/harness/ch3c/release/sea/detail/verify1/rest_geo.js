const g=require('./geo.js');const f=v=>v.map(x=>+x.toFixed(2)).join(',');console.log('things',g.comps.length);
let bad=[];for(const c of g.comps){let b=9,id;for(const p of c.P){const[d,i]=g.dist(p);if(d<b){b=d;id=i}if(b<0.01)break}if(b>=0.05)for(const o of c.tri){const a=g.v3(g.idx[o]),q=g.v3(g.idx[o+1]),r=g.v3(g.idx[o+2]);for(const[s,e]of[[a,q],[q,r],[r,a]])g.cross(s,e,()=>{b=0})}
 c.gap=b;if(b>0.05)bad.push(c)}
console.log('not within 5cm of an old surface:',bad.length);
// is it near another of ours that rests?
for(const c of bad){let b=9,w=null;for(const o of g.comps){if(o===c||bad.includes(o)||o.at!==c.at)continue;if([0,1,2].some(k=>c.lo[k]-o.hi[k]>b||o.lo[k]-c.hi[k]>b))continue;for(const t of o.tri){const tr=[...g.v3(g.idx[t]),...g.v3(g.idx[t+1]),...g.v3(g.idx[t+2])];for(const p of c.P){const d=g.ptTri(p,tr);if(d<b){b=d;w=g.near(o)}}}}
 console.log(c.at,g.near(c),'tris',c.tri.length,'lo',f(c.lo),'hi',f(c.hi),'gap',c.gap.toFixed(2),'| to ours',b.toFixed(3),w)}
