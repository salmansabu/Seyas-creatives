(()=>{
const c=document.querySelector('.tinbox canvas,#fronttin canvas'),ctx=c.getContext('2d'),{sin,cos,PI}=Math;
const compact=matchMedia('(pointer:coarse), (max-width:760px)').matches;
if(compact){c.width=480;c.height=450;ctx.scale(.5,.5)}
const btn=document.querySelector('.tinbox button');
let stop=compact?matchMedia('(prefers-reduced-motion: reduce)').matches:document.body.classList.contains('stop');
document.addEventListener('seyas-motion',e=>{stop=e.detail;if(btn)sync()});
function sync(){btn.textContent=stop?'Play':'Pause';btn.setAttribute('aria-label',btn.textContent+' WAG rotation')}
if(btn){btn.onclick=()=>{stop=!stop;sync()};sync()}
else new MutationObserver(()=>{stop=document.body.classList.contains('fxoff')}).observe(document.body,{attributes:true,attributeFilter:['class']});
let spin=0,last=0,drag,a=0;
const label=document.createElement('canvas'),g=label.getContext('2d');label.width=1500;label.height=530;
g.fillStyle='#ffca45';g.fillRect(0,0,1500,530);g.textAlign='center';
for(const x of [375,1125]){
g.fillStyle='#202315';g.font='bold 29px Arial';g.fillText('GOOD DOG CLUB',x,73);g.font='bold 162px Arial';g.fillText('WAG',x,235,430);
g.fillStyle='#f04818';for(let [dx,y,r] of [[0,375,57],[-81,337,27],[-32,293,28],[32,293,28],[81,337,27]]){g.beginPath();g.arc(x+dx,y,r,0,7);g.fill()}
g.fillStyle='#212116';g.font='bold 23px Arial';g.fillText('OAT BITES   /   180 G',x,489)}
for(let i=0;i<1500;i+=750)for(let j=0;j<6;j++){g.fillStyle=j%2?'#282719':'#f04818';g.beginPath();g.arc(i,45+88*j,30,0,7);g.fill()}
function draw(){
let q=ctx;q.clearRect(0,0,960,900);q.save();q.translate(480,812);q.scale(1,.13);let sh=q.createRadialGradient(0,0,1,0,0,320);sh.addColorStop(0,'#18361aaa');sh.addColorStop(1,'#142c1000');q.fillStyle=sh;q.fillRect(-320,-320,640,640);q.restore();
q.save();q.translate(480,435+18*sin(spin*2));q.rotate(-.18+.08*sin(spin));let angle=a+.89*sin(spin);
function shade(r){let h=q.createLinearGradient(-r,0,r,0);for(let [p,v] of [[0,'#14080099'],[.11,'#ffffff18'],[.21,'#ffffff49'],[.42,'#fff0'],[.87,'#1c080056'],[.97,'#25090088'],[1,'#ffffff44']])h.addColorStop(p,v);return h}
function rim(y,r,d,color){q.fillStyle=color;q.beginPath();q.ellipse(0,y+d,r,52,0,0,7);q.fill();q.fillRect(-r,y,2*r,d);q.fillStyle=shade(r);q.fillRect(-r,y,2*r,d);q.fillStyle=color;q.beginPath();q.ellipse(0,y,r,52,0,0,7);q.fill();q.strokeStyle='#ffffff85';q.lineWidth=3;q.stroke()}
rim(260,239,10,'#b5a386');let h=shade(239);
const step=compact?6:3;
for(let x=-239;x<239;x+=step){
 const width=Math.min(step,239-x),u=Math.asin(x/239),v=52*cos(u),sx=(375+(u+angle)*1500/(2*PI)+150000)%1500;
 const sw=(Math.asin((x+width)/239)-u)*1500/(2*PI);
 q.drawImage(label,sx,0,sw,530,x,-270+v,width+.5,530);
 if(sx+sw>1500){const part=(1500-sx)/sw;q.drawImage(label,0,0,sx+sw-1500,530,x+part*width,-270+v,(1-part)*width+.5,530)}
}
q.fillStyle=h;q.fillRect(-239,-261,478,531);
rim(-309,245,45,'#e84a1b');q.beginPath();q.ellipse(0,-309,225,44,0,0,7);q.stroke();q.restore()}
let pending=false,visible=true; if("IntersectionObserver" in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting}).observe(c);
function tick(t){if(pending){draw();pending=false;last=t}else if(visible&&!document.hidden&&!stop&&!drag&&t-last>(compact?48:35)&&c.offsetWidth){spin+=Math.min(60,t-last)*.00125;last=t;draw()}requestAnimationFrame(tick)}draw();requestAnimationFrame(tick);
c.onpointerdown=e=>{drag=[e.clientX,a];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(drag){a=drag[1]-(e.clientX-drag[0])*.012;pending=true}};c.onlostpointercapture=()=>drag=null;

c.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();a+=e.key==='ArrowLeft'?.25:-.25;draw()}}
})()