let gSel='push',gVar='alle',gRng=30,gCache=null;
const gNice=x=>{const p=Math.pow(10,Math.floor(Math.log10(x))),f=x/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p};
const gLbl=k=>k.slice(8)+'.'+k.slice(5,7);

function gOptions(){
  const o=[['push','Pushups']];
  for(const [k,c] of Object.entries(CATS))for(const ov of c.ovelser)o.push([k+'|'+ov.id,c.navn+' – '+ov.navn]);
  return o}

function gData(){
  let cut=null;
  if(gRng){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(gRng-1));cut=dkey(d)}
  const by={};
  const add=(k,v)=>{const e=by[k]=by[k]||{v:0,b:0};e.v+=v;e.b=Math.max(e.b,v)};
  if(gSel==='push'){
    D.push.forEach(s=>add(dkey(new Date(s.ts)),s.reps));
    const ks=Object.keys(by).sort();
    if(!ks.length)return {labels:[]};
    const start=cut&&cut>ks[0]?cut:ks[0],P=pushDays(),labels=[];
    for(let d=new Date(start+'T12:00:00'),end=new Date(today()+'T12:00:00');d<=end;d.setDate(d.getDate()+1))labels.push(dkey(d));
    return {labels,unit:'reps',vol:labels.map(k=>by[k]?by[k].v:0),best:labels.map(k=>by[k]?by[k].b:null),
      target:labels.map(k=>P.res[k]?P.res[k].mal:null),ref:PUSH_SLUTT};
  }
  const [kat,ov]=gSel.split('|'),def=CATS[kat].ovelser.find(x=>x.id===ov);
  D.logg.filter(l=>l.kat===kat&&l.ov===ov&&(gVar==='alle'||l.variant===gVar)).forEach(l=>add(dkey(new Date(l.ts)),l.verdi));
  const labels=Object.keys(by).sort().filter(k=>!cut||k>=cut);
  return {labels,unit:ENHET[def.type],vol:labels.map(k=>by[k].v),best:labels.map(k=>by[k].b),target:null,ref:null};
}

function gDraw(cv,o){
  const dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=220;
  cv.width=w*dpr;cv.height=h*dpr;
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const ml=38,mr=8,mt=14,mb=26,pw=w-ml-mr,ph=h-mt-mb,n=o.labels.length;
  const nums=[...o.vals,...(o.target||[]),o.ref||0].filter(v=>v!=null);
  const mx=Math.max(1,...nums),step=gNice(mx/4),top=Math.ceil(mx/step-1e-9)*step||step;
  const y=v=>mt+ph-(v/top)*ph,x=i=>ml+(i+.5)*pw/n;
  c.font='11px system-ui,sans-serif';c.textBaseline='middle';
  for(let v=0;v<=top+1e-9;v+=step){
    c.strokeStyle='#e5e7eb';c.lineWidth=1;c.beginPath();c.moveTo(ml,y(v));c.lineTo(w-mr,y(v));c.stroke();
    c.fillStyle='#6b7280';c.textAlign='right';c.fillText(String(Math.round(v*100)/100),ml-5,y(v))}
  const bw=Math.max(2,pw/n*.7);
  if(o.type==='bar'){
    o.vals.forEach((v,i)=>{if(v==null)return;
      const t=o.target?o.target[i]:null;
      c.fillStyle=(t!=null&&v>=t)?'#16a34a':'#2563eb';
      c.fillRect(x(i)-bw/2,y(v),bw,y(0)-y(v))})
  }else{
    const pts=o.vals.map((v,i)=>v==null?null:[x(i),y(v)]).filter(Boolean);
    c.strokeStyle='#2563eb';c.lineWidth=2;c.beginPath();
    pts.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
    const best=Math.max(...o.vals.filter(v=>v!=null));
    o.vals.forEach((v,i)=>{if(v==null)return;
      c.fillStyle=v===best?'#16a34a':'#2563eb';c.beginPath();c.arc(x(i),y(v),v===best?5:3,0,7);c.fill()})
  }
  const dash=(vals,col)=>{c.strokeStyle=col;c.lineWidth=1.5;c.setLineDash([5,4]);c.beginPath();let on=false;
    vals.forEach((v,i)=>{if(v==null){on=false;return}on?c.lineTo(x(i),y(v)):c.moveTo(x(i),y(v));on=true});c.stroke();c.setLineDash([])};
  if(o.target)dash(o.target,'#d97706');
  if(o.ref){c.strokeStyle='#16a34a';c.lineWidth=1.5;c.setLineDash([5,4]);c.beginPath();c.moveTo(ml,y(o.ref));c.lineTo(w-mr,y(o.ref));c.stroke();c.setLineDash([])}
  if(n<=14){c.fillStyle='#1d2330';c.textAlign='center';
    o.vals.forEach((v,i)=>{if(v!=null&&v>0)c.fillText(String(v),x(i),y(v)-8)})}
  c.fillStyle='#6b7280';c.textAlign='center';
  const cnt=Math.min(n,6);
  for(let t=0;t<cnt;t++){const i=cnt===1?0:Math.round(t*(n-1)/(cnt-1));c.fillText(gLbl(o.labels[i]),x(i),h-10)}
  cv.onclick=e=>{
    const r=cv.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.floor((e.clientX-r.left-ml)/(pw/n))));
    const v=o.vals[i],t=o.target?o.target[i]:null;
    document.getElementById(o.info).textContent=fmtDato(o.labels[i])+': '+(v==null?'ingen sett':v+' '+o.unit)+(t!=null?' (mål '+t+')':'')};
}

function gRedraw(){
  const d=gCache,c1=document.getElementById('c1'),c2=document.getElementById('c2');
  if(!d||!d.labels.length||!c1||!c2)return;
  gDraw(c1,{labels:d.labels,vals:d.vol,type:'bar',unit:d.unit,target:d.target,info:'i1'});
  gDraw(c2,{labels:d.labels,vals:d.best,type:'line',unit:d.unit,ref:d.ref,info:'i2'});
}

function vGraf(){
  const isP=gSel==='push';
  let def=null;
  if(!isP){const [k,id]=gSel.split('|');def=CATS[k].ovelser.find(x=>x.id===id)}
  let h=`<div class='card'><h2>Grafer</h2><div class='row'>
  <select id='gsel'>${gOptions().map(([v,t])=>`<option value='${v}' ${v===gSel?'selected':''}>${esc(t)}</option>`).join('')}</select>
  ${def&&def.varianter.length>1?`<select id='gvar'><option value='alle'>Alle varianter</option>${def.varianter.map(v=>`<option ${v===gVar?'selected':''}>${esc(v)}</option>`).join('')}</select>`:''}
  <select id='grng'>${[[14,'14 dager'],[30,'30 dager'],[90,'90 dager'],[0,'Alt']].map(([v,t])=>`<option value='${v}' ${v===gRng?'selected':''}>${t}</option>`).join('')}</select></div></div>`;
  gCache=gData();
  const d=gCache;
  if(!d.labels.length){
    h+=`<div class='card'><p class='mut'>Ingen data i valgt periode.</p></div>`;
  }else{
    const tot=d.vol.reduce((a,b)=>a+b,0),mx=Math.max(...d.best.filter(v=>v!=null)),dg=d.vol.filter(v=>v>0).length;
    h+=`<div class='card'><h2>Dagsvolum (${d.unit})</h2><canvas id='c1' style='width:100%;height:220px'></canvas><div class='mut' id='i1'>Trykk i grafen for å se verdi.${d.target?' Oransje linje = dagsmål, grønn søyle = mål nådd.':''}</div></div>
    <div class='card'><h2>Beste sett (${d.unit})</h2><canvas id='c2' style='width:100%;height:220px'></canvas><div class='mut' id='i2'>Grønn prikk = beste i perioden.${d.ref?' Stiplet linje = '+d.ref+' (sluttmål).':''}</div></div>
    <div class='card'><span class='mut'>Sum ${tot} ${d.unit} · beste ${mx} · ${dg} aktive dager</span></div>`;
  }
  app.innerHTML=h;
  document.getElementById('gsel').onchange=e=>{gSel=e.target.value;gVar='alle';vGraf()};
  const gv=document.getElementById('gvar');if(gv)gv.onchange=e=>{gVar=e.target.value;vGraf()};
  document.getElementById('grng').onchange=e=>{gRng=+e.target.value;vGraf()};
  gRedraw();
}
window.addEventListener('resize',()=>{if(typeof view!=='undefined'&&view==='graf')gRedraw()});
