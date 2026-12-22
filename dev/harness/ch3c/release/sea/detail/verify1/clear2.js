const g=require('./geo.js'),S=g.S,CP=S.L.derby.course,N=CP.length;const f=v=>v.toFixed(2);
const B=S.L.wetBarn;const inBarn=c=>c.at==='barn';
const segD=(x,z)=>{let b=1e9;for(let i=0;i<N;i++){const a=CP[i],q=CP[(i+1)%N],dx=q.x-a.x,dz=q.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));b=Math.min(b,Math.hypot(x-a.x-dx*t,z-a.z-dz*t))}return b};
const near=[];for(const c of g.comps){let m=9e9,p0;for(const p of c.P){const d=segD(p[0],p[2]);if(d<m){m=d;p0=p}}if(m<8)near.push([c.at,g.near(c),f(m),p0.map(f).join(','),'y '+f(c.lo[1])+'..'+f(c.hi[1])])}
near.sort((a,b)=>a[2]-b[2]);console.log('things under 8 m of the course line',near.length);near.forEach(r=>console.log(' ',...r));
// buoys
let bu=9;for(const b of S.L.derby.buoys)for(const c of g.comps){if(c.lo[0]>b.x+2||c.hi[0]<b.x-2||c.lo[2]>b.z+2||c.hi[2]<b.z-2)continue;for(const p of c.P)bu=Math.min(bu,Math.hypot(p[0]-b.x,p[2]-b.z))}console.log('nearest thing to a buoy',f(bu));
// life
for(const k in S.life){let m=9e9;for(const o of S.life[k]){if(o.state==='far')continue;m=Math.min(m,segD(o.x,o.z));for(const w of o.way||[])m=Math.min(m,segD(w[0],w[1]))}console.log(k,'nearest to course',f(m))}
// the kelp shortcuts (doc sec. 8; as derby.js lays them now)
let LEN=0;for(let i=0;i<N;i++){const j=(i+1)%N;LEN+=Math.hypot(CP[j].x-CP[i].x,CP[j].z-CP[i].z)}const SEG=LEN/N,at=s=>{const q=(s/SEG)%N,i=Math.floor(q),j=(i+1)%N,t=q-i;return[CP[i].x+(CP[j].x-CP[i].x)*t,CP[i].z+(CP[j].z-CP[i].z)*t]};
for(const[id,s0,s1]of[['north',75,225],['east',330,465]]){const a=at(s0),b=at(s1),dx=b[0]-a[0],dz=b[1]-a[1],ch=Math.hypot(dx,dz),hit=[];const w=(x,z)=>{const rx=x-a[0],rz=z-a[1],u=(rx*dx+rz*dz)/ch/ch;return u<0||u>1?99:Math.abs(rx*dz-rz*dx)/ch};
 for(const c of g.comps){let m=99;for(const p of c.P)m=Math.min(m,w(p[0],p[2]));if(m<3.2)hit.push([c.at,g.near(c),'off middle '+f(m),'top y '+f(c.hi[1])])}
 for(const k in S.life)for(const o of S.life[k]){const m=w(o.x,o.z);if(m<3.2&&o.state!=='far')hit.push([k,f(m),'y '+f(o.y)])}
 console.log('lane',id,a.map(f),b.map(f),'things in it',hit.length);hit.slice(0,40).forEach(h=>console.log('  ',...h))}
// story things
const T={grapes:S.clusters,pieces:S.pieces,gaps:S.gaps,shells:S.shells,snails:S.L.snailSpots,folk:S.folk.filter(x=>x.spot.x||x.spot.z)};
for(const k in T){let m=[9];for(const q of T[k])for(const c of g.comps){if(c.lo[0]>q.x+3||c.hi[0]<q.x-3||c.lo[2]>q.z+3||c.hi[2]<q.z-3)continue;for(const p of c.P){const d=Math.hypot(p[0]-q.x,p[1]-(q.y||0),p[2]-q.z);if(d<m[0])m=[d,c.at,g.near(c)]}}console.log(k,f(m[0]),m[1],m[2])}
