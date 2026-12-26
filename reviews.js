(()=>{
const section=document.querySelector('#reviews'),list=section.querySelector('.review-list')
section.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
 const step=list.firstElementChild.offsetWidth+20
 const end=list.scrollWidth-list.clientWidth
 const next=list.scrollLeft+(i?step:-step)
 list.scrollTo({left:next<0?end:list.scrollLeft>=end-1&&i?0:Math.min(end,next),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
})
})()
