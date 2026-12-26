(()=>{
const all=s=>document.querySelectorAll(s),film=document.querySelector('#film'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
all('.sort button').forEach(b=>b.onclick=()=>{all('.sort button').forEach(x=>x.setAttribute('aria-pressed',x===b));all('.tile').forEach(x=>x.hidden=b.textContent.trim()!=='All'&&x.dataset.type!==b.textContent.trim())})
if(!reduce&&window.ViewTimeline&&CSS.supports('animation-timeline:view()'))all('details,.tile,.line,.clientitem').forEach(el=>el.animate([{opacity:.25,transform:'translateY(42px)'},{opacity:1,transform:'none'}],{timeline:new ViewTimeline({subject:el}),rangeStart:'entry 0%',rangeEnd:'entry 85%',fill:'both'}))
if(!film)return
const frames=['hero.webp','fold.webp','weft.webp'],btn=all('#controls button');let i=0,paused=reduce;
function change(n){i=(i+n+3)%3;film.src=frames[i];film.alt=['Fashion study in amber light','FOLD Coffee concept','WEFT label study'][i];film.getAnimations().forEach(a=>a.currentTime=0);document.querySelector('#controls span').textContent='0'+(i+1)+' / 03'}
function state(){btn[1].textContent=paused?'▷':'Ⅱ';btn[1].ariaLabel=paused?'Play slideshow':'Pause slideshow';film.style.animationPlayState=paused?'paused':'running'}
btn[0].onclick=()=>change(-1);btn[2].onclick=()=>change(1);btn[1].onclick=()=>{paused=!paused;state()};state()
setInterval(()=>{if(!paused&&!document.hidden&&scrollY<innerHeight)change(1)},9500)
addEventListener('scroll',()=>{if(!paused&&scrollY<innerHeight)film.style.translate='0 '+scrollY*.23+'px'},{passive:true})
})()
