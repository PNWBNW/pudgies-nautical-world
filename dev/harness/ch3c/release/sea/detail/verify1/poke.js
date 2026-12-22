// my things' edges crossing old meshes that are not sand: which mesh, how far through
const g=require('./geo.js');const f=v=>v.map(x=>+x.toFixed(2)).join(',');const by={};
for(const b of g.S.base)b.f=null;const info=id=>g.S.base.find(b=>b.id===id);
const rows=[];for(const c of g.comps){const m={};const done=new Set();for(const o of c.tri)for(const[i,j]of[[0,1],[1,2],[2,0]]){const a=g.idx[o+i],b=g.idx[o+j],k=a<b?a+':'+b:b+':'+a;if(done.has(k))continue;done.add(k);g.cross(g.v3(a),g.v3(b),(id)=>{if(id>=4&&id<=67)return;m[id]=(m[id]||0)+1})}
 for(const id in m)rows.push([c.at,g.near(c),f(c.lo),f(c.hi),+id,m[id],done.size])}
const cnt={};for(const r of rows){const k=r[4]+' '+(info(r[4]).name||'')+(info(r[4]).top?'TOP':'')+' tris'+info(r[4]).tris;(cnt[k]=cnt[k]||[]).push(r[0]+'/'+r[1])}
for(const k in cnt){const u={};for(const s of cnt[k])u[s]=(u[s]||0)+1;console.log(k,JSON.stringify(u).slice(0,700))}
require('fs').writeFileSync(__dirname+'/data/poke.json',JSON.stringify(rows));
