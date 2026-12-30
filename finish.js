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

/* Dismissible SEYAS app installation prompt; website only. */
;(()=>{
 const key='seyas-app-prompt-dismissed-v1';
 if(location.hostname==='app.seyascreatives.com'||location.pathname.startsWith('/app')||matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
 try{if(sessionStorage.getItem(key))return}catch{}
 const show=()=>{
  if(document.getElementById('seyas-app-toast'))return;
  const card=document.createElement('div');card.id='seyas-app-toast';card.setAttribute('role','region');card.setAttribute('aria-label','Get the SEYAS app');
  const logo=document.createElement('img');logo.src='/seyas-icon.png';logo.alt='';logo.width=46;logo.height=46;
  const copy=document.createElement('div');copy.className='app-toast-copy';
  const title=document.createElement('strong');title.textContent='Get the SEYAS app';
  const detail=document.createElement('span');detail.textContent='Free to install';
  const cta=document.createElement('a');cta.href='https://app.seyascreatives.com/';cta.textContent='Install app ↗';
  const close=document.createElement('button');close.type='button';close.className='app-toast-close';close.setAttribute('aria-label','Dismiss app prompt');close.textContent='×';
  const dismiss=()=>{try{sessionStorage.setItem(key,'1')}catch{}card.remove()};
  close.addEventListener('click',dismiss);cta.addEventListener('click',()=>{try{sessionStorage.setItem(key,'1')}catch{}});
  copy.append(title,detail,cta);card.append(logo,copy,close);document.body.append(card);
  const hero=document.getElementById('cin');
  if(hero&&'IntersectionObserver'in window){
   card.classList.add('app-toast-over-hero');
   new IntersectionObserver(entries=>card.classList.toggle('app-toast-over-hero',entries[0].isIntersecting),{threshold:0.25}).observe(hero);
  }
 };
 setTimeout(show,3500)
})()
