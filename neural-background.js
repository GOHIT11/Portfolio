// A shared neural field behind every section. No external assets or dependencies.
(() => {
 const canvas=document.querySelector('#neural-background');
 const ctx=canvas?.getContext('2d',{alpha:true});
 if(!ctx)return;
 const control=document.querySelector('.background-motion-toggle');
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let width=0,height=0,neurons=[],connections=[],animation=0,lastPaint=0,elapsed=0;
 let paused=preference.matches,scrollOffset=window.scrollY,pointer=null;
 const random=n=>{const value=Math.sin(n*127.1+311.7)*43758.5453;return value-Math.floor(value)};
 function build(){
  width=innerWidth;height=innerHeight;
  const ratio=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const columns=Math.min(11,Math.max(4,Math.ceil(width/185)));
  const rows=Math.min(9,Math.max(5,Math.ceil(height/130)));
  neurons=[];connections=[];
  for(let column=0;column<columns;column++)for(let row=0;row<rows;row++){
   const id=column*rows+row;
   neurons.push({x:-35+column*(width+70)/(columns-1)+(random(id+2)-.5)*65,y:(row+.35)*height/rows+(random(id+81)-.5)*55,phase:random(id+31)*Math.PI*2,radius:1.2+random(id+6)*1.3,violet:id%7===0});
  }
  for(let column=0;column<columns-1;column++)for(let row=0;row<rows;row++){
   for(const difference of [-1,0,1]){
    const nextRow=row+difference;
    if(nextRow<0||nextRow>=rows)continue;
    const a=column*rows+row,b=(column+1)*rows+nextRow;
    connections.push({a,b,phase:random(a*9+b),signal:random(a*3+b)>0.68});
   }
  }
  paint();
 }
 function paint(){
  ctx.clearRect(0,0,width,height);
  const t=elapsed*.00016;
  const positions=neurons.map(n=>({x:n.x+Math.sin(t+n.phase)*11,y:n.y+Math.cos(t*.75+n.phase)*13+Math.sin(scrollOffset*.00045+n.phase)*9}));
  // Faint connections keep the field legible behind long-form content.
  connections.forEach(edge=>{
   const a=positions[edge.a],b=positions[edge.b],violet=neurons[edge.a].violet;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
   ctx.strokeStyle=violet?'rgba(159,140,244,.16)':'rgba(100,179,224,.17)';ctx.lineWidth=.65;ctx.stroke();
   if(edge.signal){
    const progress=(elapsed*.000065+edge.phase)%1;
    const opacity=Math.sin(progress*Math.PI)*.65;
    const start=Math.max(0,progress-.13);
    const gradient=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
    gradient.addColorStop(0,'rgba(119,215,252,0)');gradient.addColorStop(start,`rgba(119,215,252,0)`);gradient.addColorStop(progress,`rgba(133,218,255,${opacity})`);gradient.addColorStop(Math.min(1,progress+.001),'rgba(119,215,252,0)');gradient.addColorStop(1,'rgba(119,215,252,0)');
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=gradient;ctx.lineWidth=1.1;ctx.stroke();
   }
  });
  positions.forEach((p,i)=>{
   const n=neurons[i],near=pointer?Math.max(0,1-Math.hypot(p.x-pointer.x,p.y-pointer.y)/170):0;
   const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,12+near*8);
   glow.addColorStop(0,n.violet?'rgba(168,146,245,.22)':'rgba(118,207,246,.24)');glow.addColorStop(1,'rgba(118,207,246,0)');
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,12+near*8,0,Math.PI*2);ctx.fill();
   ctx.beginPath();ctx.arc(p.x,p.y,n.radius+near,0,Math.PI*2);ctx.fillStyle=n.violet?'rgba(180,161,255,.6)':`rgba(145,217,247,${.38+near*.4})`;ctx.fill();
   if(i%5===0){ctx.beginPath();ctx.arc(p.x,p.y,n.radius+4,0,Math.PI*2);ctx.strokeStyle='rgba(139,200,235,.16)';ctx.lineWidth=.7;ctx.stroke()}
  });
 }
 function tick(time){
  animation=0;
  if(paused||document.hidden)return;
  if(!lastPaint)lastPaint=time;
  if(time-lastPaint>=32){elapsed+=Math.min(time-lastPaint,80);lastPaint=time;paint()}
  animation=requestAnimationFrame(tick);
 }
 function sync(){
  cancelAnimationFrame(animation);animation=0;lastPaint=0;
  control.textContent=paused?'Animate background':'Pause background';
  control.setAttribute('aria-pressed',String(paused));
  if(!paused&&!document.hidden)animation=requestAnimationFrame(tick);
 }
 control.addEventListener('click',()=>{paused=!paused;sync()});
 preference.addEventListener('change',e=>{paused=e.matches;sync();paint()});
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('resize',build,{passive:true});
 window.addEventListener('scroll',()=>{scrollOffset=window.scrollY},{passive:true});
 window.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;pointer={x:e.clientX,y:e.clientY}},{passive:true});
 document.addEventListener('pointerleave',()=>{pointer=null},{passive:true});
 build();sync();
})();
