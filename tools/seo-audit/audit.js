'use strict';
const $ = id => document.getElementById(id);
const form = $('audit-form'), run = $('run'), status = $('status'), results = $('results');
const categories = [['performance','Performance'],['accessibility','Accessibility'],['best-practices','Best practices'],['seo','Technical SEO']];
const metricIds = [['first-contentful-paint','First Contentful Paint'],['largest-contentful-paint','Largest Contentful Paint'],['total-blocking-time','Total Blocking Time'],['cumulative-layout-shift','Cumulative Layout Shift'],['speed-index','Speed Index']];
let report = '';
function publicUrl(raw){
  const value = raw.trim();
  if(!value || value.length > 2048) throw Error('Enter a valid public website URL.');
  const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : 'https://' + value);
  const host = url.hostname.toLowerCase().replace(/\.$/,'');
  if(!['http:','https:'].includes(url.protocol) || url.username || url.password || url.port || !host.includes('.') || /^\d/.test(host) && /^\d+(?:\.\d+)+$/.test(host) || /\.(local|localhost|internal|test|invalid|onion|home|lan)$/.test(host)) throw Error('Use a public HTTP or HTTPS domain without credentials or a custom port.');
  if(url.search) throw Error('Remove query parameters before auditing to protect sensitive information.');
  url.hash = '';
  return url.href;
}
function element(tag,text,cls){
  const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;
}
function googleReport(url,strategy){
  const link=new URL('https://pagespeed.web.dev/analysis');
  link.searchParams.set('url',url);link.searchParams.set('form_factor',strategy);return link.href;
}
function draw(data,url,strategy){
  const light=data.lighthouseResult;
  if(!light || light.runtimeError || !light.categories || !light.audits) throw Error('Google could not complete this page audit. Please try again or open the Google report.');
  const rows=['SEYAS Creatives — Website audit',url,'Device: '+strategy,'Audit time: '+(light.fetchTime||new Date().toISOString()),'Source: Google PageSpeed Insights / Lighthouse lab data',''];
  $('result-url').textContent=url+' · '+strategy+' · '+(light.fetchTime?new Date(light.fetchTime).toLocaleString():'Just now');
  $('scores').replaceChildren();
  for(const [key,label] of categories){
    const score=light.categories[key]?.score,n=typeof score==='number'&&Number.isFinite(score)?Math.round(score*100):null;
    const box=element('div',undefined,'score');box.append(element('div',label),element('strong',n===null?'N/A':String(n)));
    if(n!==null){
      box.style.setProperty('--score-color',n>=90?'#297047':n>=50?'#965117':'#a44220');
      const bar=element('div',undefined,'meter'),fill=element('span');fill.style.width=Math.max(0,Math.min(100,n))+'%';bar.append(fill);box.append(bar);
    }
    $('scores').append(box);rows.push(label+': '+(n===null?'Unavailable':n+'/100'));
  }
  $('metrics').replaceChildren();rows.push('','Metrics:');
  for(const [id,label] of metricIds){
    const value=light.audits[id]?.displayValue||'Unavailable';
    const card=element('div',undefined,'metric');card.append(element('div',label),element('strong',value));$('metrics').append(card);rows.push(label+': '+value);
  }
  const ids=new Map();
  for(const [key,label] of categories){
    for(const ref of light.categories[key]?.auditRefs||[]){
      const a=light.audits[ref.id];
      if(a && typeof a.score==='number' && a.score<0.9 && ['binary','numeric','metricSavings','opportunity'].includes(a.scoreDisplayMode) && ref.weight>0 && !ids.has(ref.id)) ids.set(ref.id,{a,label});
    }
  }
  const issues=Array.from(ids.values()).sort((x,y)=>x.a.score-y.a.score).slice(0,8);
  $('findings').replaceChildren();rows.push('','Improvements:');
  if(!issues.length)$('findings').append(element('p','No weighted failed checks were returned for these categories. Review Google’s full report for details.'));
  for(const {a,label} of issues){
    const item=element('div',undefined,'finding'),body=element('div');body.append(element('strong',a.title||'Review check'));
    if(a.displayValue)body.append(element('p',a.displayValue));item.append(element('span',label),body);$('findings').append(item);rows.push(label+': '+a.title+(a.displayValue?' — '+a.displayValue:''));
  }
  rows.push('','Single-page Lighthouse laboratory audit, not a ranking or whole-site assessment.','Google report: '+googleReport(url,strategy));
  report=rows.join('\n');$('full-report').href=googleReport(url,strategy);results.hidden=false;$('result-heading').focus();
}
const endpoint='https://seyas-seo-api.salmansabu-2021.workers.dev/api/public-seo-audit';
const officialOrigin=['https://seyascreatives.com','https://www.seyascreatives.com'].includes(location.origin);
let verificationToken='', widgetId=null, busy=false;
const partial=data=>categories.some(([key])=>typeof data.lighthouseResult.categories[key]?.score!=='number'||!Number.isFinite(data.lighthouseResult.categories[key].score));
window.initAuditTurnstile=()=>{
  if(!officialOrigin) {
    $('verification-note').textContent='Live verification is available on the official SEYAS website only.';
    return;
  }
  widgetId=window.turnstile.render('#audit-verification',{
    sitekey:'0x4AAAAAAHFiWmLjQ2sHqrKC',action:'seo_audit',size:'flexible',theme:'light',
    callback:token=>{verificationToken=token;},
    'expired-callback':()=>{verificationToken='';},
    'error-callback':()=>{verificationToken='';if(!busy)$('verification-note').textContent='Verification could not load. Refresh the page or use the Google report.';}
  });
};
form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;results.hidden=true;report='';status.classList.remove('error');$('fallback').hidden=true;
  let url;
  try{url=publicUrl($('url').value)}catch(err){status.textContent=err instanceof TypeError?'Enter a valid public URL, like https://example.com.':err.message;status.classList.add('error');return}
  const strategy=$('strategy').value;
  $('fallback').href=googleReport(url,strategy);$('fallback').hidden=false;
  if(!officialOrigin){status.textContent='Live audits are available on the official SEYAS website. Use the Google report for this preview.';status.classList.add('error');return}
  if(!verificationToken){status.textContent='Complete the security verification, then try again. If it does not load, open the Google report.';status.classList.add('error');return}
  const token=verificationToken;verificationToken='';busy=true;run.disabled=true;
  status.textContent='Google is analyzing your website. This may take up to 100 seconds.';
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),105000);
  try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,strategy,turnstileToken:token}),signal:controller.signal,cache:'no-store'});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(typeof data.error==='string'?data.error:'Audit service returned an error ('+response.status+'). Open the Google report or try later.');
    draw(data,url,strategy);
    if(partial(data)){status.textContent='Partial audit: Google did not return all scores. Try again or view the full Google report.';}
    else{status.textContent='Audit complete.';$('fallback').hidden=true;}
  }catch(err){
    status.textContent=err.name==='AbortError'?'The audit timed out. Please try again or open the Google report.':err instanceof TypeError?'The audit service could not be reached. Open the Google report or try later.':err.message;
    status.classList.add('error');results.hidden=true;
  }finally{clearTimeout(timer);busy=false;run.disabled=false;if(widgetId!==null&&window.turnstile){try{window.turnstile.reset(widgetId)}catch{}}}
});
$('download').addEventListener('click',()=>{
  if(!report)return;const url=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='seyas-website-audit.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
