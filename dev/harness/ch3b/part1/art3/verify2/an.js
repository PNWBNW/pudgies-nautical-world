const fs=require('fs');
for (const tag of ['844x390','667x375','1280x720','calm']) { const j=JSON.parse(fs.readFileSync(`${__dirname}/data-${tag}.json`));
 console.log('=====',tag,'end',JSON.stringify(j.end));
 j.data.forEach((d,i)=>{ const off=(r)=>r[0]<0||r[1]<0||r[2]>d.vw||r[3]>d.vh;
  const bs=d.bubbles.map(b=>`[${b.who}|${b.whoVis}] "${b.text}" ${b.rect} f${b.font} op${b.op}${off(b.rect)?' OFFSCREEN':''} ${b.cls}`);
  console.log(i+1,'idx',d.idx,'np',d.npanels,'grAtShow',d.grantsAtShow,'gr',d.grants,'cap:',JSON.stringify(d.cap),d.cap?d.capRect+' f'+d.capFont+' op'+d.capVis+(off(d.capRect)?' OFFSCREEN':''):'','drift',JSON.stringify(d.drift),'run',d.running,'props',d.props.join(','),'bad imgs',d.imgs.filter(m=>!m.ok).length);
  bs.forEach(b=>console.log('    ',b)); if(tag==='844x390') console.log('     live:',d.live,'| imgs',d.imgs.map(m=>m.src.replace('assets/stills/blubber/','')).join(' ').slice(0,200)); });
 if(tag==='844x390') console.log(j.reqs.filter(r=>/stills|blubber|webp|jpg/.test(r)).join('\n'));
}
