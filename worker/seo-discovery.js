const API="/api/seo-discovery";
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
class Problem extends Error{constructor(message,status=422){super(message);this.status=status;}}
function originOf(raw){
  if(typeof raw!=="string"||raw.length>512)throw new Problem("Enter a public HTTPS website.",400);
  let u;try{u=new URL(raw);}catch{throw new Problem("Enter a valid website.",400);}
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.pathname!=="/"||u.search||u.hash||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(u.hostname)||
    /\.(?:local|localhost|internal|test|invalid|example|onion|home|lan)$/i.test(u.hostname))
    throw new Problem("Use a public HTTPS domain without credentials or a port.",400);
  return u.origin;
}
const hostKey=u=>u.hostname.replace(/^www\./,"");
function sitemapRange(u){
  if(!u.search)return true;
  if(!/^\/(?:[a-z]{2,3}(?:-[a-z0-9]{2,8})*\/)?sitemap_(?:products|pages|collections|blogs)_\d{1,8}\.xml$/i.test(u.pathname))return false;
  const pairs=[...u.searchParams];
  return pairs.length===2&&u.searchParams.getAll("from").length===1&&u.searchParams.getAll("to").length===1&&pairs.every(([key,value])=>["from","to"].includes(key)&&/^\d{1,20}$/.test(value));
}
function permitted(raw,base,kind){
  const u=new URL(raw,base);
  originOf(u.origin);
  if(u.username||u.password||u.hash||(u.search&&(kind!=="xml"||!sitemapRange(u)))||hostKey(u)!==hostKey(new URL(base)))throw new Problem("The website redirected outside the permitted domain or path.");
  if(kind==="robots"&&u.pathname!=="/robots.txt"||kind==="home"&&u.pathname!=="/"||kind==="xml"&&!/\.xml(?:\.gz)?$/i.test(u.pathname))throw new Problem("The website redirected to an unsupported path.");
  return u;
}
async function limitedText(res,max){
  if(Number(res.headers.get("content-length"))>max) {await res.body?.cancel();throw new Problem("The file exceeds the automatic discovery size limit.",413);}
  if(!res.body)return "";
  const reader=res.body.getReader(),decoder=new TextDecoder();let size=0,raw="";
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw new Problem("The file exceeds the automatic discovery size limit.",413);}raw+=decoder.decode(value,{stream:true});}return raw+decoder.decode();}
  finally{reader.releaseLock();}
}
async function fetchPublic(target,base,kind,signal){
  let u=permitted(target,base,kind);
  for(let i=0;i<3;i++){
    const res=await fetch(u.href,{redirect:"manual",signal,headers:{"User-Agent":"SEYAS SEO Discovery (+https://seyascreatives.com/tools/)","Accept":kind==="robots"?"text/plain":kind==="xml"?"application/xml,text/xml":"text/html"}});
    if([301,302,303,307,308].includes(res.status)){const loc=res.headers.get("location");await res.body?.cancel();if(!loc||i===2)throw new Problem("Too many website redirects.");u=permitted(new URL(loc,u).href,base,kind);continue;}
    if(res.status===404){await res.body?.cancel();return {missing:true,url:u.href};}
    if(!res.ok||res.headers.get("cf-mitigated")==="challenge"){await res.body?.cancel();throw new Problem("The website could not be read (HTTP "+res.status+"). It may restrict automatic access.");}
    return {res,url:u.href};
  }
}
function xmlType(raw){
  if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw new Problem("Unsupported XML declarations.");
  const match=raw.replace(/^\uFEFF/,"").match(/^\s*(?:<\?xml[^?]*\?>\s*)?(?:<\?xml-stylesheet[^?]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<(urlset|sitemapindex)(?:\s|>)/i);
  if(!match)throw new Problem("The website did not return a supported XML sitemap.");
  return match[1].toLowerCase();
}
function decodeXML(s){return s.replace(/&(?:amp|lt|gt|quot|apos);/g,v=>({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'"}[v]));}
async function discover(origin,kind,signal){
  if(kind==="robots"){
    const got=await fetchPublic(origin+"/robots.txt",origin,"robots",signal);
    if(got.missing)return {missing:true,origin:new URL(got.url).origin};
    const raw=await limitedText(got.res,500*1024);
    if(/text\/html/i.test(got.res.headers.get("content-type")||"")||/^\s*<(?:!doctype|html|body|\?xml)/i.test(raw))throw new Problem("The website returned a page instead of robots.txt.");
    return {raw,origin:new URL(got.url).origin};
  }
  const found=await fetchPublic(origin+"/sitemap.xml",origin,"xml",signal);
  if(found.missing){
    const home=await fetchPublic(origin+"/",origin,"home",signal);
    if(home.missing)throw new Problem("No public sitemap or homepage was found.");
    const base=new URL(home.url).origin;
    const raw=await limitedText(home.res,384*1024);
    const urls=new Set([base+"/"]);
    const page=new Response(raw,{headers:{"content-type":"text/html;charset=utf-8"}});
    const transformed=new HTMLRewriter().on("a[href]",{element(e){
      if(urls.size>=300)return;
      try{const u=new URL(e.getAttribute("href"),base);if(u.origin!==base||u.username||u.password||u.search||/\.(pdf|jpg|jpeg|png|webp|svg|zip|xml|txt|mp4|mp3|css|js)$/i.test(u.pathname))return;u.hash="";urls.add(u.href);}catch{}
    }}).transform(page);
    await transformed.text();
    return {origin:base,urls:[...urls],source:"homepage",skipped:0};
  }
  const raw=await limitedText(found.res,768*1024);
  const base=new URL(found.url).origin;
  if(xmlType(raw)==="urlset")return {origin:base,documents:[raw],source:"sitemap",skipped:0};
  const docs=[],seen=new Set();let skipped=0,count=0,total=raw.length;
  for(const match of raw.matchAll(/<loc\b[^>]*>([^<]*)<\/loc\s*>/gi)){
    if(++count>10){skipped++;continue;}
    try{
      const loc=permitted(decodeXML(match[1].trim()),base,"xml");
      if(seen.has(loc.href)){skipped++;continue;}seen.add(loc.href);
      const child=await fetchPublic(loc.href,base,"xml",signal);
      if(child.missing)throw new Problem("Missing child sitemap.");
      const text=await limitedText(child.res,768*1024);
      if(xmlType(text)!=="urlset"||total+text.length>2*1024*1024)throw new Problem("Unsupported child sitemap.");
      total+=text.length;docs.push(text);
    }catch{skipped++;if(signal.aborted)break;}
  }
  if(!docs.length)throw new Problem("No supported child sitemap could be read. Import the XML manually.");
  return {origin:base,documents:docs,source:"index",skipped};
}
export default{async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname!==API)return env.ASSETS.fetch(request);
  if(request.method!=="POST")return reply({error:"Use POST."},405);
  if(request.headers.get("origin")!==url.origin||request.headers.get("sec-fetch-site")==="cross-site")return reply({error:"Only requests from this website are supported."},403);
  if(!(request.headers.get("content-type")||"").startsWith("application/json"))return reply({error:"Use JSON."},415);
  try{
    let body;try{body=JSON.parse(await limitedText(request,2048));}catch{throw new Problem("Invalid or oversized request.",400);}
    if(!body||!["robots","sitemap"].includes(body.kind))throw new Problem("Choose robots or sitemap discovery.",400);
    const origin=originOf(body.origin);
    const ip=request.headers.get("CF-Connecting-IP");
    if(!env.DISCOVERY_LIMITER)return reply({error:"Discovery rate limiting is temporarily unavailable."},503);
    if(!ip)return reply({error:"Discovery requires a valid Cloudflare visitor connection."},503);
    for(const key of ["visitor:"+ip,"target:"+hostKey(new URL(origin))]){
      const {success}=await env.DISCOVERY_LIMITER.limit({key});if(!success)return reply({error:"Too many discovery requests. Wait a minute and try again."},429);
    }
    return reply(await discover(origin,body.kind,AbortSignal.timeout(15000)));
  }catch(err){return reply({error:err instanceof Problem?err.message:"Automatic discovery is unavailable or timed out. Try manual import."},err instanceof Problem?err.status:502);}
}};