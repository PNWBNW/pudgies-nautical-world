const L=require('../lib.js');
module.exports=async(page,h)=>{await L.gotoWV(page,h,L.seed7({},'grapes'));await L.dive(page);await L.setup(page);
const r=await page.evaluate(()=>{const o=[];window.__dive.scene.traverse(m=>{if(m.isMesh||m.isPoints||m.isSprite){const g=m.geometry;let p=m,par=[];while(p=p.parent)par.push(p.name||p.type);o.push([m.name,m.type,m.isInstancedMesh?m.count+'x':'',(g.index?g.index.count:g.attributes.position?.count)/3|0,m.visible?'v':'h',m.material.transparent?'T':'',par.slice(0,2).join('<'),g.type,(m.material.name||'')].join(' '))}});return o});
console.log(r.join('\n'));L.summary(h)};
