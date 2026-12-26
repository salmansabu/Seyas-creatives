(()=>{
const $=s=>document.querySelector(s),hero=$('#cin'),pic=$('#plate'),motion=matchMedia('(prefers-reduced-motion: reduce)'),rand=Math.random,pi=Math.PI;
const mobile=matchMedia("(pointer:coarse), (max-width:760px)").matches;
const desktop=!mobile, key='seyas-desktop-motion-v1';
function pref(){
 if(desktop)try{
  const choice=localStorage.getItem(key);
  if(choice==='pause')return true;
  if(choice==='play')return false;
 }catch{}
 return motion.matches
}
let off=pref(),px=0,py=0,x=0,y=0,last=0,particles=[],frame=0;
function surface(id,parent){let el=document.createElement('canvas');el.id=id;el.setAttribute('aria-hidden','true');parent.append(el);return el.getContext('2d')}
const spark=surface('spark',document.body);
function fit(c,w,h){let d=mobile?1:Math.min(1,1400/w);c.canvas.width=w*d;c.canvas.height=h*d;c.setTransform(d,0,0,d,0,0)}
function size(){fit(spark,innerWidth,innerHeight)}
size();addEventListener('resize',size)
function sprinkle(X,Y,n){
 if(off)return
 for(let i=0;i<n;i++){
 let a=rand()*2*pi,v=n>5?2+rand()*12:rand()*1.9;
 particles.push({X,Y,vx:v*Math.cos(a),vy:v*Math.sin(a)-1,a,l:1,r:1+rand()*3,c:rand()<.66?'#ff632b':'#fff'})
 }
 particles=particles.slice(-48);if(!frame)frame=requestAnimationFrame(draw)
}
function draw(now){
 const dt=Math.min(2.4,(now-last)/16.67||1);last=now;spark.clearRect(0,0,innerWidth,innerHeight);
 if(off)particles=[];
 for(const p of particles){
 p.X+=p.vx*dt;p.Y+=p.vy*dt;p.vy+=.08*dt;p.l-=.034*dt;p.a+=dt*(p.star?.013:.15);
 spark.save();spark.translate(p.X,p.Y);spark.rotate(p.a);spark.fillStyle=p.c;spark.globalAlpha=Math.max(0,p.l);if(p.star){
 const radius=p.r*Math.sqrt(Math.max(0,p.l))
 spark.scale(radius,radius);spark.beginPath();spark.moveTo(-1,-1)
 spark.quadraticCurveTo(0,-.19,1,-1);spark.quadraticCurveTo(.19,0,1,1)
 spark.quadraticCurveTo(0,.19,-1,1);spark.quadraticCurveTo(-.19,0,-1,-1)
 spark.fill()
 }else spark.fillRect(-p.r,-.9,p.r*2.6,1.9);spark.restore()
 }
 particles=particles.filter(p=>p.l>0);frame=particles.length?requestAnimationFrame(draw):0
}
let previous=null
function glitter(X,Y,count,spread){
 if(off)return
 for(let i=0;i<count;i++){
  const theta=rand()*2*pi,d=i?rand()*spread:0
  particles.push({star:true,X:X+Math.cos(theta)*d,Y:Y+Math.sin(theta)*d,
   vx:Math.cos(theta)*.45,vy:Math.sin(theta)*.45-.88,a:-.18+rand()*.24,l:1,
   r:i?2+rand()*4:8+rand()*4,c:'#fac646'})
 }
 particles=particles.slice(-48)
 if(!frame)frame=requestAnimationFrame(draw)
}
function resetTrail(){previous=null}
document.addEventListener('mouseleave',resetTrail)
addEventListener('blur',resetTrail)
addEventListener('pointerup',resetTrail)
addEventListener('pointerdown',e=>glitter(e.clientX,e.clientY,mobile?3:9,24),{passive:true})
addEventListener('pointermove',e=>{
 if(off||e.pointerType==="touch")return
 const X=e.clientX,Y=e.clientY
 if(!previous||e.timeStamp-previous.t>120)previous={X,Y,t:e.timeStamp-30}
 const dx=X-previous.X,dy=Y-previous.Y,len=Math.hypot(dx,dy)
 if(len>=14||e.timeStamp-previous.t>=26){
  const steps=Math.min(3,Math.max(1,Math.floor(len/20)))
  for(let j=1;j<=steps;j++)glitter(previous.X+dx*j/steps,previous.Y+dy*j/steps,3,12)
  previous={X,Y,t:e.timeStamp}
 }
 if(e.pointerType==='touch')return
 px=X/innerWidth-.5;py=Y/innerHeight-.5;
 const tile=e.target.closest('.tile');if(tile){tile.style.setProperty('--rx',-py*9+'deg');tile.style.setProperty('--ry',px*9+'deg')}
},{passive:true})
function applyMotion(){
 if(desktop){
  document.body.classList.toggle('motion-enabled',!off)
  document.body.classList.toggle('stop',off)
  const toggle=$('.stripbutton')
  if(toggle&&toggle.getAttribute('aria-label')===(off?'Pause':'Play')+' logo animation')toggle.click()
 }
 if(hero)sync()
 document.dispatchEvent(new CustomEvent('seyas-motion',{detail:off}))
}
motion.onchange=()=>{
 if(desktop)try{localStorage.removeItem(key)}catch{}
 off=motion.matches;resetTrail();applyMotion()
}
if(!hero){applyMotion();return}
const ctx=surface('shards',hero),controls=document.querySelectorAll('#controls button'),scenes=[['hero.webp','Fashion study in amber light'],['fold.webp','FOLD Coffee packaging concept'],['weft.webp','WEFT denim label study']].map(([url,alt])=>{let im=new Image;im.dataset.scene=url;im.alt=alt;return im})
const base=document.createElement('canvas');base.width=mobile?320:640;base.height=mobile?200:400;
const bg=base.getContext('2d'),glow=bg.createRadialGradient(base.width*.731,base.height*.48,2,base.width*.731,base.height*.48,base.width*.388)
glow.addColorStop(0,'#bd4820');glow.addColorStop(.55,'#55200e');glow.addColorStop(1,'#090909')
bg.fillStyle=glow;bg.fillRect(0,0,1600,1000)
const cover=new Image();cover.src=base.toDataURL();cover.alt='';scenes.unshift(cover);pic.src=cover.src;pic.alt=''
let current=0,busy=false,clock=0;
function sync(){
 document.body.classList.toggle('fxoff',off);controls[1].textContent=off?(desktop?'▶ Play motion':'▷'):'Ⅱ';controls[1].title=off?'Play motion':'Pause motion';controls[1].setAttribute('aria-label',off?'Play motion':'Pause motion')
 if(off){resetTrail();pic.style.transform='none'}else resumeDrift()
}
let driftFrame=0,inView=true;
function resumeDrift(){
 if(!mobile&&!off&&inView&&!driftFrame)driftFrame=requestAnimationFrame(drift)
}
if(!mobile&&window.IntersectionObserver)new IntersectionObserver(([entry])=>{
 inView=entry.isIntersecting;resumeDrift()
}).observe(hero);
applyMotion()
function drift(){
 driftFrame=0
 if(!off&&!busy&&inView){
 x+=(px*30-x)*.06;y+=(py*22-y)*.06;clock+=.008
 pic.style.transform='translate3d('+x+'px,'+(y+scrollY*.14)+'px,0) scale('+(1.025+.02*Math.sin(clock)+scrollY*.00009)+')'
 }
 resumeDrift()
}
function shatter(cx,cy,w,h){
 const count=mobile?6:12,R=Math.hypot(w,h),list=[],angles=Array.from({length:count},(_,i)=>(i+rand()*.55)*2*pi/count)
 let prev=angles.map(()=>[cx,cy])
 for(const r of [.043,.135,.31,.64,1.42]){
 const next=angles.map(a=>{let radius=R*r*(.83+rand()*.31);a+=rand()*.12;return [cx+radius*Math.cos(a),cy+radius*Math.sin(a)]})
 for(let i=0;i<count;i++){
 const j=(i+1)%count,pts=[prev[i],next[i],next[j],prev[j]],u=pts.reduce((s,p)=>s+p[0],0)/4,v=pts.reduce((s,p)=>s+p[1],0)/4
 if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>w)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>h))continue
 const path=new Path2D;pts.forEach(([a,b],k)=>k?path.lineTo(a,b):path.moveTo(a,b));path.closePath()
 let a=Math.atan2(v-cy,u-cx),speed=R*(.28+rand()*.53);
 list.push({u,v,path,r,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,spin:(rand()-.5)*4,tilt:rand()*5+1,depth:rand()*.65,glint:rand()})
 }
 prev=next
 }
 return list
}
async function change(step,e){
 if(busy)return;busy=true
 const next=(current+step+4)%4,img=scenes[next]
 hero.setAttribute('aria-busy','true')
 if(!img.src)img.src=img.dataset.scene; try{await img.decode()}catch{busy=false;return}finally{hero.removeAttribute('aria-busy')}
 let box=hero.getBoundingClientRect(),w=box.width,h=box.height,cx=e?.clientX-box.left,cy=e?.clientY-box.top
 if(!e||!e.detail||e.target.closest('button')){cx=w*.7;cy=h*.48}
 let b=pic.getBoundingClientRect(),old=scenes[current],scale=Math.max(b.width/old.naturalWidth,b.height/old.naturalHeight),iw=old.naturalWidth*scale,ih=old.naturalHeight*scale;
 const left=b.left-box.left+(b.width-iw)*(innerWidth<=760?.78:.7),top=b.top-box.top+(b.height-ih)/2
 if(current===0){
 const can=$('#fronttin canvas'),r=can.getBoundingClientRect(),still=document.createElement('canvas')
 still.width=w;still.height=h;const paint=still.getContext('2d')
 paint.drawImage(base,left,top,iw,ih);paint.drawImage(can,r.left-box.left,r.top-box.top,r.width,r.height)
 old=still
}
function swap(){current=next;hero.classList.toggle('showtin',next===0);pic.src=img.src;pic.alt=img.alt;$('#controls span').textContent='0'+(next+1)+' / 04'}
 if(off||!(old.naturalWidth||old.width)){swap();busy=false;return}
 fit(ctx,w,h);const pieces=shatter(cx,cy,w,h),start=performance.now();sprinkle(cx+box.left,cy+box.top,mobile?9:32)
 function render(now){
 let f=Math.max(0,(now-start)/(mobile?410:760));ctx.clearRect(0,0,w,h)
 if(f>=1||off||hero.clientWidth!==w){busy=false;return}
 for(let p of pieces){
 const k=Math.min(1,Math.max(0,(f-.12-.07*p.r)*1.35)),q=k*k,zoom=1/(1-p.depth*k)
 ctx.save();ctx.translate(p.u+p.dx*q,p.v+p.dy*q+h*q*.33);ctx.rotate(k*p.spin);ctx.scale(zoom*Math.cos(k*p.tilt),zoom);ctx.translate(-p.u,-p.v)
 ctx.globalAlpha=Math.min(1,(1-k)*3);ctx.clip(p.path)
 if(old.tagName==="CANVAS")ctx.drawImage(old,0,0);else ctx.drawImage(old,left+Math.sin(k*7)*15,top,iw,ih)
 ctx.fillStyle='rgba(228,240,255,'+(.38*Math.pow(Math.sin(k*p.tilt),6)+.065*p.glint)+')';ctx.fill(p.path)
 if(f>p.r*.065){ctx.strokeStyle='rgba(255,255,255,.68)';ctx.lineWidth=1.4;ctx.stroke(p.path)}
 ctx.restore()
 }
 requestAnimationFrame(render)
 }
 render(start);swap()
}
let swipe=null,ignoreUntil=0;
hero.addEventListener('touchstart',e=>{
 swipe=e.touches.length===1&&!e.target.closest('a,button,#fronttin canvas')?e.touches[0]:null
},{passive:true})
hero.addEventListener('touchcancel',()=>swipe=null)
hero.addEventListener('touchend',e=>{
 if(!swipe)return
 const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY
 swipe=null
 if(Math.abs(dx)>42&&Math.abs(dx)>1.6*Math.abs(dy)){
  ignoreUntil=performance.now()+400;change(dx<0?1:-1)
 }
},{passive:true})
hero.onclick=e=>{if(performance.now()>ignoreUntil&&!e.target.closest('a,button,#fronttin'))change(1,e)}
$('#breakglass').onclick=e=>change(1,e);controls[0].onclick=e=>change(-1,e);controls[2].onclick=e=>change(1,e);controls[1].onclick=()=>{off=!off;
 if(desktop)try{localStorage.setItem(key,off?'pause':'play')}catch{}
 applyMotion()}
})()
