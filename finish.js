(()=>{
 const toggle=document.querySelector('#menu'), links=document.querySelector('header nav')
 const update=open=>{
  links.classList.toggle('open',open)
  toggle.textContent=open?'Close ×':'Menu'
  toggle.setAttribute('aria-expanded',open)
 }
 toggle.onclick=()=>{const open=!links.classList.contains('open');update(open);if(open)links.querySelector('a').focus({preventScroll:true})}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){update(false);toggle.focus()}})
 document.addEventListener('click',e=>{if(!e.target.closest('header')||e.target.closest('a'))update(false)})
 document.addEventListener('focusin',e=>{if(!e.target.closest('header'))update(false)})
 matchMedia('(max-width:800px)').addEventListener('change',()=>update(false))
 for(const a of links.querySelectorAll('a'))if(a.pathname.replace(/\.html$/,'')===location.pathname.replace(/\.html$/,''))a.setAttribute('aria-current','page')
})()
