(()=>{
const c=document.querySelector('.tinbox canvas,#fronttin canvas'),ctx=c.getContext('2d'),{sin,cos,PI}=Math;
const compact=matchMedia('(pointer:coarse), (max-width:760px)').matches;
const factor=compact?.5:.75;
c.width=960*factor;c.height=900*factor;ctx.scale(factor,factor)
const btn=document.querySelector('.tinbox button');
let stop=compact?matchMedia('(prefers-reduced-motion: reduce)').matches:document.body.classList.contains('stop');
document.addEventListener('seyas-motion',e=>{stop=e.detail;if(btn)sync();schedule()});
function sync(){btn.textContent=stop?'Play':'Pause';btn.setAttribute('aria-label',btn.textContent+' WAG rotation')}
if(btn){btn.onclick=()=>{stop=!stop;sync();schedule()};sync()}
else new MutationObserver(()=>{stop=document.body.classList.contains('fxoff');schedule()}).observe(document.body,{attributes:true,attributeFilter:['class']});
let spin=0,last=0,drag,a=0;
const label=document.createElement('canvas'),g=label.getContext('2d');label.width=1500;label.height=530;
g.fillStyle='#ffca45';g.fillRect(0,0,1500,530);g.textAlign='center';
for(const x of [375,1125]){
g.fillStyle='#202315';g.font='bold 29px Arial';g.fillText('GOOD DOG CLUB',x,73);g.font='bold 162px Arial';g.fillText('WAG',x,235,430);
g.fillStyle='#f04818';for(let [dx,y,r] of [[0,375,57],[-81,337,27],[-32,293,28],[32,293,28],[81,337,27]]){g.beginPath();g.arc(x+dx,y,r,0,7);g.fill()}
g.fillStyle='#212116';g.font='bold 23px Arial';g.fillText('OAT BITES   /   180 G',x,489)}
for(let i=0;i<1500;i+=750)for(let j=0;j<6;j++){g.fillStyle=j%2?'#282719':'#f04818';g.beginPath();g.arc(i,45+88*j,30,0,7);g.fill()}
// Compute the cylindrical projection once. Use narrower strips around the curved edges.
const strips=[];
for(let x=-239;x<239;){
 const width=Math.min(239-x,Math.abs(x)>212?3:compact?12:9);
 const u=Math.asin(x/239);
 strips.push({x,width,y:-270+52*cos(Math.asin((x+width/2)/239)),offset:u*1500/(2*PI),sw:(Math.asin((x+width)/239)-u)*1500/(2*PI)});
 x+=width
}
let texture=label;
if(window.createImageBitmap)createImageBitmap(label).then(bitmap=>{texture=bitmap}).catch(()=>{});
function draw(){
let q=ctx;q.clearRect(0,0,960,900);q.save();q.translate(480,812);q.scale(1,.13);let sh=q.createRadialGradient(0,0,1,0,0,320);sh.addColorStop(0,'#18361aaa');sh.addColorStop(1,'#142c1000');q.fillStyle=sh;q.fillRect(-320,-320,640,640);q.restore();
q.save();q.translate(480,435+18*sin(spin*2));q.rotate(-.18+.08*sin(spin));let angle=a+.89*sin(spin);
function shade(r){let h=q.createLinearGradient(-r,0,r,0);for(let [p,v] of [[0,'#14080099'],[.11,'#ffffff18'],[.21,'#ffffff49'],[.42,'#fff0'],[.87,'#1c080056'],[.97,'#25090088'],[1,'#ffffff44']])h.addColorStop(p,v);return h}
function rim(y,r,d,color){q.fillStyle=color;q.beginPath();q.ellipse(0,y+d,r,52,0,0,7);q.fill();q.fillRect(-r,y,2*r,d);q.fillStyle=shade(r);q.fillRect(-r,y,2*r,d);q.fillStyle=color;q.beginPath();q.ellipse(0,y,r,52,0,0,7);q.fill();q.strokeStyle='#ffffff85';q.lineWidth=3;q.stroke()}
rim(260,239,10,'#b5a386');let h=shade(239);
const startX=375+angle*1500/(2*PI);
for(const {x,y,width,offset,sw} of strips){
 const sx=((startX+offset)%1500+1500)%1500;
 q.drawImage(texture,sx,0,sw,530,x,y,width+.65,530);
 if(sx+sw>1500){const part=(1500-sx)/sw;q.drawImage(texture,0,0,sx+sw-1500,530,x+part*width,y,(1-part)*width+.65,530)}
}
q.fillStyle=h;q.fillRect(-239,-261,478,531);
rim(-309,245,45,'#e84a1b');q.beginPath();q.ellipse(0,-309,225,44,0,0,7);q.stroke();q.restore()}
let pending=false,visible=true,frame=0;
function schedule(){
 if(!frame&&visible&&!document.hidden&&(pending||(!stop&&!drag)))frame=requestAnimationFrame(tick)
}
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;schedule()
}).observe(c);
document.addEventListener('visibilitychange',schedule);
function tick(t){
 frame=0;
 if(!visible||document.hidden)return;
 if(pending){draw();pending=false;last=t}
 else if(!stop&&!drag&&t-last>=(compact?48:32)&&c.offsetWidth){
  spin+=Math.min(60,t-last)*.00125;last=t;draw()
 }
 schedule()
}
draw();schedule();
c.onpointerdown=e=>{drag=[e.clientX,a];c.setPointerCapture(e.pointerId)};
c.onpointermove=e=>{if(drag){a=drag[1]-(e.clientX-drag[0])*.012;pending=true;schedule()}};
c.onlostpointercapture=()=>{drag=null;schedule()};
c.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();a+=e.key==='ArrowLeft'?.25:-.25;draw()}}
})()